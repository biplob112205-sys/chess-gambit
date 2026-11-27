import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
} from "@/lib/orders-server";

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
      page: String(body.page || "/"),
      createdAt: new Date().toISOString(),
    });
    writeAdminStore(store);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to save rating." }, { status: 500 });
  }
}
