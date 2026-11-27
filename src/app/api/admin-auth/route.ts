import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  getStaffFromRequest,
  hashStaffPassword,
  readAdminStore,
  signAdminToken,
  verifyStaffPassword,
  writeAdminStore,
  type AdminPermissions,
  type StaffAccount,
} from "@/lib/orders-server";

export const dynamic = "force-dynamic";

const OWNER_MASTER_CODE =
  process.env.OWNER_SETUP_CODE || "BIPLOB-OWNER-2026";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const store = readAdminStore();

  if (url.searchParams.get("status") === "1") {
    return NextResponse.json({
      setupComplete: store.staff.some((s) => s.role === "owner"),
    });
  }

  const staff = getStaffFromRequest(req);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    me: {
      id: staff.id,
      email: staff.email,
      name: staff.name,
      role: staff.role,
      permissions: staff.permissions,
    },
    staff:
      staff.role === "owner"
        ? store.staff.map((s) => ({
            id: s.id,
            email: s.email,
            name: s.name,
            role: s.role,
            permissions: s.permissions,
            createdAt: s.createdAt,
          }))
        : [],
    activeOtc: staff.role === "owner" ? store.activeOtc : null,
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");
    const store = readAdminStore();

    if (action === "first_time_setup") {
      if (store.staff.some((s) => s.role === "owner")) {
        return NextResponse.json(
          { error: "Owner account is already set up. Please sign in." },
          { status: 409 }
        );
      }
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "Biplob (Owner)").trim();
      const password = String(body.password || "");
      const code = String(body.code || "").trim();

      if (code !== OWNER_MASTER_CODE) {
        return NextResponse.json(
          { error: "Invalid Owner setup code." },
          { status: 403 }
        );
      }
      if (!email.includes("@") || password.length < 6) {
        return NextResponse.json(
          { error: "Valid Gmail and password (min 6 chars) required." },
          { status: 400 }
        );
      }

      const { salt, hash } = hashStaffPassword(password);
      const owner: StaffAccount = {
        id: `stf_${crypto.randomUUID().slice(0, 10)}`,
        email,
        name,
        role: "owner",
        passwordSalt: salt,
        passwordHash: hash,
        permissions: {
          canApprovePayments: true,
          canManagePdfs: true,
          canManageLessons: true,
          canManageBranding: true,
          canManageAssets: true,
        },
        createdAt: new Date().toISOString(),
      };
      store.staff.push(owner);
      writeAdminStore(store);

      return NextResponse.json({
        token: signAdminToken(owner),
        me: {
          id: owner.id,
          email: owner.email,
          name: owner.name,
          role: owner.role,
          permissions: owner.permissions,
        },
      });
    }

    if (action === "login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const match = store.staff.find((s) => s.email.toLowerCase() === email);
      if (!match || !verifyStaffPassword(password, match.passwordSalt, match.passwordHash)) {
        return NextResponse.json(
          { error: "Invalid staff credentials." },
          { status: 401 }
        );
      }
      return NextResponse.json({
        token: signAdminToken(match),
        me: {
          id: match.id,
          email: match.email,
          name: match.name,
          role: match.role,
          permissions: match.permissions,
        },
      });
    }

    if (action === "login_otc") {
      const otc = String(body.otc || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");

      const match = store.staff.find((s) => s.email.toLowerCase() === email);
      if (match && verifyStaffPassword(password, match.passwordSalt, match.passwordHash)) {
        return NextResponse.json({
          token: signAdminToken(match),
          me: {
            id: match.id,
            email: match.email,
            name: match.name,
            role: match.role,
            permissions: match.permissions,
          },
        });
      }

      if (
        store.activeOtc &&
        store.activeOtc.code === otc &&
        new Date(store.activeOtc.expiresAt).getTime() > Date.now()
      ) {
        const owner = store.staff.find((s) => s.role === "owner");
        if (owner) {
          return NextResponse.json({
            token: signAdminToken(owner),
            me: {
              id: owner.id,
              email: owner.email,
              name: owner.name,
              role: owner.role,
              permissions: owner.permissions,
            },
          });
        }
      }

      return NextResponse.json({ error: "Invalid credentials or OTC." }, { status: 401 });
    }

    // Protected Owner-only actions
    const requester = getStaffFromRequest(req);
    if (!requester || requester.role !== "owner") {
      return NextResponse.json(
        { error: "Only the Owner can perform this action." },
        { status: 403 }
      );
    }

    if (action === "generate_otc") {
      const code = `CGA-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      store.activeOtc = {
        code,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      };
      writeAdminStore(store);
      return NextResponse.json({ activeOtc: store.activeOtc });
    }

    if (action === "create_admin") {
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "Admin").trim();
      const password = String(body.password || "");
      const permissions = (body.permissions || {}) as Partial<AdminPermissions>;
      if (!email.includes("@") || password.length < 6) {
        return NextResponse.json(
          { error: "Valid email and password (min 6 chars) required." },
          { status: 400 }
        );
      }
      if (store.staff.some((s) => s.email.toLowerCase() === email)) {
        return NextResponse.json({ error: "Staff email already exists." }, { status: 409 });
      }
      const { salt, hash } = hashStaffPassword(password);
      const admin: StaffAccount = {
        id: `stf_${crypto.randomUUID().slice(0, 10)}`,
        email,
        name,
        role: "admin",
        passwordSalt: salt,
        passwordHash: hash,
        permissions: {
          canApprovePayments: Boolean(permissions.canApprovePayments ?? true),
          canManagePdfs: Boolean(permissions.canManagePdfs ?? false),
          canManageLessons: Boolean(permissions.canManageLessons ?? false),
          canManageBranding: Boolean(permissions.canManageBranding ?? false),
          canManageAssets: Boolean(permissions.canManageAssets ?? false),
        },
        createdAt: new Date().toISOString(),
      };
      store.staff.push(admin);
      writeAdminStore(store);
      return NextResponse.json({ created: admin.id });
    }

    if (action === "remove_admin") {
      const id = String(body.id || "");
      store.staff = store.staff.filter((s) => s.id !== id || s.role === "owner");
      writeAdminStore(store);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error." },
      { status: 500 }
    );
  }
}
