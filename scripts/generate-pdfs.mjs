import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";

const ROOT = process.cwd();
const PUBLIC_DL = path.join(ROOT, "public", "downloads");
const PRIVATE_DL = path.join(ROOT, "private-downloads");

fs.mkdirSync(PUBLIC_DL, { recursive: true });
fs.mkdirSync(PRIVATE_DL, { recursive: true });

function createPdf(filePath, title, lines) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.fontSize(20).fillColor("#0F0F0F").text("Chess Gambit");
    doc.moveDown(0.4);
    doc.fontSize(17).fillColor("#111827").text(title);
    doc.moveDown(0.8);

    for (const line of lines) {
      doc.fontSize(12).fillColor("#374151").text(line);
      doc.moveDown(0.5);
    }

    doc.end();
    stream.on("finish", resolve);
  });
}

async function main() {
  const items = [
    {
      dir: PUBLIC_DL,
      slug: "free-stafford-cheat-sheet",
      title: "Stafford 8-Move Trap (Free Sample)",
      lines: [
        "1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4!",
        "If 7. Bxd8?? Bxf2+ 8. Ke2 Bg4# — Checkmate in 8 moves!",
      ],
      pgn: `[Event "Stafford Trap"]\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "stafford-gambit-traps",
      title: "Stafford Gambit: 8-Move Traps",
      lines: [
        "1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5",
        "Trap 1 (Bg5): 6...Nxe4! 7. Bxd8 Bxf2+ 8. Ke2 Bg4#",
      ],
      pgn: `[Event "Stafford Gambit"]\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "lasker-trap-guide",
      title: "Albin Countergambit: Lasker Trap",
      lines: [
        "1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3!",
        "6. Bxb4 exf2+ 7. Ke2 fxg1=N+! — Famous Lasker Knight underpromotion.",
      ],
      pgn: `[Event "Lasker Trap"]\n1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3 6. Bxb4 exf2+ 7. Ke2 fxg1=N+ 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "london-system-blueprint",
      title: "London System Blueprint",
      lines: [
        "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3",
        "Build the pyramid structure and launch the Greek Gift on h7.",
      ],
      pgn: `[Event "London System"]\n1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 *\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "endgame-rook-mastery",
      title: "Endgame Rook Mastery",
      lines: [
        "Lucena Position: Build the bridge on the 4th rank to shield your King from checks.",
        "Philidor Defense: Keep your Rook on the 3rd rank until the pawn advances.",
      ],
      pgn: `[Event "Lucena Bridge"]\n[FEN "4K3/4P1R1/8/8/8/8/4r3/5k2 w - - 0 1"]\n*\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "beginner-to-1200-blueprint",
      title: "3-Step Thinking & Calculation",
      lines: [
        "Step 1: Check all opponent checks, captures, and threats.",
        "Step 2: Look for your own checks, captures, and threats.",
        "Step 3: Improve your worst-placed piece.",
      ],
      pgn: `[Event "Englund Trap"]\n1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Bc3 Bb4 7. Qd2 Bxc3 8. Qxc3 Qc1# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "middlegame-attacking-patterns",
      title: "Middlegame Attacking Patterns",
      lines: [
        "Target f7/f2 with Bishop + Knight battery.",
        "Use pins and discovered checks to win material cleanly.",
      ],
      pgn: `[Event "Attacking Patterns"]\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 *\n`,
    },
  ];

  for (const item of items) {
    await createPdf(path.join(item.dir, `${item.slug}.pdf`), item.title, item.lines);
    fs.writeFileSync(path.join(item.dir, `${item.slug}.pgn`), item.pgn);
  }
  console.log("Generated all 7 PDF and PGN files.");
}

main();
