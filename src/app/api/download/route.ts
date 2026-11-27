import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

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
  "pdf-1200-blueprint": {
    pdf: "beginner-to-1200-blueprint.pdf",
    pgn: "beginner-to-1200-blueprint.pgn",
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
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
