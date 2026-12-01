import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  appendAuditLog,
  buildAdminCookieHeader,
  clearAdminCookieHeader,
  getStaffFromRequest,
  hashStaffPassword,
  readAdminStore,
  signAdminToken,
  verifyStaffPassword,
  writeAdminStore,
  type AdminPermissions,
  type StaffAccount,
} from "@/lib/orders-server";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitHit,
  timingSafeStringEqual,
  verifyOwnerSecretCode,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const OWNER_MASTER_CODE =
  process.env.OWNER_SETUP_CODE || "BIPLOB-OWNER-2026";
const OWNER_ACCESS_OTC =
  process.env.OWNER_ACCESS_OTC || "ChessGambitAdminBiplob";

const AUTH_MAX_ATTEMPTS = 5;
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_LOCKOUT_MS = 15 * 60 * 1000;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const store = readAdminStore();

  if (url.searchParams.get("status") === "1") {
    return NextResponse.json({
      setupComplete: store.staff.some((s) => s.role === "owner"),
    });
  }

  if (url.searchParams.get("ownerCheck") === "1") {
    const ip = getClientIp(req);
    const rl = checkRateLimit(
      `owner_secret:${ip}`,
      AUTH_MAX_ATTEMPTS,
      AUTH_WINDOW_MS,
      AUTH_LOCKOUT_MS
    );
    return NextResponse.json({
      remainingAttempts: rl.remaining,
      locked: !rl.allowed,
      retryAfterSec: rl.retryAfterSec,
    });
  }

  const staff = getStaffFromRequest(req);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    me: {
      id: staff.id,
      email: staff.email,
      name: staff.name,
      role: staff.role,
      permissions: staff.permissions,
    },
    staff:
      staff.role === "owner"
        ? store.staff.map((s) => ({
            id: s.id,
            email: s.email,
            name: s.name,
            role: s.role,
            permissions: s.permissions,
            createdAt: s.createdAt,
          }))
        : [],
    activeOtc: staff.role === "owner" ? store.activeOtc : null,
    auditLogs: staff.role === "owner" ? store.auditLogs : [],
  });
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked." },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");

    if (action === "logout") {
      const current = getStaffFromRequest(req);
      if (current) {
        const store = readAdminStore();
        appendAuditLog(store, {
          actorEmail: current.email,
          actorRole: current.role,
          action: "LOGOUT",
          ip,
          status: "success",
        });
        writeAdminStore(store);
      }
      const res = NextResponse.json({ ok: true });
      res.headers.set("Set-Cookie", clearAdminCookieHeader());
      return res;
    }

    const store = readAdminStore();

    if (action === "owner_secret_login") {
      const rlKey = `owner_secret:${ip}`;
      const rl = checkRateLimit(rlKey, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS, AUTH_LOCKOUT_MS);
      if (!rl.allowed) {
        return NextResponse.json(
          {
            error: `0 attempts left. Locked for ${Math.ceil(rl.retryAfterSec / 60)} min.`,
            remainingAttempts: 0,
            locked: true,
            retryAfterSec: rl.retryAfterSec,
          },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
        );
      }

      const secretCode = String(body.code || "");
      const owner = store.staff.find((s) => s.role === "owner");
      if (!owner || !verifyOwnerSecretCode(secretCode)) {
        const hit = recordRateLimitHit(
          rlKey,
          AUTH_MAX_ATTEMPTS,
          AUTH_WINDOW_MS,
          AUTH_LOCKOUT_MS
        );
        appendAuditLog(store, {
          actorEmail: owner?.email || "owner",
          actorRole: "owner",
          action: hit.locked ? "OWNER_SECRET_LOCKOUT" : "OWNER_SECRET_LOGIN_FAILED",
          ip,
          status: hit.locked ? "blocked" : "failed",
          detail: `Invalid secret access code (${hit.remaining} left)`,
        });
        writeAdminStore(store);
        return NextResponse.json(
          {
            error: hit.locked
              ? `0 attempts left. Locked for ${Math.ceil(hit.retryAfterSec / 60)} min.`
              : `Invalid access code. ${hit.remaining} ${hit.remaining === 1 ? "attempt" : "attempts"} left.`,
            remainingAttempts: hit.remaining,
            locked: hit.locked,
            retryAfterSec: hit.retryAfterSec,
          },
          {
            status: hit.locked ? 429 : 401,
            ...(hit.locked
              ? { headers: { "Retry-After": String(hit.retryAfterSec) } }
              : {}),
          }
        );
      }

      clearRateLimit(rlKey);
      appendAuditLog(store, {
        actorEmail: owner.email,
        actorRole: owner.role,
        action: "OWNER_SECRET_LOGIN_SUCCESS",
        ip,
        status: "success",
      });
      writeAdminStore(store);

      const token = signAdminToken(owner);
      const res = NextResponse.json({
        authenticated: true,
        me: {
          id: owner.id,
          email: owner.email,
          name: owner.name,
          role: owner.role,
          permissions: owner.permissions,
        },
      });
      res.headers.set("Set-Cookie", buildAdminCookieHeader(token));
      return res;
    }

    if (action === "first_time_setup") {
      const rlKey = `admin_setup:${ip}`;
      const rl = checkRateLimit(rlKey, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS, AUTH_LOCKOUT_MS);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Too many failed attempts. Try again in ${rl.retryAfterSec}s.` },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
        );
      }

      if (store.staff.some((s) => s.role === "owner")) {
        return NextResponse.json(
          { error: "Owner account is already set up. Please sign in." },
          { status: 409 }
        );
      }
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "Biplob (Owner)").trim();
      const password = String(body.password || "");
      const code = String(body.code || "").trim();

      if (!timingSafeStringEqual(code, OWNER_MASTER_CODE)) {
        recordRateLimitHit(rlKey, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS, AUTH_LOCKOUT_MS);
        appendAuditLog(store, {
          actorEmail: email || "unknown",
          actorRole: "guest",
          action: "OWNER_SETUP_FAILED",
          ip,
          status: "failed",
          detail: "Invalid Owner setup code",
        });
        writeAdminStore(store);
        return NextResponse.json(
          { error: "Invalid Owner setup code." },
          { status: 403 }
        );
      }
      if (!email.includes("@") || password.length < 8) {
        return NextResponse.json(
          { error: "Valid Gmail and strong password (min 8 chars) required." },
          { status: 400 }
        );
      }

      clearRateLimit(rlKey);
      const { salt, hash } = hashStaffPassword(password);
      const owner: StaffAccount = {
        id: `stf_${crypto.randomUUID().slice(0, 10)}`,
        email,
        name,
        role: "owner",
        passwordSalt: salt,
        passwordHash: hash,
        tokenVersion: 1,
        permissions: {
          canApprovePayments: true,
          canManagePdfs: true,
          canManageLessons: true,
          canManageBranding: true,
          canManageAssets: true,
        },
        createdAt: new Date().toISOString(),
      };
      store.staff.push(owner);
      appendAuditLog(store, {
        actorEmail: owner.email,
        actorRole: "owner",
        action: "OWNER_SETUP_SUCCESS",
        ip,
        status: "success",
      });
      writeAdminStore(store);

      const token = signAdminToken(owner);
      const res = NextResponse.json({
        authenticated: true,
        me: {
          id: owner.id,
          email: owner.email,
          name: owner.name,
          role: owner.role,
          permissions: owner.permissions,
        },
      });
      res.headers.set("Set-Cookie", buildAdminCookieHeader(token));
      return res;
    }

    if (action === "login" || action === "login_otc") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const otc = String(body.otc || "").trim();
      const rlKey = `admin_login:${ip}:${email || "anon"}`;
      const rl = checkRateLimit(rlKey, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS, AUTH_LOCKOUT_MS);

      if (!rl.allowed) {
        appendAuditLog(store, {
          actorEmail: email || "unknown",
          actorRole: "unknown",
          action: "LOGIN_LOCKOUT",
          ip,
          status: "blocked",
          detail: `Locked for ${rl.retryAfterSec}s`,
        });
        writeAdminStore(store);
        return NextResponse.json(
          {
            error: `Too many failed attempts. Account locked for ${Math.ceil(rl.retryAfterSec / 60)} min.`,
          },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
        );
      }

      const match = store.staff.find((s) => s.email.toLowerCase() === email);
      if (match && verifyStaffPassword(password, match.passwordSalt, match.passwordHash)) {
        clearRateLimit(rlKey);
        appendAuditLog(store, {
          actorEmail: match.email,
          actorRole: match.role,
          action: "LOGIN_SUCCESS",
          ip,
          status: "success",
        });
        writeAdminStore(store);

        const token = signAdminToken(match);
        const res = NextResponse.json({
          authenticated: true,
          me: {
            id: match.id,
            email: match.email,
            name: match.name,
            role: match.role,
            permissions: match.permissions,
          },
        });
        res.headers.set("Set-Cookie", buildAdminCookieHeader(token));
        return res;
      }

      const matchesSingleUseOtc = Boolean(
        action === "login_otc" &&
          otc &&
          store.activeOtc &&
          new Date(store.activeOtc.expiresAt).getTime() > Date.now() &&
          timingSafeStringEqual(store.activeOtc.code, otc)
      );
      const matchesPermanentOtc = Boolean(
        action === "login_otc" &&
          otc &&
          timingSafeStringEqual(OWNER_ACCESS_OTC, otc)
      );

      if (matchesSingleUseOtc || matchesPermanentOtc) {
        const owner = store.staff.find((s) => s.role === "owner");
        if (owner) {
          clearRateLimit(rlKey);
          if (matchesSingleUseOtc) {
            // Single-use OTC: invalidate immediately after use
            store.activeOtc = null;
          }
          appendAuditLog(store, {
            actorEmail: owner.email,
            actorRole: owner.role,
            action: "LOGIN_OTC_SUCCESS",
            ip,
            status: "success",
            detail: matchesSingleUseOtc
              ? "Single-use OTC consumed"
              : "Owner OTC verified",
          });
          writeAdminStore(store);

          const token = signAdminToken(owner);
          const res = NextResponse.json({
            authenticated: true,
            me: {
              id: owner.id,
              email: owner.email,
              name: owner.name,
              role: owner.role,
              permissions: owner.permissions,
            },
          });
          res.headers.set("Set-Cookie", buildAdminCookieHeader(token));
          return res;
        }
      }

      recordRateLimitHit(rlKey, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS, AUTH_LOCKOUT_MS);
      appendAuditLog(store, {
        actorEmail: email || "unknown",
        actorRole: "unknown",
        action: "LOGIN_FAILED",
        ip,
        status: "failed",
        detail: otc ? "Invalid credentials or OTC" : "Invalid staff credentials",
      });
      writeAdminStore(store);

      return NextResponse.json(
        { error: "Invalid credentials or OTC." },
        { status: 401 }
      );
    }

    // Protected Owner-only actions
    const requester = getStaffFromRequest(req);
    if (!requester || requester.role !== "owner") {
      return NextResponse.json(
        { error: "Only the Owner can perform this action." },
        { status: 403 }
      );
    }

    if (action === "generate_otc") {
      const code = `CGA-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      store.activeOtc = {
        code,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      };
      appendAuditLog(store, {
        actorEmail: requester.email,
        actorRole: requester.role,
        action: "OTC_GENERATED",
        ip,
        status: "success",
      });
      writeAdminStore(store);
      return NextResponse.json({ activeOtc: store.activeOtc });
    }

    if (action === "revoke_otc") {
      store.activeOtc = null;
      appendAuditLog(store, {
        actorEmail: requester.email,
        actorRole: requester.role,
        action: "OTC_REVOKED",
        ip,
        status: "success",
      });
      writeAdminStore(store);
      return NextResponse.json({ ok: true });
    }

    if (action === "revoke_all_sessions") {
      for (const s of store.staff) {
        s.tokenVersion = (s.tokenVersion ?? 1) + 1;
      }
      store.activeOtc = null;
      appendAuditLog(store, {
        actorEmail: requester.email,
        actorRole: requester.role,
        action: "ALL_SESSIONS_REVOKED",
        ip,
        status: "success",
      });
      writeAdminStore(store);
      const res = NextResponse.json({ ok: true });
      res.headers.set("Set-Cookie", clearAdminCookieHeader());
      return res;
    }

    if (action === "create_admin") {
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "Admin").trim();
      const password = String(body.password || "");
      const permissions = (body.permissions || {}) as Partial<AdminPermissions>;
      if (!email.includes("@") || password.length < 8) {
        return NextResponse.json(
          { error: "Valid email and strong password (min 8 chars) required." },
          { status: 400 }
        );
      }
      if (store.staff.some((s) => s.email.toLowerCase() === email)) {
        return NextResponse.json({ error: "Staff email already exists." }, { status: 409 });
      }
      const { salt, hash } = hashStaffPassword(password);
      const admin: StaffAccount = {
        id: `stf_${crypto.randomUUID().slice(0, 10)}`,
        email,
        name,
        role: "admin",
        passwordSalt: salt,
        passwordHash: hash,
        tokenVersion: 1,
        permissions: {
          canApprovePayments: Boolean(permissions.canApprovePayments ?? true),
          canManagePdfs: Boolean(permissions.canManagePdfs ?? false),
          canManageLessons: Boolean(permissions.canManageLessons ?? false),
          canManageBranding: Boolean(permissions.canManageBranding ?? false),
          canManageAssets: Boolean(permissions.canManageAssets ?? false),
        },
        createdAt: new Date().toISOString(),
      };
      store.staff.push(admin);
      appendAuditLog(store, {
        actorEmail: requester.email,
        actorRole: requester.role,
        action: "STAFF_CREATED",
        target: admin.email,
        ip,
        status: "success",
      });
      writeAdminStore(store);
      return NextResponse.json({ created: admin.id });
    }

    if (action === "update_admin_permissions") {
      const id = String(body.id || "");
      const permissions = (body.permissions || {}) as Partial<AdminPermissions>;
      const target = store.staff.find((s) => s.id === id);
      if (!target || target.role === "owner") {
        return NextResponse.json(
          { error: "Cannot edit Owner permissions." },
          { status: 400 }
        );
      }
      target.permissions = {
        canApprovePayments: Boolean(permissions.canApprovePayments),
        canManagePdfs: Boolean(permissions.canManagePdfs),
        canManageLessons: Boolean(permissions.canManageLessons),
        canManageBranding: Boolean(permissions.canManageBranding),
        canManageAssets: Boolean(permissions.canManageAssets),
      };
      appendAuditLog(store, {
        actorEmail: requester.email,
        actorRole: requester.role,
        action: "STAFF_PERMISSIONS_UPDATED",
        target: target.email,
        ip,
        status: "success",
      });
      writeAdminStore(store);
      return NextResponse.json({ ok: true });
    }

    if (action === "remove_admin") {
      const id = String(body.id || "");
      const target = store.staff.find((s) => s.id === id);
      if (!target || target.role === "owner") {
        return NextResponse.json(
          { error: "Cannot remove Owner account." },
          { status: 400 }
        );
      }
      store.staff = store.staff.filter((s) => s.id !== id);
      appendAuditLog(store, {
        actorEmail: requester.email,
        actorRole: requester.role,
        action: "STAFF_REMOVED",
        target: target.email,
        ip,
        status: "success",
      });
      writeAdminStore(store);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error." },
      { status: 500 }
    );
  }
}
