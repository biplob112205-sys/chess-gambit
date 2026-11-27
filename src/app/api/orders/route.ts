import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
  type OrderStatus,
  type PaymentOrder,
} from "@/lib/orders-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const userId = url.searchParams.get("userId");
  const store = readAdminStore();

  if (userId) {
    return NextResponse.json({
      orders: store.orders.filter((o) => o.userId === userId),
    });
  }

  const staff = getStaffFromRequest(req);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ orders: store.orders });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const userId = String(body.userId || "").trim();
    const itemId = String(body.itemId || "").trim();
    const utrNumber = String(body.utrNumber || "").trim();

    if (!userId || !itemId || utrNumber.length < 6) {
      return NextResponse.json(
        { error: "Valid userId, itemId, and UTR number (min 6 chars) required." },
        { status: 400 }
      );
    }

    const store = readAdminStore();
    const now = new Date().toISOString();
    const couponCode = body.couponCode ? String(body.couponCode).toUpperCase() : undefined;
    const matchedCoupon = couponCode
      ? store.coupons.find((c) => c.active && c.code === couponCode)
      : undefined;

    const order: PaymentOrder = {
      id: `ord_${crypto.randomUUID().slice(0, 10)}`,
      userId,
      userName: String(body.userName || "Player"),
      userEmail: String(body.userEmail || ""),
      userPhone: body.userPhone ? String(body.userPhone) : undefined,
      itemId,
      itemType: body.itemType === "course" ? "course" : "pdf",
      itemSlug: String(body.itemSlug || ""),
      itemTitle: String(body.itemTitle || itemId),
      expectedAmountInr: Number(body.expectedAmountInr || 99),
      amountPaidInr: Number(body.amountPaidInr || 99),
      couponCode: matchedCoupon?.code,
      discountInr: matchedCoupon?.discountInr,
      screenshotDataUrl: body.screenshotDataUrl ? String(body.screenshotDataUrl) : null,
      buyerMessage: body.buyerMessage ? String(body.buyerMessage) : undefined,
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
  const staff = getStaffFromRequest(req);
  if (!staff || (!staff.permissions.canApprovePayments && staff.role !== "owner")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
    if (body.status === "approved" || body.status === "rejected" || body.status === "pending") {
      target.status = body.status;
    }
    if (typeof body.adminNote === "string") {
      target.adminNote = body.adminNote;
    }
    target.updatedAt = new Date().toISOString();
    writeAdminStore(store);

    return NextResponse.json({ order: target });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}
