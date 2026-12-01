import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".next", "cache", "academy-orders");
const FALLBACK_DIR = path.join(os.tmpdir(), "chess-gambit-academy");

function getSecurityFilePath(filename: string): string {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    return path.join(DATA_DIR, filename);
  } catch {
    fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    return path.join(FALLBACK_DIR, filename);
  }
}

interface PersistedSecrets {
  adminSecret: string;
  userSecret: string;
  ownerAccessSalt?: string;
  ownerAccessHash?: string;
  createdAt: string;
}

let cachedSecrets: PersistedSecrets | null = null;

function loadOrCreateSecrets(): PersistedSecrets {
  if (cachedSecrets) return cachedSecrets;
  const filePath = getSecurityFilePath("secrets.json");
  if (fs.existsSync(filePath)) {
    try {
      const parsed = JSON.parse(
        fs.readFileSync(filePath, "utf8")
      ) as Partial<PersistedSecrets>;
      if (parsed.adminSecret && parsed.userSecret) {
        cachedSecrets = {
          adminSecret: parsed.adminSecret,
          userSecret: parsed.userSecret,
          ownerAccessSalt: parsed.ownerAccessSalt,
          ownerAccessHash: parsed.ownerAccessHash,
          createdAt: parsed.createdAt || new Date().toISOString(),
        };
        return cachedSecrets;
      }
    } catch {
      // Regenerate below if corrupted
    }
  }

  const generated: PersistedSecrets = {
    adminSecret: crypto.randomBytes(48).toString("hex"),
    userSecret: crypto.randomBytes(48).toString("hex"),
    createdAt: new Date().toISOString(),
  };

  try {
    fs.writeFileSync(filePath, JSON.stringify(generated, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
  } catch {
    // Ignore chmod/mode error on restricted filesystems
  }

  cachedSecrets = generated;
  return generated;
}

const DEFAULT_OWNER_ACCESS_SALT = "2b54e5c37e3fa0822e1e2c89a0e82a01";
const DEFAULT_OWNER_ACCESS_HASH =
  "ce5eb5820730e087bc89ec62ecfe824b985f574f4a679f2b6b90a1b36aa779b89c08703a3e07631af98d9702e8041fb22e1ef0f5fe0d4ff32d5e8527f5079d1a";

function getVercelConsistentSecret(purpose: string): string | null {
  if (process.env.VERCEL !== "1") return null;
  const seed =
    process.env.VERCEL_PROJECT_ID ||
    process.env.VERCEL_GIT_REPO_ID ||
    DEFAULT_OWNER_ACCESS_HASH;
  return crypto
    .createHmac("sha256", seed)
    .update(`cga:${purpose}:${DEFAULT_OWNER_ACCESS_SALT}`)
    .digest("hex");
}

export function getAdminSecret(): string {
  return (
    process.env.ADMIN_AUTH_SECRET ||
    getVercelConsistentSecret("admin") ||
    loadOrCreateSecrets().adminSecret
  );
}

export function getUserSecret(): string {
  return (
    process.env.USER_AUTH_SECRET ||
    getVercelConsistentSecret("user") ||
    loadOrCreateSecrets().userSecret
  );
}

export function verifyOwnerSecretCode(code: string): boolean {
  const trimmed = code.trim();
  if (!trimmed) return false;
  const normalized = trimmed.toUpperCase();

  const envCode = process.env.OWNER_SECRET_LOGIN_CODE;
  if (
    envCode &&
    (timingSafeStringEqual(trimmed, envCode) ||
      timingSafeStringEqual(normalized, envCode.trim().toUpperCase()))
  ) {
    return true;
  }

  // Read fresh from disk in case the secret hash was updated without restart,
  // and fall back to the baked-in salted scrypt hash for serverless/Vercel deploys.
  cachedSecrets = null;
  const secrets = loadOrCreateSecrets();
  const salt = secrets.ownerAccessSalt || DEFAULT_OWNER_ACCESS_SALT;
  const hashHex = secrets.ownerAccessHash || DEFAULT_OWNER_ACCESS_HASH;

  const expected = Buffer.from(hashHex, "hex");
  const computedExact = crypto.scryptSync(trimmed, salt, 64);
  if (
    computedExact.length === expected.length &&
    crypto.timingSafeEqual(computedExact, expected)
  ) {
    return true;
  }
  const computedUpper = crypto.scryptSync(normalized, salt, 64);
  if (
    computedUpper.length === expected.length &&
    crypto.timingSafeEqual(computedUpper, expected)
  ) {
    return true;
  }
  return false;
}

/**
 * Constant-time string comparison using SHA-256 digests so lengths are never leaked.
 */
export function timingSafeStringEqual(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const digestA = crypto.createHash("sha256").update(a).digest();
  const digestB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return realIp || "127.0.0.1";
}

/**
 * Verifies same-origin for state-changing requests (CSRF protection).
 * Allows requests with no Origin header (e.g. server-side/curl), but rejects mismatched Origins.
 */
export function verifySameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("host");
  if (!host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
  lockedUntil?: number;
}

const rateBuckets = new Map<string, RateLimitEntry>();

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
  lockoutMs?: number
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  const existing = rateBuckets.get(key);

  if (existing?.lockedUntil && existing.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((existing.lockedUntil - now) / 1000),
      remaining: 0,
    };
  }

  if (!existing || existing.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0, remaining: maxAttempts };
  }

  if (existing.count >= maxAttempts) {
    const lockEnd = lockoutMs ? now + lockoutMs : existing.resetAt;
    existing.lockedUntil = lockEnd;
    rateBuckets.set(key, existing);
    return {
      allowed: false,
      retryAfterSec: Math.ceil((lockEnd - now) / 1000),
      remaining: 0,
    };
  }

  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, maxAttempts - existing.count),
  };
}

const MAX_RATE_BUCKETS = 10_000;

function pruneRateBuckets(now: number) {
  if (rateBuckets.size < MAX_RATE_BUCKETS) return;
  for (const [k, v] of rateBuckets.entries()) {
    if ((!v.lockedUntil || v.lockedUntil <= now) && v.resetAt <= now) {
      rateBuckets.delete(k);
    }
  }
  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const firstKey = rateBuckets.keys().next().value;
    if (firstKey) rateBuckets.delete(firstKey);
  }
}

export function recordRateLimitHit(
  key: string,
  maxAttempts: number,
  windowMs: number,
  lockoutMs?: number
): { remaining: number; locked: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneRateBuckets(now);
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const locked = maxAttempts <= 1 && Boolean(lockoutMs);
    rateBuckets.set(key, {
      count: 1,
      resetAt: now + windowMs,
      ...(locked && lockoutMs ? { lockedUntil: now + lockoutMs } : {}),
    });
    return {
      remaining: Math.max(0, maxAttempts - 1),
      locked,
      retryAfterSec: locked && lockoutMs ? Math.ceil(lockoutMs / 1000) : 0,
    };
  }
  const nextCount = existing.count + 1;
  existing.count = nextCount;
  const locked = nextCount >= maxAttempts && Boolean(lockoutMs);
  if (locked && lockoutMs) {
    existing.lockedUntil = now + lockoutMs;
  }
  rateBuckets.set(key, existing);
  return {
    remaining: Math.max(0, maxAttempts - nextCount),
    locked,
    retryAfterSec: locked && lockoutMs ? Math.ceil(lockoutMs / 1000) : 0,
  };
}

export function clearRateLimit(key: string): void {
  rateBuckets.delete(key);
}

export function parseCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}
