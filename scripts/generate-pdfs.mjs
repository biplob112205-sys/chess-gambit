import fs from "fs";
import path from "path";
import { Chess } from "chess.js";
import PDFDocument from "pdfkit";

const ROOT = process.cwd();
const PUBLIC_DL = path.join(ROOT, "public", "downloads");
const PRIVATE_DL = path.join(ROOT, "private-downloads");
const PIECES_DIR = path.join(ROOT, "public", "chess-assets", "pieces", "neo");

fs.mkdirSync(PUBLIC_DL, { recursive: true });
fs.mkdirSync(PRIVATE_DL, { recursive: true });

// Preload all 12 neo piece PNG buffers once
const PIECE_BUFFERS = {};
for (const code of [
  "wp", "wn", "wb", "wr", "wq", "wk",
  "bp", "bn", "bb", "br", "bq", "bk",
]) {
  const p = path.join(PIECES_DIR, `${code}.png`);
  if (fs.existsSync(p)) {
    PIECE_BUFFERS[code] = fs.readFileSync(p);
  }
}

function squareToXY(sq, boardX, boardY, sqSize, orientation) {
  const file = sq.charCodeAt(0) - "a".charCodeAt(0);
  const rank = parseInt(sq[1], 10) - 1;
  const col = orientation === "white" ? file : 7 - file;
  const row = orientation === "white" ? 7 - rank : rank;
  return {
    x: boardX + col * sqSize,
    y: boardY + row * sqSize,
  };
}

function drawArrow(doc, fromSq, toSq, color, boardX, boardY, sqSize, orientation) {
  const from = squareToXY(fromSq, boardX, boardY, sqSize, orientation);
  const to = squareToXY(toSq, boardX, boardY, sqSize, orientation);
  const x1 = from.x + sqSize / 2;
  const y1 = from.y + sqSize / 2;
  const x2 = to.x + sqSize / 2;
  const y2 = to.y + sqSize / 2;

  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = sqSize * 0.36;
  const shorten = sqSize * 0.14;
  const endX = x2 - Math.cos(angle) * shorten;
  const endY = y2 - Math.sin(angle) * shorten;

  doc.save();
  doc.strokeColor(color).fillColor(color).lineWidth(Math.max(2.5, sqSize * 0.13));
  doc.opacity(0.88);
  doc
    .moveTo(x1, y1)
    .lineTo(endX - Math.cos(angle) * (headLen * 0.5), endY - Math.sin(angle) * (headLen * 0.5))
    .stroke();

  // Arrowhead triangle
  doc
    .moveTo(endX, endY)
    .lineTo(
      endX - headLen * Math.cos(angle - Math.PI / 6),
      endY - headLen * Math.sin(angle - Math.PI / 6)
    )
    .lineTo(
      endX - headLen * Math.cos(angle + Math.PI / 6),
      endY - headLen * Math.sin(angle + Math.PI / 6)
    )
    .closePath()
    .fill();
  doc.restore();
}

function drawChessboard(doc, {
  fen,
  orientation = "white",
  x,
  y,
  size = 210,
  highlights = [],
  arrows = [],
}) {
  const sqSize = size / 8;
  const chess = new Chess(fen);
  const board = chess.board();
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

  // Outer board frame
  doc
    .save()
    .roundedRect(x - 4, y - 4, size + 8, size + 8, 5)
    .fill("#262421")
    .restore();

  // Draw 64 squares
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const boardRow = orientation === "white" ? row : 7 - row;
      const boardCol = orientation === "white" ? col : 7 - col;
      const sqName = `${files[boardCol]}${8 - boardRow}`;
      const isLight = (boardRow + boardCol) % 2 === 0;
      const sx = x + col * sqSize;
      const sy = y + row * sqSize;

      doc.rect(sx, sy, sqSize, sqSize).fill(isLight ? "#EEEED2" : "#769656");

      if (highlights.includes(sqName)) {
        doc.save();
        doc.opacity(0.55);
        doc.rect(sx, sy, sqSize, sqSize).fill("#F6F669");
        doc.restore();
      }

      // Rank & file coordinate labels
      if (col === 0) {
        doc
          .fontSize(6.5)
          .fillColor(isLight ? "#769656" : "#EEEED2")
          .text(String(8 - boardRow), sx + 1.5, sy + 1.5, { lineBreak: false });
      }
      if (row === 7) {
        doc
          .fontSize(6.5)
          .fillColor(isLight ? "#769656" : "#EEEED2")
          .text(files[boardCol], sx + sqSize - 6, sy + sqSize - 8, { lineBreak: false });
      }

      // Piece PNG
      const piece = board[boardRow]?.[boardCol];
      if (piece) {
        const key = `${piece.color}${piece.type}`;
        const buf = PIECE_BUFFERS[key];
        if (buf) {
          const pad = sqSize * 0.08;
          doc.image(buf, sx + pad, sy + pad, {
            width: sqSize - pad * 2,
            height: sqSize - pad * 2,
          });
        }
      }
    }
  }

  // Draw tactical arrows on top
  for (const arrow of arrows) {
    const color = arrow.color || "#E11D48";
    drawArrow(doc, arrow.from, arrow.to, color, x, y, sqSize, orientation);
  }
}

