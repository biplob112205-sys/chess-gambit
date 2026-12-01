import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  appendAuditLog,
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
  type OrderStatus,
  type PaymentOrder,
} from "@/lib/orders-server";
import {
  checkRateLimit,
  getClientIp,
  parseCookie,
  recordRateLimitHit,
  verifySameOrigin,
} from "@/lib/security";
import { USER_COOKIE_NAME, verifyUserToken } from "@/lib/user-token";

export const dynamic = "force-dynamic";

const AUTHORITATIVE_PRICES: Record<string, number> = {
  "pdf-lasker-albin": 49,
  "pdf-stafford-traps": 49,
  "pdf-london-blueprint": 49,
  "pdf-endgame-rook": 49,
  "pdf-1200-blueprint": 49,
  "pdf-middlegame-tactics": 49,
  "course-lasker-albin": 199,
};

function getVerifiedUserId(req: Request): string | null {
  const auth = req.headers.get("authorization") || "";
  const bearerToken = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const cookieToken = parseCookie(req, USER_COOKIE_NAME);
  return verifyUserToken(bearerToken || cookieToken);
}

function isValidScreenshotDataUrl(val: unknown): val is string {
  if (typeof val !== "string") return false;
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) {
    return false;
  }
  return val.length <= 2_600_000;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const userId = url.searchParams.get("userId");
  const store = readAdminStore();

  const staff = getStaffFromRequest(req);
  if (staff) {
    return NextResponse.json({
      orders: userId
        ? store.orders.filter((o) => o.userId === userId)
        : store.orders,
    });
  }

  const verifiedUserId = getVerifiedUserId(req);
  if (!verifiedUserId || (userId && userId !== verifiedUserId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    orders: store.orders.filter((o) => o.userId === verifiedUserId),
  });
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rlKey = `order_create:${ip}`;
  const rl = checkRateLimit(rlKey, 10, 15 * 60 * 1000, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many order submissions. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }
  recordRateLimitHit(rlKey, 10, 15 * 60 * 1000, 15 * 60 * 1000);

  try {
    const verifiedUserId = getVerifiedUserId(req);
    if (!verifiedUserId) {
      return NextResponse.json(
        { error: "Please sign in before submitting a payment order." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const itemId = String(body.itemId || "").trim();
    const utrNumber = String(body.utrNumber || "").trim().toUpperCase();

    if (!itemId || utrNumber.length < 6 || utrNumber.length > 40) {
      return NextResponse.json(
        { error: "Valid itemId and UTR number (6-40 chars) required." },
        { status: 400 }
      );
    }

    const basePrice = AUTHORITATIVE_PRICES[itemId];
    if (!basePrice) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    if (body.screenshotDataUrl && !isValidScreenshotDataUrl(body.screenshotDataUrl)) {
      return NextResponse.json(
        { error: "Invalid payment screenshot format or file too large (max 2MB)." },
        { status: 400 }
      );
    }

    const store = readAdminStore();
    const duplicateUtr = store.orders.some(
      (o) =>
        o.utrNumber.trim().toUpperCase() === utrNumber &&
        o.status !== "rejected"
    );
    if (duplicateUtr) {
      return NextResponse.json(
        { error: "This UTR number has already been submitted." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const couponCode = body.couponCode
      ? String(body.couponCode).toUpperCase()
      : undefined;
    const matchedCoupon = couponCode
      ? store.coupons.find((c) => c.active && c.code === couponCode)
      : undefined;

    const expectedAmountInr = Math.max(
      1,
      basePrice - (matchedCoupon?.discountInr ?? 0)
    );

    const order: PaymentOrder = {
      id: `ord_${crypto.randomUUID().slice(0, 10)}`,
      userId: verifiedUserId,
      userName: String(body.userName || "Player").slice(0, 80),
      userEmail: String(body.userEmail || "").slice(0, 120),
      userPhone: body.userPhone ? String(body.userPhone).slice(0, 24) : undefined,
      itemId,
      itemType: body.itemType === "course" ? "course" : "pdf",
      itemSlug: String(body.itemSlug || "").slice(0, 80),
      itemTitle: String(body.itemTitle || itemId).slice(0, 120),
      expectedAmountInr,
      amountPaidInr: expectedAmountInr,
      couponCode: matchedCoupon?.code,
      discountInr: matchedCoupon?.discountInr,
      screenshotDataUrl: isValidScreenshotDataUrl(body.screenshotDataUrl)
        ? body.screenshotDataUrl
        : null,
      buyerMessage: body.buyerMessage
        ? String(body.buyerMessage).slice(0, 300)
        : undefined,
      utrNumber,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(order);
    writeAdminStore(store);

    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order error." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const staff = getStaffFromRequest(req);
  if (!staff || (!staff.permissions.canApprovePayments && staff.role !== "owner")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(req);

  try {
    const body = (await req.json()) as {
      orderId?: string;
      status?: OrderStatus;
      adminNote?: string;
    };
    const store = readAdminStore();
    const target = store.orders.find((o) => o.id === body.orderId);
    if (!target) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (
      body.status === "approved" ||
      body.status === "rejected" ||
      body.status === "pending"
    ) {
      target.status = body.status;
    }
    if (typeof body.adminNote === "string") {
      target.adminNote = body.adminNote.slice(0, 300);
    }
    target.updatedAt = new Date().toISOString();

    appendAuditLog(store, {
      actorEmail: staff.email,
      actorRole: staff.role,
      action:
        target.status === "approved"
          ? "ORDER_APPROVED"
          : target.status === "rejected"
            ? "ORDER_REJECTED"
            : "ORDER_UPDATED",
      target: `${target.id} (UTR ${target.utrNumber})`,
      ip,
      status: "success",
      detail: `${target.itemTitle} — ₹${target.expectedAmountInr}`,
    });

    writeAdminStore(store);
    return NextResponse.json({ order: target });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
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
      { error: "Only the Owner can delete orders." },
      { status: 403 }
    );
  }

  try {
    const url = new URL(req.url);
    const orderId = url.searchParams.get("orderId") || "";
    const store = readAdminStore();
    const target = store.orders.find((o) => o.id === orderId);
    if (!target) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    store.orders = store.orders.filter((o) => o.id !== orderId);
    appendAuditLog(store, {
      actorEmail: staff.email,
      actorRole: staff.role,
      action: "ORDER_DELETED",
      target: `${target.id} (UTR ${target.utrNumber})`,
      ip: getClientIp(req),
      status: "success",
    });
    writeAdminStore(store);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed." },
      { status: 500 }
    );
  }
}
