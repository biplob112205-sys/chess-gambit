import fs from "fs";
import os from "os";
import path from "path";
import { NextResponse } from "next/server";
import {
  appendAuditLog,
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
} from "@/lib/orders-server";
import { getClientIp, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

interface StoredUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  age?: number;
  emailVerified: boolean;
  provider: "google" | "email" | "phone";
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
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  fs.writeFileSync(getUsersFilePath(), JSON.stringify(users, null, 2), "utf8");
}

export async function GET(req: Request) {
  const staff = getStaffFromRequest(req);
  if (!staff || (!staff.permissions.canApprovePayments && staff.role !== "owner")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = readUsers();
  const store = readAdminStore();

  const safeUsers = users.map((u) => {
    const userOrders = store.orders.filter((o) => o.userId === u.id);
    const approvedCount = userOrders.filter((o) => o.status === "approved").length;
    return {
      id: u.id,
      name: u.name,
      username: u.username,
      email: u.email,
      phone: u.phone,
      age: u.age,
      emailVerified: Boolean(u.emailVerified),
      provider: u.provider,
      createdAt: u.createdAt,
      orderCount: userOrders.length,
      approvedCount,
    };
  });

  return NextResponse.json({ users: safeUsers });
}

export async function PATCH(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const staff = getStaffFromRequest(req);
  if (!staff || staff.role !== "owner") {
    return NextResponse.json(
      { error: "Only the Owner can modify user verification." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as { userId?: string; emailVerified?: boolean };
    const users = readUsers();
    const target = users.find((u) => u.id === body.userId);
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    target.emailVerified = Boolean(body.emailVerified);
    writeUsers(users);

    const store = readAdminStore();
    appendAuditLog(store, {
      actorEmail: staff.email,
      actorRole: staff.role,
      action: target.emailVerified ? "USER_VERIFIED" : "USER_UNVERIFIED",
      target: target.email,
      ip: getClientIp(req),
      status: "success",
    });
    writeAdminStore(store);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update user." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const staff = getStaffFromRequest(req);
  if (!staff || staff.role !== "owner") {
    return NextResponse.json(
      { error: "Only the Owner can delete users." },
      { status: 403 }
    );
  }

  const url = new URL(req.url);
  const userId = url.searchParams.get("userId") || "";
  const users = readUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  writeUsers(users.filter((u) => u.id !== userId));

  const store = readAdminStore();
  appendAuditLog(store, {
    actorEmail: staff.email,
    actorRole: staff.role,
    action: "USER_DELETED",
    target: target.email,
    ip: getClientIp(req),
    status: "success",
  });
  writeAdminStore(store);
  return NextResponse.json({ ok: true });
}
