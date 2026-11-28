import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";

const ROOT = process.cwd();
const PUBLIC_DL = path.join(ROOT, "public", "downloads");
const PRIVATE_DL = path.join(ROOT, "private-downloads");

fs.mkdirSync(PUBLIC_DL, { recursive: true });
fs.mkdirSync(PRIVATE_DL, { recursive: true });

function createPdf(filePath, title, subtitle, movesLine, steps, drillTip) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ margin: 48 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Brand Header Bar
    doc.rect(0, 0, doc.page.width, 64).fill("#15803D");
    doc
      .fontSize(18)
      .fillColor("#FFFFFF")
      .text("CHESS GAMBIT ACADEMY", 48, 22, { characterSpacing: 1.2 });

    doc.moveDown(2.2);
    doc.fontSize(22).fillColor("#0F172A").text(title);
    doc.moveDown(0.3);
    doc.fontSize(12).fillColor("#475569").text(subtitle);
    doc.moveDown(1);

    // Key Move Sequence Box
    doc
      .roundedRect(48, doc.y, doc.page.width - 96, 48, 6)
      .fillAndStroke("#F0FDF4", "#BBF7D0");
    doc
      .fontSize(11)
      .fillColor("#15803D")
      .text(`KEY SEQUENCE: ${movesLine}`, 60, doc.y + 16, {
        width: doc.page.width - 120,
      });

    doc.moveDown(3);
    doc.fontSize(14).fillColor("#0F172A").text("Move-by-Move Breakdown");
    doc.moveDown(0.5);

    for (let i = 0; i < steps.length; i++) {
      doc
        .fontSize(11)
        .fillColor("#1E293B")
        .text(`${i + 1}. ${steps[i]}`, { lineGap: 4 });
      doc.moveDown(0.4);
    }

    doc.moveDown(1);
    doc.fontSize(12).fillColor("#15803D").text("Practice Online:");
    doc.fontSize(11).fillColor("#334155").text(drillTip);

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
      subtitle: "Visual trap cheat sheet after 1.e4 e5 2.Nf3 Nf6",
      movesLine: "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Bc5 6.Bg5 Nxe4!",
      steps: [
        "Play 3...Nc6 to invite White to trade Knights on c6.",
        "Recapture with 4...dxc6 to open your Bishop and Queen diagonals.",
        "Develop 5...Bc5 aiming straight at White's weak f2 pawn.",
        "After 6.Bg5, spring the trap with 6...Nxe4! leaving your Queen hanging.",
        "If 7.Bxd8?? Bxf2+ 8.Ke2 Bg4# — Checkmate in 8 moves!",
      ],
      drillTip:
        "Open the Free Practice Trial on Chess Gambit to test these exact moves on the board.",
      pgn: `[Event "Stafford Trap"]\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "stafford-gambit-traps",
      title: "Stafford Gambit: 8-Move Traps",
      subtitle: "Complete trap manual with sideline refutations",
      movesLine: "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Bc5",
      steps: [
        "Main Trap (6.Bg5): Play 6...Nxe4! If 7.Bxd8 Bxf2+ 8.Ke2 Bg4#.",
        "If White plays 7.dxe4 instead of taking the Queen, play 7...Qxg5 and dominate.",
        "Against 6.Be2, strike with 6...h5! preparing Ng4 and Qd4 targeting f2.",
        "Against 5.Be2, play 5...Bc5 6.O-O h5! launching a fast Kingside attack.",
      ],
      drillTip:
        "Use 'Practice Moves' in My Library to drill every Stafford trap move-by-move.",
      pgn: `[Event "Stafford Gambit"]\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "lasker-trap-guide",
      title: "Albin Countergambit: Lasker Trap",
      subtitle: "Punish 1.d4 d5 2.c4 with the famous Knight underpromotion",
      movesLine: "1.d4 d5 2.c4 e5 3.dxe5 d4 4.e3 Bb4+ 5.Bd2 dxe3!",
      steps: [
        "Respond to 2.c4 with 2...e5! immediately fighting for the center.",
        "Push 3...d4 to cramp White's Knights and block natural development.",
        "Play 4...Bb4+ forcing White to block with Bd2.",
        "Play 5...dxe3! ignoring the Bishop on b4.",
        "After 6.Bxb4 exf2+ 7.Ke2 fxg1=N+! you promote to a Knight with check and win!",
      ],
      drillTip:
        "Use 'Practice Moves' in My Library to drill the Lasker Knight underpromotion.",
      pgn: `[Event "Lasker Trap"]\n1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3 6. Bxb4 exf2+ 7. Ke2 fxg1=N+ 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "london-system-blueprint",
      title: "London System Blueprint",
      subtitle: "Universal White opening setup against any Black defense",
      movesLine: "1.d4 d5 2.Bf4 Nf6 3.e3 e6 4.Nf3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.Bg3",
      steps: [
        "Always play 2.Bf4 before 3.e3 so your dark-squared Bishop stays active.",
        "Reinforce d4 with c3 and e3 to form an unbreakable pawn pyramid.",
        "Drop the Bishop to g3 if attacked by Bd6 — hxg3 opens your Rook's h-file!",
        "Plant your Knight on e5 and prepare the Greek Gift Bxh7+ when Black castles.",
      ],
      drillTip: "Practice the Englund & London patterns inside My Library.",
      pgn: `[Event "London System"]\n1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 *\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "endgame-rook-mastery",
      title: "Endgame Rook Mastery",
      subtitle: "Master the Lucena Bridge and Philidor Defense",
      movesLine: "Lucena: 1.Rg4! Re1 2.Kd7 Rd1+ 3.Ke6 Re1+ 4.Kd6 Rd1+ 5.Rd4",
      steps: [
        "Lucena Position: Place your Rook on the 4th rank (Rg4) before moving the King.",
        "Walk your King out toward the Rook so it can shelter behind it.",
        "Block the final check with Rd4! and promote your pawn safely.",
        "Philidor Defense: Keep your defending Rook on the 3rd rank until the pawn pushes.",
      ],
      drillTip: "Drill the Lucena Bridge step-by-step from My Library.",
      pgn: `[Event "Lucena Bridge"]\n[FEN "4K3/4P1R1/8/8/8/8/4r3/5k2 w - - 0 1"]\n*\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "beginner-to-1200-blueprint",
      title: "3-Step Thinking & Calculation",
      subtitle: "Stop blundering and spot tactical wins in under 5 seconds",
      movesLine: "Checks -> Captures -> Threats (Before Every Move)",
      steps: [
        "Step 1 (Opponent Check): Ask what your opponent's last move threatens.",
        "Step 2 (Forcing Moves): Scan all Checks, then Captures, then Threats.",
        "Step 3 (Worst Piece): If no tactic exists, improve your least active piece.",
        "Bonus Englund Trap: 1.d4 e5 2.dxe5 Nc6 3.Nf3 Qe7 4.Bf4 Qb4+ wins on the spot.",
      ],
      drillTip: "Practice spotting double attacks in the Practice Drills arena.",
      pgn: `[Event "Englund Trap"]\n1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Bc3 Bb4 7. Qd2 Bxc3 8. Qxc3 Qc1# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "middlegame-attacking-patterns",
      title: "Middlegame Attacking Patterns",
      subtitle: "Fried Liver f7 sacrifices, pins, and double attacks",
      movesLine: "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 6.Nxf7! Kxf7 7.Qf3+",
      steps: [
        "Spot weak f7/f2 squares before your opponent castles.",
        "Attack f7 twice with Bc4 + Ng5.",
        "Sacrifice on f7 (6.Nxf7!) to drag the King into the center.",
        "Follow immediately with 7.Qf3+ forking the King and the pinned Knight on d5.",
      ],
      drillTip: "Drill the Fried Liver f7 Sacrifice in My Library.",
      pgn: `[Event "Fried Liver"]\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ *\n`,
    },
  ];

  for (const item of items) {
    await createPdf(
      path.join(item.dir, `${item.slug}.pdf`),
      item.title,
      item.subtitle,
      item.movesLine,
      item.steps,
      item.drillTip
    );
    fs.writeFileSync(path.join(item.dir, `${item.slug}.pgn`), item.pgn);
  }
  console.log("Generated all 7 professional PDF and PGN files.");
}

main();
