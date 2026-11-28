import crypto from "crypto";

const USER_SECRET =
  process.env.USER_AUTH_SECRET || "cga_user_auth_secret_2026_v1";

export function signUserToken(userId: string): string {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${exp}`;
  const sig = crypto
    .createHmac("sha256", USER_SECRET)
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyUserToken(
  token: string | null | undefined
): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  if (!userId || !expStr || !sig) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return null;

  const expectedSig = crypto
    .createHmac("sha256", USER_SECRET)
    .update(`${userId}.${expStr}`)
    .digest("hex");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return userId;
}

export function signEmailVerifyToken(userId: string, email: string): string {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({ userId, email, exp })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", USER_SECRET)
    .update(`verify.${payload}`)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyEmailVerifyToken(
  token: string | null | undefined
): { userId: string; email: string } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", USER_SECRET)
    .update(`verify.${payload}`)
    .digest("hex");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { userId: string; email: string; exp: number };
    if (Date.now() > parsed.exp) return null;
    return { userId: parsed.userId, email: parsed.email };
  } catch {
    return null;
  }
}
