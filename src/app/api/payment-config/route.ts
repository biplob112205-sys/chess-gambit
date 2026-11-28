import { NextResponse } from "next/server";
import {
  appendAuditLog,
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
  type CouponCode,
  type PaymentConfig,
} from "@/lib/orders-server";
import { getClientIp, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const store = readAdminStore();
  const couponCode = url.searchParams.get("coupon");

  if (couponCode) {
    const found = store.coupons.find(
      (c) =>
        c.active && c.code.toUpperCase() === couponCode.trim().toUpperCase()
    );
    if (!found) {
      return NextResponse.json(
        { valid: false, error: "Invalid coupon code." },
        { status: 404 }
      );
    }
    return NextResponse.json({ valid: true, coupon: found });
  }

  const staff = getStaffFromRequest(req);
  return NextResponse.json({
    config: store.paymentConfig,
    coupons: staff
      ? store.coupons
      : store.coupons.filter((c) => c.active),
  });
}

export async function PUT(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const staff = getStaffFromRequest(req);
  if (!staff || staff.role !== "owner") {
    return NextResponse.json(
      { error: "Only Owner can update payment config." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as Partial<PaymentConfig> & {
      coupons?: CouponCode[];
    };
    const store = readAdminStore();
    const { coupons, ...configFields } = body;
    store.paymentConfig = {
      ...store.paymentConfig,
      ...configFields,
      updatedAt: new Date().toISOString(),
    };
    if (Array.isArray(coupons)) {
      store.coupons = coupons.map((c) => ({
        code: String(c.code || "").trim().toUpperCase(),
        discountInr: Math.max(1, Number(c.discountInr || 10)),
        active: Boolean(c.active),
      }));
    }
    appendAuditLog(store, {
      actorEmail: staff.email,
      actorRole: staff.role,
      action: "PAYMENT_CONFIG_UPDATED",
      ip: getClientIp(req),
      status: "success",
      detail: `UPI: ${store.paymentConfig.upiId}`,
    });
    writeAdminStore(store);
    return NextResponse.json({
      config: store.paymentConfig,
      coupons: store.coupons,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}
