import { NextResponse } from "next/server";
import {
  appendAuditLog,
  getStaffFromRequest,
  readAdminStore,
  writeAdminStore,
  type PlaybookOverride,
  type SiteConfig,
} from "@/lib/orders-server";
import { getClientIp, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = readAdminStore();
  return NextResponse.json({
    site: store.siteConfig,
    playbookOverrides: store.playbookOverrides || {},
  });
}

export async function PUT(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const staff = getStaffFromRequest(req);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<SiteConfig> & {
      playbookOverrides?: Record<string, PlaybookOverride>;
    };
    const store = readAdminStore();

    if (body.playbookOverrides !== undefined) {
      if (staff.role !== "owner" && !staff.permissions.canManagePdfs) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      store.playbookOverrides = body.playbookOverrides;
      appendAuditLog(store, {
        actorEmail: staff.email,
        actorRole: staff.role,
        action: "PLAYBOOKS_UPDATED",
        ip: getClientIp(req),
        status: "success",
      });
    } else {
      if (
        staff.role !== "owner" &&
        !staff.permissions.canManageBranding &&
        !staff.permissions.canManageAssets
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const { playbookOverrides: _ignored, ...siteFields } = body;
      void _ignored;
      store.siteConfig = {
        ...store.siteConfig,
        ...siteFields,
        updatedAt: new Date().toISOString(),
      };
      appendAuditLog(store, {
        actorEmail: staff.email,
        actorRole: staff.role,
        action: "CMS_UPDATED",
        ip: getClientIp(req),
        status: "success",
        detail: `Maintenance: ${store.siteConfig.maintenanceMode ? "ON" : "OFF"}`,
      });
    }

    writeAdminStore(store);
    return NextResponse.json({
      site: store.siteConfig,
      playbookOverrides: store.playbookOverrides,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}
