import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface StoredUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  age?: number;
  provider: "google" | "email" | "phone";
  passwordSalt?: string;
  passwordHash?: string;
  googleSub?: string;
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

function signUserToken(userId: string): string {
  const secret = process.env.USER_AUTH_SECRET || "cga_user_auth_secret_2026_v1";
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${exp}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function toPublicUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    phone: u.phone,
    age: u.age,
    provider: u.provider,
    acceptedTermsAt: u.acceptedTermsAt,
    createdAt: u.createdAt,
  };
}

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");
    const users = readUsers();

    if (action === "signup_email") {
      const name = String(body.name || "").trim();
      const username = String(body.username || "").trim().toLowerCase();
      const email = String(body.email || "").trim().toLowerCase();
      const age = Number(body.age || 0);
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
        return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
      }
      if (!Number.isFinite(age) || age < 5 || age > 99) {
        return NextResponse.json({ error: "Please enter a valid age (5-99)." }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }

      if (users.some((u) => u.email.toLowerCase() === email)) {
        return NextResponse.json(
          { error: "This email is already registered. Please sign in with your password." },
          { status: 409 }
        );
      }
      if (users.some((u) => u.username && u.username.toLowerCase() === username)) {
        return NextResponse.json(
          { error: "This username is already taken. Try another one." },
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
        age,
        provider: "email",
        passwordSalt: salt,
        passwordHash: hash,
        acceptedTermsAt: now,
        createdAt: now,
      };
      users.push(newUser);
      writeUsers(users);
      return NextResponse.json({
        user: toPublicUser(newUser),
        token: signUserToken(newUser.id),
      });
    }

    if (action === "signin_email") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!email || !password) {
        return NextResponse.json(
          { error: "Email and password are both required." },
          { status: 400 }
        );
      }
      const match = users.find((u) => u.email.toLowerCase() === email);
      if (!match || !verifyPassword(password, match.passwordSalt, match.passwordHash)) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
      return NextResponse.json({
        user: toPublicUser(match),
        token: signUserToken(match.id),
      });
    }

    if (action === "signup_phone") {
      const name = String(body.name || "").trim();
      const username = String(body.username || "").trim().toLowerCase();
      const phone = normalizePhone(String(body.phone || ""));
      const age = Number(body.age || 0);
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
      if (phone.replace(/\D/g, "").length < 10) {
        return NextResponse.json(
          { error: "Please enter a valid 10-digit phone number." },
          { status: 400 }
        );
      }
      if (!Number.isFinite(age) || age < 5 || age > 99) {
        return NextResponse.json({ error: "Please enter a valid age (5-99)." }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }

      if (users.some((u) => u.phone && normalizePhone(u.phone) === phone)) {
        return NextResponse.json(
          { error: "This phone number is already registered. Please sign in." },
          { status: 409 }
        );
      }
      if (users.some((u) => u.username && u.username.toLowerCase() === username)) {
        return NextResponse.json(
          { error: "This username is already taken. Try another one." },
          { status: 409 }
        );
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
        provider: "phone",
        passwordSalt: salt,
        passwordHash: hash,
        acceptedTermsAt: now,
        createdAt: now,
      };
      users.push(newUser);
      writeUsers(users);
      return NextResponse.json({
        user: toPublicUser(newUser),
        token: signUserToken(newUser.id),
      });
    }

    if (action === "signin_phone") {
      const phone = normalizePhone(String(body.phone || ""));
      const password = String(body.password || "");
      if (!phone || !password) {
        return NextResponse.json(
          { error: "Phone number and password are both required." },
          { status: 400 }
        );
      }
      const match = users.find((u) => u.phone && normalizePhone(u.phone) === phone);
      if (!match || !verifyPassword(password, match.passwordSalt, match.passwordHash)) {
        return NextResponse.json(
          { error: "Invalid phone number or password." },
          { status: 401 }
        );
      }
      return NextResponse.json({
        user: toPublicUser(match),
        token: signUserToken(match.id),
      });
    }

    if (action === "google_oauth") {
      const credential = String(body.credential || "").trim();
      const expectedClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

      if (credential && expectedClientId) {
        const verifyRes = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
        );
        if (!verifyRes.ok) {
          return NextResponse.json(
            { error: "Google token verification failed." },
            { status: 401 }
          );
        }
        const payload = (await verifyRes.json()) as {
          aud?: string;
          email?: string;
          email_verified?: string;
          name?: string;
          sub?: string;
        };
        if (
          payload.aud !== expectedClientId ||
          payload.email_verified !== "true" ||
          !payload.email
        ) {
          return NextResponse.json(
            { error: "Invalid Google account verification." },
            { status: 401 }
          );
        }
        const email = payload.email.toLowerCase();
        let existing = users.find((u) => u.email.toLowerCase() === email);
        if (!existing) {
          const now = new Date().toISOString();
          existing = {
            id: `usr_${crypto.randomUUID().slice(0, 12)}`,
            name: payload.name || email.split("@")[0] || "Google Player",
            username: (email.split("@")[0] || "player")
              .toLowerCase()
              .replace(/[^a-z0-9._-]/g, ""),
            email,
            provider: "google",
            googleSub: payload.sub,
            acceptedTermsAt: now,
            createdAt: now,
          };
          users.push(existing);
          writeUsers(users);
        }
        return NextResponse.json({
          user: toPublicUser(existing),
          token: signUserToken(existing.id),
        });
      }

      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const name = String(body.name || "").trim();
      const age = Number(body.age || 18);

      if (!email.includes("@") || !email.includes(".")) {
        return NextResponse.json(
          { error: "Please enter a valid Gmail address." },
          { status: 400 }
        );
      }
      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password (min 6 characters) is required to protect your account." },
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
        return NextResponse.json({
          user: toPublicUser(existing),
          token: signUserToken(existing.id),
        });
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
        age: Number.isFinite(age) && age >= 5 && age <= 99 ? age : 18,
        provider: "google",
        passwordSalt: salt,
        passwordHash: hash,
        acceptedTermsAt: now,
        createdAt: now,
      };
      users.push(newUser);
      writeUsers(users);
      return NextResponse.json({
        user: toPublicUser(newUser),
        token: signUserToken(newUser.id),
      });
    }

    return NextResponse.json({ error: "Unsupported auth action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication error." },
      { status: 500 }
    );
  }
}
