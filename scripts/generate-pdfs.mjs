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

    doc.fontSize(22).fillColor("#0F766E").text("Chess Gambit Academy");
    doc.moveDown(0.5);
    doc.fontSize(18).fillColor("#181715").text(title);
    doc.moveDown(1);

    for (const line of lines) {
      doc.fontSize(12).fillColor("#333333").text(line);
      doc.moveDown(0.6);
    }

    doc.end();
    stream.on("finish", resolve);
  });
}

async function main() {
  await createPdf(
    path.join(PUBLIC_DL, "free-stafford-cheat-sheet.pdf"),
    "Free Stafford Gambit 8-Move Cheat Sheet",
    [
      "1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4!",
      "If 7. Bxd8?? Bxf2+ 8. Ke2 Bg4# — Checkmate in 8 moves!",
      "Use the included PGN file to practice on Lichess or Chess.com.",
    ]
  );
  fs.writeFileSync(
    path.join(PUBLIC_DL, "free-stafford-cheat-sheet.pgn"),
    `[Event "Stafford Gambit 8-Move Trap"]\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4# 0-1\n`
  );

  await createPdf(
    path.join(PRIVATE_DL, "stafford-gambit-traps.pdf"),
    "Stafford Gambit 8-Move Playbook (Full Edition)",
    [
      "Main Line: 1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6",
      "Trap 1 (Bg5): 5. d3 Bc5 6. Bg5 Nxe4! 7. Bxd8 Bxf2+ 8. Ke2 Bg4#",
      "Trap 2 (Be2): 5. d3 Bc5 6. Be2 h5! preparing Ng4 and Qd4.",
    ]
  );
  fs.writeFileSync(
    path.join(PRIVATE_DL, "stafford-gambit-traps.pgn"),
    `[Event "Stafford Gambit Playbook"]\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4# 0-1\n`
  );

  await createPdf(
    path.join(PRIVATE_DL, "lasker-trap-guide.pdf"),
    "Albin Countergambit & Lasker Trap Guide",
    [
      "Main Line: 1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3!",
      "Lasker Underpromotion: 6. Bxb4 exf2+ 7. Ke2 fxg1=N+!",
      "Bonus Englund Trap: 1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Bc3 Bb4 7. Qd2 Bxc3 8. Qxc3 Qc1#",
    ]
  );
  fs.writeFileSync(
    path.join(PRIVATE_DL, "lasker-trap-guide.pgn"),
    `[Event "Lasker Trap"]\n1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3 6. Bxb4 exf2+ 7. Ke2 fxg1=N+ 0-1\n`
  );

  await createPdf(
    path.join(PRIVATE_DL, "beginner-to-1200-blueprint.pdf"),
    "Beginner to 1200 Opening Blueprint",
    [
      "3-Step Thinking System: 1) Check opponent threats 2) Look for checks/captures 3) Improve your worst piece.",
      "Always castle early and connect your rooks.",
    ]
  );
  fs.writeFileSync(
    path.join(PRIVATE_DL, "beginner-to-1200-blueprint.pgn"),
    `[Event "Englund Checkmate"]\n1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Bc3 Bb4 7. Qd2 Bxc3 8. Qxc3 Qc1# 0-1\n`
  );

  console.log("Generated all PDF and PGN files.");
}

main();
