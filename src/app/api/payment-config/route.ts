import { NextResponse } from "next/server";
import {
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
  type PaymentConfig,
} from "@/lib/orders-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const store = readAdminStore();
  const couponCode = url.searchParams.get("coupon");

  if (couponCode) {
    const found = store.coupons.find(
      (c) => c.active && c.code.toUpperCase() === couponCode.trim().toUpperCase()
    );
    if (!found) {
      return NextResponse.json({ valid: false, error: "Invalid coupon code." }, { status: 404 });
    }
    return NextResponse.json({ valid: true, coupon: found });
  }

  return NextResponse.json({
    config: store.paymentConfig,
    coupons: store.coupons.filter((c) => c.active),
  });
}

export async function PUT(req: Request) {
  const staff = getStaffFromRequest(req);
  if (!staff || staff.role !== "owner") {
    return NextResponse.json({ error: "Only Owner can update payment config." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Partial<PaymentConfig>;
    const store = readAdminStore();
    store.paymentConfig = {
      ...store.paymentConfig,
      ...body,
      updatedAt: new Date().toISOString(),
    };
    writeAdminStore(store);
    return NextResponse.json({ config: store.paymentConfig });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}
