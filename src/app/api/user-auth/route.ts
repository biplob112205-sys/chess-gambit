import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import nodemailer from "nodemailer";
import { NextResponse } from "next/server";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  parseCookie,
  recordRateLimitHit,
  verifySameOrigin,
} from "@/lib/security";
import {
  buildUserCookieHeader,
  clearUserCookieHeader,
  signEmailVerifyToken,
  signUserToken,
  USER_COOKIE_NAME,
  verifyEmailVerifyToken,
  verifyUserToken,
} from "@/lib/user-token";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const dynamic = "force-dynamic";

interface StoredUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  age?: number;
  avatarUrl?: string | null;
  emailVerified: boolean;
  provider: "google" | "email" | "phone";
  passwordSalt?: string;
  passwordHash?: string;
  acceptedTermsAt: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), ".next", "cache", "academy-orders");
const FALLBACK_DIR = path.join(os.tmpdir(), "chess-gambit-academy");

function getUsersFilePath(): string {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    return path.join(DATA_DIR, "users.json");
  } catch {
    fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    return path.join(FALLBACK_DIR, "users.json");
  }
}

function readUsers(): StoredUser[] {
  const filePath = getUsersFilePath();
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  fs.writeFileSync(getUsersFilePath(), JSON.stringify(users, null, 2), "utf8");
}

function hashPassword(password: string, salt?: string) {
  const usedSalt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, usedSalt, 64).toString("hex");
  return { salt: usedSalt, hash };
}

function verifyPassword(
  password: string,
  salt?: string,
  expectedHash?: string
): boolean {
  if (!salt || !expectedHash) return false;
  const computed = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function toPublicUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    phone: u.phone,
    age: u.age,
    avatarUrl: u.avatarUrl || null,
    emailVerified: u.emailVerified,
    provider: u.provider,
    acceptedTermsAt: u.acceptedTermsAt,
    createdAt: u.createdAt,
  };
}

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

