import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  appendAuditLog,
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
} from "@/lib/orders-server";
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitHit,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const staff = getStaffFromRequest(req);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const store = readAdminStore();
  return NextResponse.json({ ratings: store.ratings });
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rlKey = `ratings_post:${ip}`;
  const rl = checkRateLimit(rlKey, 10, 15 * 60 * 1000, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many rating submissions. Please wait." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }
  recordRateLimitHit(rlKey, 10, 15 * 60 * 1000, 15 * 60 * 1000);

  try {
    const body = (await req.json()) as {
      rating?: number;
      comment?: string;
      page?: string;
    };
    const rating = Number(body.rating || 0);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be 1 to 5." }, { status: 400 });
    }
    const store = readAdminStore();
    store.ratings.unshift({
      id: `rat_${crypto.randomUUID().slice(0, 8)}`,
      rating,
      comment: String(body.comment || "").slice(0, 500),
      page: String(body.page || "/").slice(0, 120),
      createdAt: new Date().toISOString(),
    });
    if (store.ratings.length > 500) {
      store.ratings = store.ratings.slice(0, 500);
    }
    writeAdminStore(store);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to save rating." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const staff = getStaffFromRequest(req);
  if (!staff || staff.role !== "owner") {
    return NextResponse.json(
      { error: "Only the Owner can delete ratings." },
      { status: 403 }
    );
  }

  const url = new URL(req.url);
  const id = url.searchParams.get("id") || "";
  const store = readAdminStore();
  const exists = store.ratings.some((r) => r.id === id);
  if (!exists) {
    return NextResponse.json({ error: "Rating not found." }, { status: 404 });
  }
  store.ratings = store.ratings.filter((r) => r.id !== id);
  appendAuditLog(store, {
    actorEmail: staff.email,
    actorRole: staff.role,
    action: "RATING_DELETED",
    target: id,
    ip: getClientIp(req),
    status: "success",
  });
  writeAdminStore(store);
  return NextResponse.json({ ok: true });
}
