import { NextResponse } from "next/server";
import {
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
  type SiteConfig,
} from "@/lib/orders-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = readAdminStore();
  return NextResponse.json({ site: store.siteConfig });
}

export async function PUT(req: Request) {
  const staff = getStaffFromRequest(req);
  if (!staff || (!staff.permissions.canManageBranding && staff.role !== "owner")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<SiteConfig>;
    const store = readAdminStore();
    store.siteConfig = {
      ...store.siteConfig,
      ...body,
      updatedAt: new Date().toISOString(),
    };
    writeAdminStore(store);
    return NextResponse.json({ site: store.siteConfig });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}