async function dispatchVerificationEmail(
  req: Request,
  email: string,
  name: string,
  verifyToken: string
): Promise<{ verificationUrl: string; emailSent: boolean }> {
  const origin = new URL(req.url).origin;
  const verificationUrl = `${origin}/verify-email?token=${encodeURIComponent(verifyToken)}`;

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  if (gmailUser && gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: gmailUser, pass: gmailPass },
      });
      await transporter.sendMail({
        from: `Chess Gambit Academy <${gmailUser}>`,
        to: email,
        subject: "Verify your Chess Gambit Academy account",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
            <h2 style="color:#15803D;margin:0 0 12px;">Welcome to Chess Gambit Academy</h2>
            <p style="color:#334155;font-size:14px;line-height:1.6;">Hi ${name},</p>
            <p style="color:#334155;font-size:14px;line-height:1.6;">Click the button below to verify your Gmail and finish creating your account:</p>
            <p style="margin:24px 0;">
              <a href="${verificationUrl}" style="background:#15803D;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">Verify My Gmail</a>
            </p>
            <p style="color:#64748B;font-size:12px;">If the button doesn't work, copy this link: ${verificationUrl}</p>
          </div>
        `,
      });
      return { verificationUrl, emailSent: true };
    } catch {
      // Fall through to Resend / fallback
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "Chess Gambit <onboarding@resend.dev>",
          to: [email],
          subject: "Verify your Chess Gambit account",
          html: `<p>Hi ${escapeHtml(name)},</p><p>Click below to verify your Gmail and finish creating your Chess Gambit account:</p><p><a href="${verificationUrl}">Verify My Email</a></p>`,
        }),
      });
      if (res.ok) {
        return { verificationUrl, emailSent: true };
      }
    } catch {
      // Fallback
    }
  }
  return { verificationUrl, emailSent: false };
}

function authSuccessResponse(user: StoredUser) {
  const token = signUserToken(user.id);
  const res = NextResponse.json({
    user: toPublicUser(user),
    token,
  });
  res.headers.set("Set-Cookie", buildUserCookieHeader(token));
  return res;
}

export async function GET(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const cookieToken = parseCookie(req, USER_COOKIE_NAME);
  const uid = verifyUserToken(bearer || cookieToken);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const users = readUsers();
  const user = users.find((u) => u.id === uid);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const freshToken = signUserToken(user.id);
  const res = NextResponse.json({
    authenticated: true,
    user: toPublicUser(user),
    token: freshToken,
  });
  res.headers.set("Set-Cookie", buildUserCookieHeader(freshToken));
  return res;
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const authRlKey = `user_auth:${ip}`;
  const rl = checkRateLimit(authRlKey, 20, 15 * 60 * 1000, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");
    const users = readUsers();

    if (action === "signup_email") {
      const name = String(body.name || "").trim();
      const username = String(body.username || "").trim().toLowerCase();
      const email = String(body.email || "").trim().toLowerCase();
      const age = Number(body.age || 18);
      const password = String(body.password || "");

      if (!name || name.length < 2) {
        return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
      }
      if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
        return NextResponse.json(
          { error: "Username must be 3-24 characters (letters, numbers, ., _, -)." },
          { status: 400 }
        );
      }
      if (!email.includes("@") || !email.includes(".")) {
        return NextResponse.json({ error: "Please enter a valid Gmail address." }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }

      if (users.some((u) => u.email.toLowerCase() === email)) {
        return NextResponse.json(
          { error: "This Gmail is already registered. Please sign in." },
          { status: 409 }
        );
      }
      if (users.some((u) => u.username && u.username.toLowerCase() === username)) {
        return NextResponse.json(
          { error: "This username is already taken." },
          { status: 409 }
        );
      }

      const { salt, hash } = hashPassword(password);
      const now = new Date().toISOString();
      const newUser: StoredUser = {
        id: `usr_${crypto.randomUUID().slice(0, 12)}`,
        name,
        username,
        email,
        age: Number.isFinite(age) ? age : 18,
        emailVerified: false,
        provider: "email",
        passwordSalt: salt,
        passwordHash: hash,
        acceptedTermsAt: now,
        createdAt: now,
      };
      users.push(newUser);
      writeUsers(users);

      const vToken = signEmailVerifyToken(newUser.id, newUser.email);
      const delivery = await dispatchVerificationEmail(
        req,
        newUser.email,
        newUser.name,
        vToken
      );

      return NextResponse.json({
        pendingVerification: true,
        email: newUser.email,
        emailSent: delivery.emailSent,
        verificationUrl: delivery.verificationUrl,
      });
    }

    if (action === "verify_email") {
      const token = String(body.token || "").trim();
      const verified = verifyEmailVerifyToken(token);
      if (!verified) {
        return NextResponse.json(
          { error: "Verification link is invalid or expired." },
          { status: 400 }
        );
      }
      const user = users.find((u) => u.id === verified.userId);
      if (!user) {
        return NextResponse.json({ error: "Account not found." }, { status: 404 });
      }
      user.emailVerified = true;
      writeUsers(users);
      return authSuccessResponse(user);
    }

    if (action === "signin_email") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!email || !password) {
        return NextResponse.json(
          { error: "Email and password are required." },
          { status: 400 }
        );
      }
      const match = users.find((u) => u.email.toLowerCase() === email);
      if (!match || !verifyPassword(password, match.passwordSalt, match.passwordHash)) {
        recordRateLimitHit(authRlKey, 20, 15 * 60 * 1000, 15 * 60 * 1000);
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
      clearRateLimit(authRlKey);
      if (!match.emailVerified) {
        const vToken = signEmailVerifyToken(match.id, match.email);
        const delivery = await dispatchVerificationEmail(
          req,
          match.email,
          match.name,
          vToken
        );
        return NextResponse.json(
          {
            error: "Please verify your Gmail before signing in.",
            pendingVerification: true,
            email: match.email,
            verificationUrl: delivery.verificationUrl,
          },
          { status: 403 }
        );
      }
      return authSuccessResponse(match);
    }

    if (action === "signup_phone") {
      const name = String(body.name || "").trim();
      const username = String(body.username || "").trim().toLowerCase();
      const phone = normalizePhone(String(body.phone || ""));
      const age = Number(body.age || 18);
      const password = String(body.password || "");

      if (!name || name.length < 2 || !/^[a-z0-9._-]{3,24}$/.test(username)) {
        return NextResponse.json({ error: "Valid name and username required." }, { status: 400 });
      }
      if (phone.replace(/\D/g, "").length < 10 || password.length < 6) {
        return NextResponse.json(
          { error: "Valid 10-digit phone and password (min 6 chars) required." },
          { status: 400 }
        );
      }
      if (users.some((u) => u.phone && normalizePhone(u.phone) === phone)) {
        return NextResponse.json({ error: "Phone already registered." }, { status: 409 });
      }

      const { salt, hash } = hashPassword(password);
      const now = new Date().toISOString();
      const digitsOnly = phone.replace(/\D/g, "");
      const newUser: StoredUser = {
        id: `usr_${crypto.randomUUID().slice(0, 12)}`,
        name,
        username,
        email: `${digitsOnly}@phone.chessgambit.in`,
        phone,
        age,
        emailVerified: true,
        provider: "phone",
        passwordSalt: salt,
        passwordHash: hash,
        acceptedTermsAt: now,
        createdAt: now,
      };
      users.push(newUser);
      writeUsers(users);
      return authSuccessResponse(newUser);
    }

    if (action === "signin_phone") {
      const phone = normalizePhone(String(body.phone || ""));
      const password = String(body.password || "");
      const match = users.find((u) => u.phone && normalizePhone(u.phone) === phone);
      if (!match || !verifyPassword(password, match.passwordSalt, match.passwordHash)) {
        return NextResponse.json({ error: "Invalid phone or password." }, { status: 401 });
      }
      return authSuccessResponse(match);
    }

    if (action === "google_oauth") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const name = String(body.name || "").trim();

      if (!email.includes("@") || !email.includes(".")) {
        return NextResponse.json({ error: "Please enter a valid Gmail address." }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password (min 6 characters) is required." },
          { status: 400 }
        );
      }

      const existing = users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        if (!verifyPassword(password, existing.passwordSalt, existing.passwordHash)) {
          return NextResponse.json(
            { error: "Incorrect password for this Gmail account." },
            { status: 401 }
          );
        }
        if (!existing.emailVerified) {
          const vToken = signEmailVerifyToken(existing.id, existing.email);
          const delivery = await dispatchVerificationEmail(
            req,
            existing.email,
            existing.name,
            vToken
          );
          return NextResponse.json({
            pendingVerification: true,
            email: existing.email,
            emailSent: delivery.emailSent,
            verificationUrl: delivery.verificationUrl,
          });
        }
        return authSuccessResponse(existing);
      }

      const { salt, hash } = hashPassword(password);
      const now = new Date().toISOString();
      const newUser: StoredUser = {
        id: `usr_${crypto.randomUUID().slice(0, 12)}`,
        name: name || email.split("@")[0] || "Player",
        username: (email.split("@")[0] || "player")
          .toLowerCase()
          .replace(/[^a-z0-9._-]/g, ""),
        email,
        age: 18,
        emailVerified: false,
        provider: "google",
        passwordSalt: salt,
        passwordHash: hash,
        acceptedTermsAt: now,
        createdAt: now,
      };
      users.push(newUser);
      writeUsers(users);

      const vToken = signEmailVerifyToken(newUser.id, newUser.email);
      const delivery = await dispatchVerificationEmail(
        req,
        newUser.email,
        newUser.name,
        vToken
      );

      return NextResponse.json({
        pendingVerification: true,
        email: newUser.email,
        emailSent: delivery.emailSent,
        verificationUrl: delivery.verificationUrl,
      });
    }

    if (action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.headers.set("Set-Cookie", clearUserCookieHeader());
      return res;
    }

    if (action === "update_profile") {
      const auth = req.headers.get("authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
      const uid = verifyUserToken(token);
      if (!uid) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const user = users.find((u) => u.id === uid);
      if (!user) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      if (typeof body.name === "string" && body.name.trim().length >= 2) {
        user.name = body.name.trim();
      }
      if (typeof body.avatarUrl === "string") {
        user.avatarUrl = body.avatarUrl.slice(0, 500_000);
      }
      writeUsers(users);
      return NextResponse.json({ user: toPublicUser(user) });
    }

    return NextResponse.json({ error: "Unsupported auth action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication error." },
      { status: 500 }
    );
  }
}
