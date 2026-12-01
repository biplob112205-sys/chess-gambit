import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { readAdminStore } from "@/lib/orders-server";
import { parseCookie } from "@/lib/security";
import { USER_COOKIE_NAME, verifyUserToken } from "@/lib/user-token";

export const dynamic = "force-dynamic";

const ITEM_FILES: Record<string, { pdf: string; pgn: string }> = {
  "pdf-stafford-traps": {
    pdf: "stafford-gambit-traps.pdf",
    pgn: "stafford-gambit-traps.pgn",
  },
  "pdf-lasker-albin": {
    pdf: "lasker-trap-guide.pdf",
    pgn: "lasker-trap-guide.pgn",
  },
  "pdf-london-blueprint": {
    pdf: "london-system-blueprint.pdf",
    pgn: "london-system-blueprint.pgn",
  },
  "pdf-endgame-rook": {
    pdf: "endgame-rook-mastery.pdf",
    pgn: "endgame-rook-mastery.pgn",
  },
  "pdf-1200-blueprint": {
    pdf: "beginner-to-1200-blueprint.pdf",
    pgn: "beginner-to-1200-blueprint.pgn",
  },
  "pdf-middlegame-tactics": {
    pdf: "middlegame-attacking-patterns.pdf",
    pgn: "middlegame-attacking-patterns.pgn",
  },
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const item = url.searchParams.get("item") || "";
  const type = url.searchParams.get("type") === "pgn" ? "pgn" : "pdf";
  const mapping = ITEM_FILES[item];

  if (!mapping) {
    return NextResponse.json({ error: "Playbook not found." }, { status: 404 });
  }

  // Enforce verified purchase before serving paid PDF/PGN files
  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const queryToken = url.searchParams.get("token") || "";
  const cookieToken = parseCookie(req, USER_COOKIE_NAME);
  const verifiedUserId = verifyUserToken(bearerToken || queryToken || cookieToken);

  if (!verifiedUserId) {
    return NextResponse.json(
      { error: "Authentication required to download this playbook." },
      { status: 401 }
    );
  }

  const store = readAdminStore();
  const hasApprovedOrder = store.orders.some(
    (o) =>
      o.userId === verifiedUserId &&
      o.itemId === item &&
      o.status === "approved"
  );

  if (!hasApprovedOrder) {
    return NextResponse.json(
      { error: "Purchase not approved for this account." },
      { status: 403 }
    );
  }

  const filename = mapping[type];
  const filePath = path.join(process.cwd(), "private-downloads", filename);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File not generated yet." }, { status: 404 });
  }

  const data = fs.readFileSync(filePath);
  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": type === "pdf" ? "application/pdf" : "application/x-chess-pgn",
      "Content-Disposition": `inline; filename="${filename}"`,
    },
  });
}