function drawPageHeader(doc, title, pageNum, totalPages) {
  doc.rect(0, 0, doc.page.width, 46).fill("#262421");
  doc.rect(0, 46, doc.page.width, 3).fill("#81B64C");
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor("#FFFFFF")
    .text("CHESS GAMBIT ACADEMY", 42, 16, { lineBreak: false });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#989795")
    .text(`${title}  ·  Page ${pageNum} of ${totalPages}`, 42, 17, {
      align: "right",
      width: doc.page.width - 84,
      lineBreak: false,
    });
}

function buildStepPositions(startFen, moves) {
  const chess = startFen ? new Chess(startFen) : new Chess();
  const snapshots = [];
  for (const step of moves) {
    if (step.setupMoves) {
      for (const sm of step.setupMoves) {
        chess.move(sm);
      }
    }
    const m = step.san ? chess.move(step.san) : null;
    snapshots.push({
      ...step,
      fen: chess.fen(),
      highlights: step.highlights || (m ? [m.from, m.to] : []),
    });
  }
  return snapshots;
}

function createVisualPlaybookPdf(item) {
  return new Promise((resolve) => {
    const filePath = path.join(item.dir, `${item.slug}.pdf`);
    const doc = new PDFDocument({
      size: "A4",
      margin: 42,
      info: {
        Title: item.title,
        Author: "Chess Gambit Academy",
        Subject: item.subtitle,
      },
    });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    const steps = buildStepPositions(item.startFen, item.visualSteps);
    // 2 diagrams per middle page + cover page + final conversion page
    const diagramPages = Math.ceil(steps.length / 2);
    const totalPages = 2 + diagramPages;

    // ==================== PAGE 1: COVER & OVERVIEW ====================
    doc.rect(0, 0, doc.page.width, 140).fill("#262421");
    doc.rect(0, 140, doc.page.width, 5).fill("#81B64C");

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor("#81B64C")
      .text("CHESS GAMBIT ACADEMY · VISUAL PLAYBOOK", 42, 34);

    doc
      .font("Helvetica-Bold")
      .fontSize(24)
      .fillColor("#FFFFFF")
      .text(item.title, 42, 56, { width: doc.page.width - 84 });

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#D1D5DB")
      .text(item.subtitle, 42, 92, { width: doc.page.width - 84 });

    // Badge pill
    doc
      .roundedRect(42, 114, 155, 18, 4)
      .fill("#81B64C");
    doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .fillColor("#FFFFFF")
      .text(item.badge || "STEP-BY-STEP VISUAL GUIDE", 48, 119);

    // Key Sequence Box
    doc
      .roundedRect(42, 164, doc.page.width - 84, 46, 6)
      .fillAndStroke("#F0FDF4", "#86EFAC");
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("#166534")
      .text("KEY MOVE SEQUENCE", 54, 173);
    doc
      .font("Courier-Bold")
      .fontSize(10.5)
      .fillColor("#0F172A")
      .text(item.movesLine, 54, 188, { width: doc.page.width - 108 });

    // Hero Board on Cover (Final payoff or signature trap position)
    const heroStep = steps[item.heroIndex ?? steps.length - 1];
    drawChessboard(doc, {
      fen: heroStep.fen,
      orientation: item.orientation,
      x: 42,
      y: 230,
      size: 230,
      highlights: heroStep.highlights,
      arrows: heroStep.arrows || [],
    });

    // Cover Right Column: What You Will Master
    const rightX = 294;
    const rightW = doc.page.width - rightX - 42;
    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor("#0F172A")
      .text("What You Will Master", rightX, 232);

    let ry = 256;
    for (const bullet of item.masteryBullets) {
      doc.circle(rightX + 5, ry + 5, 3).fill("#81B64C");
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#334155")
        .text(bullet, rightX + 15, ry, { width: rightW - 15, lineGap: 2 });
      ry = doc.y + 10;
    }

    // Bottom Callout on Cover
    doc
      .roundedRect(42, 495, doc.page.width - 84, 115, 8)
      .fillAndStroke("#F8FAFC", "#CBD5E1");
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor("#0F172A")
      .text("How This Guide Works", 56, 510);
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#334155")
      .text(
        "1. Learn the exact setup moves from Move 1 so you can reach this position in real games.\n" +
          "2. Study the tactical arrows and yellow highlights on every board diagram.\n" +
          "3. Master the 'What If Opponent Plays...?' sidelines so no surprise can stop you.\n" +
          "4. Follow the Phase 2 Win Conversion Checklist on the final page to convert your advantage into Checkmate.",
        56,
        530,
        { width: doc.page.width - 112, lineGap: 4 }
      );

    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#64748B")
      .text(`Chess Gambit Academy  ·  Page 1 of ${totalPages}`, 42, doc.page.height - 40, {
        align: "center",
        width: doc.page.width - 84,
      });

    // ==================== STEP-BY-STEP DIAGRAM PAGES ====================
    for (let p = 0; p < diagramPages; p++) {
      doc.addPage();
      drawPageHeader(doc, item.title, p + 2, totalPages);

      const pair = steps.slice(p * 2, p * 2 + 2);
      pair.forEach((step, idx) => {
        const blockY = idx === 0 ? 74 : 426;
        const boardSize = 205;

        // Card container
        doc
          .roundedRect(42, blockY - 8, doc.page.width - 84, 326, 8)
          .fillAndStroke("#FFFFFF", "#E2E8F0");

        drawChessboard(doc, {
          fen: step.fen,
          orientation: item.orientation,
          x: 56,
          y: blockY + 8,
          size: boardSize,
          highlights: step.highlights,
          arrows: step.arrows || [],
        });

        const textX = 56 + boardSize + 22;
        const textW = doc.page.width - textX - 54;

        // Step Badge
        doc
          .roundedRect(textX, blockY + 8, 92, 18, 4)
          .fill("#262421");
        doc
          .font("Helvetica-Bold")
          .fontSize(8.5)
          .fillColor("#81B64C")
          .text(`STEP ${p * 2 + idx + 1}`, textX + 8, blockY + 13);

        doc
          .font("Helvetica-Bold")
          .fontSize(14)
          .fillColor("#0F172A")
          .text(step.heading, textX, blockY + 34, { width: textW });

        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor("#334155")
          .text(step.explanation, textX, doc.y + 8, {
            width: textW,
            lineGap: 3,
          });

        if (step.sideline) {
          const boxY = Math.max(doc.y + 12, blockY + 160);
          doc
            .roundedRect(textX, boxY, textW, 74, 6)
            .fillAndStroke("#FFFBEB", "#FCD34D");
          doc
            .font("Helvetica-Bold")
            .fontSize(8.5)
            .fillColor("#B45309")
            .text("WHAT IF OPPONENT PLAYS ANOTHER MOVE?", textX + 10, boxY + 9, {
              width: textW - 20,
            });
          doc
            .font("Helvetica")
            .fontSize(9)
            .fillColor("#78350F")
            .text(step.sideline, textX + 10, boxY + 23, {
              width: textW - 20,
              lineGap: 2,
            });
        }

        // Caption under board
        doc
          .font("Courier-Bold")
          .fontSize(8.5)
          .fillColor("#475569")
          .text(step.caption || "", 56, blockY + boardSize + 20, {
            width: boardSize,
            align: "center",
          });
      });
    }

    // ==================== FINAL PAGE: WIN CONVERSION & PGN ====================
    doc.addPage();
    drawPageHeader(doc, item.title, totalPages, totalPages);

    doc
      .font("Helvetica-Bold")
      .fontSize(18)
      .fillColor("#0F172A")
      .text("Phase 2: How to Continue & Win the Game", 42, 74);

    doc
      .font("Helvetica")
      .fontSize(10.5)
      .fillColor("#475569")
      .text(
        "Winning the opening trap is only half the battle. Follow these conversion principles to turn your advantage into a clean Checkmate:",
        42,
        102,
        { width: doc.page.width - 84, lineGap: 3 }
      );

    let cy = 148;
    item.conversionChecklist.forEach((rule, i) => {
      doc
        .roundedRect(42, cy, doc.page.width - 84, 54, 6)
        .fillAndStroke("#F8FAFC", "#E2E8F0");
      doc.circle(64, cy + 27, 12).fill("#81B64C");
      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor("#FFFFFF")
        .text(String(i + 1), 60, cy + 21);
      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor("#0F172A")
        .text(rule.title, 86, cy + 11, { width: doc.page.width - 140 });
      doc
        .font("Helvetica")
        .fontSize(9.5)
        .fillColor("#334155")
        .text(rule.detail, 86, cy + 27, { width: doc.page.width - 140 });
      cy += 64;
    });

    // Full PGN Box
    const pgnY = cy + 12;
    doc
      .roundedRect(42, pgnY, doc.page.width - 84, 108, 6)
      .fillAndStroke("#262421", "#3D3B38");
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("#81B64C")
      .text("COMPLETE PGN NOTATION (IMPORT TO LICHESS / CHESS.COM)", 54, pgnY + 12);
    doc
      .font("Courier")
      .fontSize(9.5)
      .fillColor("#F8FAFC")
      .text(item.pgn.trim(), 54, pgnY + 30, {
        width: doc.page.width - 108,
        lineGap: 3,
      });

    // Interactive Drill CTA Box
    const ctaY = pgnY + 126;
    doc
      .roundedRect(42, ctaY, doc.page.width - 84, 72, 8)
      .fill("#166534");
    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor("#FFFFFF")
      .text("Practice This Line Live on Chess Gambit Academy", 58, ctaY + 14);
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#DCFCE7")
      .text(item.drillTip, 58, ctaY + 34, { width: doc.page.width - 116 });

    doc.end();
    stream.on("finish", () => {
      fs.writeFileSync(path.join(item.dir, `${item.slug}.pgn`), item.pgn, "utf8");
      resolve(filePath);
    });
  });
}

async function main() {
  const items = [
    {
      dir: PUBLIC_DL,
      slug: "free-stafford-cheat-sheet",
      title: "Stafford 8-Move Trap (Free Sample)",
      subtitle: "Visual step-by-step trap playbook after 1.e4 e5 2.Nf3 Nf6",
      badge: "FREE SAMPLE PLAYBOOK",
      orientation: "black",
      movesLine: "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Bc5 6.Bg5 Nxe4!",
      masteryBullets: [
        "Set up the Stafford Gambit from Move 1 against 1.e4.",
        "Open both Bishop and Queen diagonals with 4...dxc6.",
        "Spring the famous 6...Nxe4! Queen-sacrifice trap.",
        "Deliver an unstoppable 8-move Checkmate with 8...Bg4#.",
        "Includes 4 real board diagrams with tactical arrows!",
      ],
      visualSteps: [
        {
          setupMoves: ["e4", "e5", "Nf3", "Nf6", "Nxe5"],
          san: "Nc6",
          heading: "Offer the Stafford Gambit (3...Nc6)",
          explanation:
            "Instead of winning the e4 pawn back slowly, you invite White to take on c6. This gives Black rapid piece development and open lines straight at White's King.",
          sideline: "If 4.Nf3, simply play 4...Nxe4 and Black already equalizes easily with active pieces.",
          arrows: [{ from: "c6", to: "e5", color: "#22A84E" }],
          caption: "After 3...Nc6",
        },
        {
          setupMoves: ["Nxc6"],
          san: "dxc6",
          heading: "Open Both Diagonals (4...dxc6)",
          explanation:
            "Always recapture with the d-pawn! In one move, your c8-Bishop and d8-Queen both gain open highways toward the Kingside.",
          sideline: "Never play 4...bxc6 here — it keeps your Bishop locked behind the d-pawn.",
          arrows: [
            { from: "c8", to: "g4", color: "#22A84E" },
            { from: "d8", to: "h4", color: "#38BDF8" },
          ],
          caption: "After 4...dxc6",
        },
        {
          setupMoves: ["d3"],
          san: "Bc5",
          heading: "Target the Weak f2 Square (5...Bc5)",
          explanation:
            "Aim your dark-squared Bishop directly at f2 — the weakest square in White's camp. Now 6...Ng4 or 6...Nxe4 is already in the air.",
          sideline: "If White plays 6.Be2, immediately strike with 6...h5! followed by Ng4.",
          arrows: [{ from: "c5", to: "f2", color: "#E11D48" }],
          caption: "After 5...Bc5",
        },
        {
          setupMoves: ["Bg5"],
          san: "Nxe4",
          heading: "Spring the Trap! (6...Nxe4!)",
          explanation:
            "White thinks they pinned your Knight to the Queen. Surprise them with 6...Nxe4!, leaving your Queen on d8 completely undefended!",
          sideline: "If 7.dxe4 instead of taking the Queen, play 7...Qxg5 and Black is winning.",
          arrows: [
            { from: "e4", to: "f2", color: "#E11D48" },
            { from: "c5", to: "f2", color: "#E11D48" },
          ],
          caption: "After 6...Nxe4!",
        },
        {
          setupMoves: ["Bxd8", "Bxf2+", "Ke2"],
          san: "Bg4#",
          heading: "Checkmate in 8 Moves! (8...Bg4#)",
          explanation:
            "After 7.Bxd8?? Bxf2+ 8.Ke2, your light-squared Bishop slices into g4 for a brilliant Checkmate. White's King has zero escape squares!",
          sideline: "Want all 12 Stafford sidelines (Nc3, Be2, c3, h3)? Unlock the full ₹49 Stafford Playbook!",
          arrows: [
            { from: "g4", to: "e2", color: "#E11D48" },
            { from: "f2", to: "e2", color: "#E11D48" },
          ],
          caption: "Checkmate: 8...Bg4#",
        },
      ],
      conversionChecklist: [
        { title: "Attack f2 Before Castling", detail: "Keep your c5-Bishop aimed at f2 and jump Ng4 whenever White delays h3." },
        { title: "Use ...h5 to Anchor Ng4", detail: "If White plays Be2, push ...h5 so Ng4 cannot be kicked away by h3." },
        { title: "Bring the Queen to h4 or d4", detail: "Double up on f2 with Qh4/Qd4 and force mate or win the Rook on h1." },
      ],
      drillTip:
        "Try the FREE 2-Phase Stafford Drill on Chess Gambit — practice the setup and finish the game!",
      pgn: `[Event "Stafford 8-Move Trap"]\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "stafford-gambit-traps",
      title: "Stafford Gambit: 8-Move Traps",
      subtitle: "Complete trap manual with Nc3, Be2 & dxe4 sideline refutations",
      badge: "FULL ₹49 PLAYBOOK",
      orientation: "black",
      movesLine: "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Bc5",
      masteryBullets: [
        "Complete 8-move Stafford Checkmate (6.Bg5 Nxe4! 7.Bxd8 Bxf2+ 8.Ke2 Bg4#).",
        "How to crush 6.Be2 using the aggressive 6...h5! hook.",
        "How to punish 5.Nc3 Bc5 6.Bc4 with 6...Ng4! and 7...Qh4.",
        "Full Phase 2 win conversion against cautious defenders.",
      ],
      visualSteps: [
        {
          setupMoves: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "Nc6", "Nxc6"],
          san: "dxc6",
          heading: "The Stafford Structure (4...dxc6)",
          explanation:
            "By recapturing toward the center with 4...dxc6, Black sacrifices a single pawn in exchange for two open diagonals and a massive lead in piece activity.",
          sideline: "If White refuses with 4.Nf3, Black wins the e4 pawn back cleanly with 4...Nxe4.",
          arrows: [{ from: "c8", to: "g4", color: "#22A84E" }],
          caption: "After 4...dxc6",
        },
        {
          setupMoves: ["d3", "Bc5", "Bg5"],
          san: "Nxe4",
          heading: "Main Trap: 6...Nxe4! (Queen Sacrifice)",
          explanation:
            "The signature Stafford strike! White's Bishop on g5 leaves f2 undefended. Taking the e4 pawn baits White into grabbing your Queen on d8.",
          sideline: "If 7.dxe4 Qxg5! Black recovers the piece with a crushing Kingside attack.",
          arrows: [{ from: "e4", to: "f2", color: "#E11D48" }],
          caption: "After 6...Nxe4!",
        },
        {
          setupMoves: ["Bxd8", "Bxf2+", "Ke2"],
          san: "Bg4#",
          heading: "8-Move Checkmate (8...Bg4#)",
          explanation:
            "7.Bxd8?? Bxf2+ forces 8.Ke2, and 8...Bg4# delivers a pure Bishop+Bishop checkmate in the middle of the board.",
          sideline: "Even at 1400-1800 blitz ratings, players fall for 7.Bxd8 every single day.",
          arrows: [{ from: "g4", to: "e2", color: "#E11D48" }],
          caption: "Checkmate: 8...Bg4#",
        },
        {
          setupMoves: [],
          san: null,
          heading: "Sideline Weapon: 6.Be2 h5! -> Ng4",
          explanation:
            "When White avoids Bg5 and plays 6.Be2, immediately push 6...h5! If White castles (7.O-O), jump 7...Ng4! and bring your Queen to h4 for a devastating attack.",
          sideline: "After 7.O-O Ng4 8.Bxg4 hxg4, the open h-file + Qh4 threatens mate on h2!",
          arrows: [{ from: "d8", to: "h4", color: "#38BDF8" }],
          caption: "Key Attacking Idea",
        },
      ],
      conversionChecklist: [
        { title: "Keep Pieces Aimed at f2 & h2", detail: "Never trade off your dark-squared Bishop on c5 unless it wins material." },
        { title: "Castle Queenside (O-O-O)", detail: "When White survives the opening, play ...Qe7 and ...O-O-O to bring your Rook to d8." },
        { title: "Convert Extra Checks Into Mate", detail: "Look for ...Qh4+, ...Bxf2+, and ...Ng4 combinations to finish the King." },
      ],
      drillTip: "Open 'Stafford 8-Move Mate' in Practice Drills to master all 3 variations live.",
      pgn: `[Event "Stafford Gambit Complete"]\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6 5. d3 Bc5 6. Bg5 Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "lasker-trap-guide",
      title: "Albin Countergambit: Lasker Trap",
      subtitle: "Punish 1.d4 d5 2.c4 with the famous Knight underpromotion",
      badge: "FULL ₹49 PLAYBOOK",
      orientation: "black",
      movesLine: "1.d4 d5 2.c4 e5 3.dxe5 d4 4.e3 Bb4+ 5.Bd2 dxe3!",
      masteryBullets: [
        "Surprise Queen's Gambit players on Move 2 with 2...e5!",
        "Cramp White's entire Queenside with the 3...d4 wedge.",
        "Set the deadly 4...Bb4+ 5.Bd2 dxe3! sacrifice.",
        "Finish with the legendary 7...fxg1=N+! Knight underpromotion.",
      ],
      visualSteps: [
        {
          setupMoves: ["d4", "d5", "c4"],
          san: "e5",
          heading: "Counterattack Immediately (2...e5!)",
          explanation:
            "Against the Queen's Gambit (2.c4), don't defend passively. Strike back in the center with 2...e5! If 3.dxe5, push 3...d4 to lock White's b1-Knight out of c3.",
          sideline: "If 3.cxd5 Qxd5 4.e3 exd4, Black has an easy, open game.",
          arrows: [{ from: "e5", to: "d4", color: "#22A84E" }],
          caption: "After 2...e5!",
        },
        {
          setupMoves: ["dxe5", "d4", "e3"],
          san: "Bb4+",
          heading: "Pin & Disrupt Development (4...Bb4+)",
          explanation:
            "White tries to undermine your d4 pawn with 4.e3. Ignore it and deliver 4...Bb4+! Now White's King is forced to deal with the check.",
          sideline: "If White plays 4.Nf3 instead of 4.e3, play 4...Nc6 5.g3 Bg4 with strong pressure.",
          arrows: [{ from: "b4", to: "e1", color: "#E11D48" }],
          caption: "After 4...Bb4+",
        },
        {
          setupMoves: ["Bd2"],
          san: "dxe3",
          heading: "Leave the Bishop Hanging! (5...dxe3!)",
          explanation:
            "White blocks with 5.Bd2 expecting you to trade Bishops. Instead, capture 5...dxe3! leaving your b4-Bishop completely undefended as bait.",
          sideline: "If 6.fxe3 Qh4+! 7.g3 Qe4 wins material on the spot.",
          arrows: [{ from: "e3", to: "f2", color: "#E11D48" }],
          caption: "After 5...dxe3!",
        },
        {
          setupMoves: ["Bxb4", "exf2+", "Ke2"],
          san: "fxg1=N+",
          heading: "Knight Underpromotion! (7...fxg1=N+!)",
          explanation:
            "If 6.Bxb4?? exf2+ 7.Ke2, DO NOT promote to a Queen (8.Qxd8+ Kxd8 9.Kxg1)! Promote to a KNIGHT with 7...fxg1=N+! It's check, and after 8.Ke1 Qh4+ wins the b4-Bishop and destroys White!",
          sideline: "8.Rxg1 Bg4+ skewers White's King and Queen on d1!",
          arrows: [{ from: "g1", to: "e2", color: "#E11D48" }],
          caption: "After 7...fxg1=N+!",
        },
      ],
      conversionChecklist: [
        { title: "Follow Up With ...Bg4+ or ...Qh4+", detail: "Immediately skewer White's King and Queen or attack the exposed Bishop on b4." },
        { title: "Activate Your Queenside", detail: "Play ...Nc6 and ...O-O-O to bring your Rook onto the open d-file." },
        { title: "Trade Queens When Ahead", detail: "Once you are up a full Rook or Queen, simplify to a clean winning endgame." },
      ],
      drillTip: "Drill the Lasker Underpromotion Trap live in Practice Drills!",
      pgn: `[Event "Albin Lasker Trap"]\n1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3 6. Bxb4 exf2+ 7. Ke2 fxg1=N+ 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "london-system-blueprint",
      title: "London System Blueprint",
      subtitle: "Universal White opening setup + Englund Trap refutation",
      badge: "FULL ₹49 PLAYBOOK",
      orientation: "white",
      movesLine: "1.d4 d5 2.Bf4 Nf6 3.e3 e6 4.Nf3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.Bg3",
      masteryBullets: [
        "Build the unbreakable London pawn pyramid (c3-d4-e3) every game.",
        "Keep your dark-squared Bishop active outside the pawn chain (2.Bf4).",
        "Handle ...Bd6 correctly with 7.Bg3 to open the h-file for your Rook.",
        "Launch the Greek Gift Sacrifice (Bxh7+) against castled Kings.",
      ],
      visualSteps: [
        {
          setupMoves: ["d4", "d5"],
          san: "Bf4",
          heading: "Develop the Bishop First (2.Bf4)",
          explanation:
            "Always play 2.Bf4 BEFORE 3.e3! This guarantees your dark-squared Bishop sits actively outside your pawn chain instead of getting trapped on c1.",
          sideline: "If Black tries 1...e5 (Englund Gambit), take 2.dxe5 Nc6 3.Nf3 Qe7 4.Qd5! and stay a pawn up.",
          arrows: [{ from: "f4", to: "c7", color: "#22A84E" }],
          caption: "After 2.Bf4",
        },
        {
          setupMoves: ["Nf6", "e3", "e6", "Nf3", "c5"],
          san: "c3",
          heading: "Build the Pawn Pyramid (c3-d4-e3)",
          explanation:
            "After 3.e3 and 4.Nf3, reinforce d4 with 5.c3! Now your d4-pawn is rock-solid against ...c5 and ...Nc6 pressure.",
          sideline: "Never push c4 in the standard London — keep the triangle c3-d4-e3 intact.",
          arrows: [
            { from: "c3", to: "d4", color: "#22A84E" },
            { from: "e3", to: "d4", color: "#22A84E" },
          ],
          caption: "After 5.c3",
        },
        {
          setupMoves: ["Nc6", "Nbd2", "Bd6"],
          san: "Bg3",
          heading: "The Golden Retreat (7.Bg3!)",
          explanation:
            "When Black challenges your Bishop with ...Bd6, drop back to g3! If Black trades (Bxg3), recapture hxg3! Your h1-Rook now blasts down an open h-file.",
          sideline: "Never trade Bxd6 yourself — let Black take on g3 and open your Rook!",
          arrows: [{ from: "h1", to: "h7", color: "#E11D48" }],
          caption: "After 7.Bg3!",
        },
        {
          setupMoves: ["O-O", "Bd3", "Re8"],
          san: "Ne5",
          heading: "Outpost on e5 & Attack! (Ne5)",
          explanation:
            "Plant your Knight on the unassailable e5 outpost, backed by f4 if needed. From e5, White prepares f4, Qf3, and the devastating Bxh7+ Greek Gift!",
          sideline: "Watch for f4 + Qf3 + Qh3 to mate on h7.",
          arrows: [
            { from: "d3", to: "h7", color: "#E11D48" },
            { from: "e5", to: "g4", color: "#38BDF8" },
          ],
          caption: "London Attack Setup",
        },
      ],
      conversionChecklist: [
        { title: "Control e5 With Knights & Pawns", detail: "Keep a Knight on e5 and reinforce it with f4 to squeeze Black's Kingside." },
        { title: "Swing the Queen to h3 or f3", detail: "Once Black castles Kingside, line up Bd3 + Qh3/Qf3 toward h7." },
        { title: "Use the Open h-File", detail: "If Black captured on g3, double your Rooks or keep the Rook on h1 aiming at h7." },
      ],
      drillTip: "Practice the Englund Queen Trap & London ideas in Practice Drills!",
      pgn: `[Event "London System Blueprint"]\n1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. Bg3 O-O 8. Bd3 Re8 9. Ne5 *\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "endgame-rook-mastery",
      title: "Endgame Rook Mastery",
      subtitle: "Master the Lucena Bridge & Philidor Defense",
      badge: "FULL ₹49 PLAYBOOK",
      orientation: "white",
      startFen: "4K3/4P1R1/8/8/8/8/4r3/5k2 w - - 0 1",
      movesLine: "Lucena Bridge: 1.Rg4! Re1 2.Kd7 Rd1+ 3.Ke6 Re1+ 4.Kd6 Rd1+ 5.Rd4!",
      masteryBullets: [
        "Cut off the enemy King and build the 4th-rank Lucena Bridge.",
        "Walk your King out cleanly without falling into perpetual check.",
        "Block the final Rook check with Rd4! and promote your pawn.",
        "Hold any Rook-down pawn endgame using the Philidor 3rd-rank defense.",
      ],
      visualSteps: [
        {
          setupMoves: [],
          san: "Rg4",
          heading: "Build the Bridge on the 4th Rank (1.Rg4!)",
          explanation:
            "Your King is trapped on e8 blocking your own e7-pawn. Step 1 of the Lucena Bridge: lift your Rook to the 4th rank (Rg4) so it can shield your King later!",
          sideline: "If you move the King first (1.Kd7?), Black just gives endless checks from behind!",
          arrows: [{ from: "g4", to: "d4", color: "#22A84E" }],
          caption: "After 1.Rg4!",
        },
        {
          setupMoves: ["Re1", "Kd7", "Rd1+", "Ke6", "Re1+"],
          san: "Kd6",
          heading: "Zig-Zag Your King Out (Kd7-Ke6-Kd6)",
          explanation:
            "Step your King out toward your Rook (Kd7 -> Ke6 -> Kd6). Black's Rook keeps checking from the e-file and d-file, pulling your King closer to safety.",
          sideline: "Always stay on the d-file or e-file close to your pawn — never walk to the edge.",
          arrows: [{ from: "d6", to: "d4", color: "#38BDF8" }],
          caption: "After 4.Kd6",
        },
        {
          setupMoves: ["Rd1+"],
          san: "Rd4",
          heading: "Drop the Bridge! (5.Rd4!)",
          explanation:
            "When Black checks with Rd1+, interpose your Rook on d4! Now Black's checks are completely blocked, and e8=Q wins on the very next move!",
          sideline: "If Black trades 5...Rxd4+, 6.Kxd4 and your e7-pawn promotes immediately.",
          arrows: [{ from: "d4", to: "d1", color: "#E11D48" }],
          caption: "Bridge Complete: 5.Rd4!",
        },
      ],
      conversionChecklist: [
        { title: "Promote to a Queen Immediately", detail: "Once the bridge blocks the check, push e8=Q and activate your new Queen." },
        { title: "Drive the Enemy King to the Edge", detail: "Use Queen + Rook together (ladder mate) to finish in under 5 moves." },
        { title: "Avoid Stalemate", detail: "Leave the enemy King at least one legal square until the final checkmate move." },
      ],
      drillTip: "Drill the Lucena Bridge move-by-move in Practice Drills!",
      pgn: `[Event "Lucena Bridge"]\n[FEN "4K3/4P1R1/8/8/8/8/4r3/5k2 w - - 0 1"]\n1. Rg4 Re1 2. Kd7 Rd1+ 3. Ke6 Re1+ 4. Kd6 Rd1+ 5. Rd4 1-0\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "beginner-to-1200-blueprint",
      title: "3-Step Thinking & Calculation",
      subtitle: "Stop blundering + punish 1.d4 e5 with the Englund Queen Trap",
      badge: "FULL ₹49 PLAYBOOK",
      orientation: "black",
      movesLine: "1.d4 e5 2.dxe5 Nc6 3.Nf3 Qe7 4.Bf4 Qb4+ 5.Bd2 Qxb2 6.Bc3 Bb4!",
      masteryBullets: [
        "Use Checks -> Captures -> Threats before every single move.",
        "Eliminate 1-move piece blunders with the Blunder Check habit.",
        "Punish greedy 1.d4 players with the Englund Queen Trap (4...Qb4+!).",
        "Win a full Queen or Checkmate on c1 with 6...Bb4!.",
      ],
      visualSteps: [
        {
          setupMoves: ["d4", "e5", "dxe5", "Nc6", "Nf3"],
          san: "Qe7",
          heading: "Pressure the e5 Pawn (3...Qe7)",
          explanation:
            "After 1.d4 e5 2.dxe5 Nc6 3.Nf3, bring your Queen to e7 attacking e5 twice. This lures White into defending with 4.Bf4.",
          sideline: "Checklist Habit: Before moving, always scan Checks -> Captures -> Threats.",
          arrows: [{ from: "e7", to: "e5", color: "#22A84E" }],
          caption: "After 3...Qe7",
        },
        {
          setupMoves: ["Bf4"],
          san: "Qb4+",
          heading: "The Double Attack! (4...Qb4+!)",
          explanation:
            "4.Bf4 looks natural, but it leaves b2 undefended! 4...Qb4+! simultaneously checks White's King AND attacks both the f4-Bishop and b2-pawn!",
          sideline: "If White plays 5.Qd2, you still grab 5...Qxb2 and win the corner Rook!",
          arrows: [
            { from: "b4", to: "e1", color: "#E11D48" },
            { from: "b4", to: "b2", color: "#38BDF8" },
          ],
          caption: "After 4...Qb4+!",
        },
        {
          setupMoves: ["Bd2", "Qxb2", "Bc3"],
          san: "Bb4",
          heading: "Pin the Bishop! (6...Bb4!)",
          explanation:
            "White tries to trap your Queen with 6.Bc3. Spring 6...Bb4!! pinning the c3-Bishop to White's King! If 7.Qd2 Bxc3 8.Qxc3 Qc1# is Checkmate!",
          sideline: "If 7.Bxb4 Nxb4, Black threatens ...Nxc2+ winning the a1-Rook!",
          arrows: [{ from: "b4", to: "e1", color: "#E11D48" }],
          caption: "After 6...Bb4!",
        },
      ],
      conversionChecklist: [
        { title: "Checks -> Captures -> Threats", detail: "Spend 5 seconds scanning forcing moves on every turn before settling for a quiet move." },
        { title: "Check Hanging Pieces", detail: "Ask: 'What did my opponent's last move leave undefended?'" },
        { title: "Simplify When Up Material", detail: "When ahead by a Rook or Queen, trade pieces cleanly and push for checkmate." },
      ],
      drillTip: "Practice the Englund Queen Trap live in Practice Drills!",
      pgn: `[Event "Englund Queen Trap"]\n1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Bc3 Bb4 7. Qd2 Bxc3 8. Qxc3 Qc1# 0-1\n`,
    },
    {
      dir: PRIVATE_DL,
      slug: "middlegame-attacking-patterns",
      title: "Middlegame Attacking Patterns",
      subtitle: "Fried Liver Attack, Greek Gift & King-hunt combinations",
      badge: "FULL ₹49 PLAYBOOK",
      orientation: "white",
      movesLine: "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 6.Nxf7!",
      masteryBullets: [
        "Launch the legendary Fried Liver Attack with 6.Nxf7!.",
        "Drag Black's King into the center with 7.Qf3+!",
        "Pin and pile up on the d5-Knight with Nc3 and O-O.",
        "Master King-hunt patterns when the enemy King cannot castle.",
      ],
      visualSteps: [
        {
          setupMoves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6"],
          san: "Ng5",
          heading: "Double Attack on f7 (4.Ng5!)",
          explanation:
            "With both Bc4 and Ng5 aiming at f7, Black is forced to block the Bishop's diagonal with 4...d5.",
          sideline: "If Black plays 4...Bc5?! (Traxler), take 5.Bxf7+! Ke7 6.Bb3 and stay a clean pawn up.",
          arrows: [
            { from: "g5", to: "f7", color: "#E11D48" },
            { from: "c4", to: "f7", color: "#E11D48" },
          ],
          caption: "After 4.Ng5!",
        },
        {
          setupMoves: ["d5", "exd5", "Nxd5"],
          san: "Nxf7",
          heading: "Sacrifice on f7! (6.Nxf7!!)",
          explanation:
            "Black fell into the Fried Liver by recapturing 5...Nxd5?! (instead of 5...Na5). Sacrifice your Knight on f7 to fork Queen & Rook and drag the King out!",
          sideline: "Never hesitate here — 6.Nxf7! is completely sound and winning.",
          arrows: [{ from: "f7", to: "d8", color: "#E11D48" }],
          caption: "After 6.Nxf7!!",
        },
        {
          setupMoves: ["Kxf7"],
          san: "Qf3+",
          heading: "Pin the King & Knight (7.Qf3+!)",
          explanation:
            "After 6...Kxf7, deliver 7.Qf3+! You simultaneously check the exposed King and attack the Knight on d5 twice. Next play Nc3 and castle!",
          sideline: "Even if Black plays 7...Ke6, 8.Nc3 puts fatal pressure on d5.",
          arrows: [
            { from: "f3", to: "f7", color: "#E11D48" },
            { from: "f3", to: "d5", color: "#38BDF8" },
          ],
          caption: "After 7.Qf3+!",
        },
      ],
      conversionChecklist: [
        { title: "Pile Up on the Pinned d5-Knight", detail: "Play Nc3 and d4 to win back your sacrificed Knight with interest." },
        { title: "Castle & Bring Rooks to e1/d1", detail: "Black's King is stuck in the center — open the e-file with Rooks for a quick mate." },
        { title: "Never Let the King Escape", detail: "Keep giving forcing checks and attacking defenders until Checkmate." },
      ],
      drillTip: "Drill the Fried Liver Attack & Win Conversion live in Practice Drills!",
      pgn: `[Event "Fried Liver Attack"]\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 1-0\n`,
    },
  ];

  for (const item of items) {
    const outPath = await createVisualPlaybookPdf(item);
    const stat = fs.statSync(outPath);
    console.log(`Generated ${item.slug}.pdf (${Math.round(stat.size / 1024)} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
