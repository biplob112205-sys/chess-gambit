import { Chess, type Move, type Square } from "chess.js";

export interface BuiltLine {
  fens: string[];
  history: Move[];
}

export function buildLineFromMoves(moves: string[], startFen?: string): BuiltLine {
  const chess = startFen ? new Chess(startFen) : new Chess();
  const fens: string[] = [chess.fen()];
  const history: Move[] = [];

  for (const san of moves) {
    try {
      const m = chess.move(san);
      if (m) {
        history.push(m);
        fens.push(chess.fen());
      }
    } catch {
      break;
    }
  }

  return { fens, history };
}

export function fenToPieceMap(fen: string): Record<string, string> {
  const boardPart = fen.split(" ")[0] || "";
  const ranks = boardPart.split("/");
  const map: Record<string, string> = {};
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

  for (let r = 0; r < 8; r++) {
    const rankStr = ranks[r] || "";
    let fileIdx = 0;
    for (const ch of rankStr) {
      if (/[1-8]/.test(ch)) {
        fileIdx += parseInt(ch, 10);
      } else {
        const sq = `${files[fileIdx]}${8 - r}`;
        const color = ch === ch.toUpperCase() ? "w" : "b";
        const piece = ch.toLowerCase();
        map[sq] = `${color}${piece}`;
        fileIdx += 1;
      }
    }
  }
  return map;
}

export function squareToPercent(
  square: string,
  orientation: "white" | "black"
): { x: number; y: number } {
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rank = parseInt(square[1] || "1", 10) - 1;
  const col = orientation === "white" ? file : 7 - file;
  const row = orientation === "white" ? 7 - rank : rank;
  return {
    x: col * 12.5 + 6.25,
    y: row * 12.5 + 6.25,
  };
}

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function evaluatePosition(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === "w" ? -99999 : 99999;
  }
  if (chess.isDraw() || chess.isStalemate()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r]?.[c];
      if (!piece) continue;
      let val = PIECE_VALUES[piece.type] || 0;
      // Slight center-control bonus
      if ((r === 3 || r === 4) && (c === 3 || c === 4)) {
        val += 18;
      } else if (r >= 2 && r <= 5 && c >= 2 && c <= 5) {
        val += 8;
      }
      score += piece.color === "w" ? val : -val;
    }
  }
  return score;
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluatePosition(chess);
  }
  const moves = chess.moves({ verbose: true });
  // Order captures & checks first for faster alpha-beta pruning
  moves.sort((a, b) => {
    const aScore = (a.captured ? 10 : 0) + (a.san.includes("+") ? 5 : 0);
    const bScore = (b.captured ? 10 : 0) + (b.san.includes("+") ? 5 : 0);
    return bScore - aScore;
  });

  if (maximizingWhite) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export interface CoachEvaluation {
  bestMove: Move | null;
  scoreCp: number;
}

export function findBestMove(fen: string, depth = 2): CoachEvaluation {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    return { bestMove: null, scoreCp: evaluatePosition(chess) };
  }

  const isWhite = chess.turn() === "w";
  let bestMove = moves[0];
  let bestVal = isWhite ? -Infinity : Infinity;

  for (const m of moves) {
    chess.move(m);
    const val = minimax(chess, depth - 1, -Infinity, Infinity, !isWhite);
    chess.undo();
    if (isWhite ? val > bestVal : val < bestVal) {
      bestVal = val;
      bestMove = m;
    }
  }

  return { bestMove, scoreCp: bestVal };
}

export function getLegalTargets(fen: string, from: Square): string[] {
  try {
    const chess = new Chess(fen);
    return chess
      .moves({ square: from, verbose: true })
      .map((m) => m.to);
  } catch {
    return [];
  }
}

export interface ContinuationAdvice {
  bestMove: Move | null;
  scoreCp: number;
  prompt: { en: string; bn: string };
  explanation: { en: string; bn: string };
}

const PIECE_NAMES: Record<string, { en: string; bn: string }> = {
  p: { en: "Pawn", bn: "সৈন্য" },
  n: { en: "Knight", bn: "ঘোড়া" },
  b: { en: "Bishop", bn: "গজ" },
  r: { en: "Rook", bn: "নৌকা" },
  q: { en: "Queen", bn: "রানী" },
  k: { en: "King", bn: "রাজা" },
};

export function getCoachContinuationAdvice(fen: string): ContinuationAdvice {
  const { bestMove, scoreCp } = findBestMove(fen, 2);
  if (!bestMove) {
    return {
      bestMove: null,
      scoreCp,
      prompt: {
        en: "Game finished!",
        bn: "খেলা সম্পন্ন হয়েছে!",
      },
      explanation: {
        en: "No legal moves remain.",
        bn: "আর কোনো বৈধ চাল বাকি নেই।",
      },
    };
  }

  const pieceName = PIECE_NAMES[bestMove.piece] || { en: "Piece", bn: "ঘুঁটি" };

  if (bestMove.san.includes("#")) {
    return {
      bestMove,
      scoreCp,
      prompt: {
        en: `Deliver Checkmate! Finish the king with ${bestMove.san}.`,
        bn: `চেকমেট করুন! ${bestMove.san} চাল দিয়ে ম্যাচ জিতুন।`,
      },
      explanation: {
        en: `${bestMove.from} → ${bestMove.to} (${bestMove.san}) is immediate checkmate — the enemy king has zero escape squares.`,
        bn: `${bestMove.from} → ${bestMove.to} (${bestMove.san}) সরাসরি চেকমেট! বিপক্ষের রাজার পালানোর কোনো ঘর নেই।`,
      },
    };
  }

  if (bestMove.san.includes("+")) {
    return {
      bestMove,
      scoreCp,
      prompt: {
        en: `Keep attacking! Give check with your ${pieceName.en} (${bestMove.san}).`,
        bn: `আক্রমণ চালিয়ে যান! ${pieceName.bn} দিয়ে চেক দিন (${bestMove.san})।`,
      },
      explanation: {
        en: `Checking with ${bestMove.san} forces the enemy king to react and keeps your initiative alive.`,
        bn: `${bestMove.san} দিয়ে চেক দিলে বিপক্ষের রাজা চাপে থাকবে এবং আপনি আক্রমণের নিয়ন্ত্রণ ধরে রাখতে পারবেন।`,
      },
    };
  }

  if (bestMove.captured) {
    const capName = PIECE_NAMES[bestMove.captured] || { en: "piece", bn: "ঘুঁটি" };
    return {
      bestMove,
      scoreCp,
      prompt: {
        en: `Win material! Capture their ${capName.en} with ${bestMove.san}.`,
        bn: `সুবিধা বাড়ান! ${bestMove.san} দিয়ে বিপক্ষের ${capName.bn} খেয়ে নিন।`,
      },
      explanation: {
        en: `Capturing the ${capName.en} on ${bestMove.to} simplifies the position and increases your winning advantage.`,
        bn: `${bestMove.to} ঘরে বিপক্ষের ${capName.bn} খেলে নিলে আপনার পয়েন্ট ও জয়ের সম্ভাবনা আরও বেড়ে যাবে।`,
      },
    };
  }

  if (bestMove.promotion) {
    return {
      bestMove,
      scoreCp,
      prompt: {
        en: `Promote your pawn (${bestMove.san}) to finish the game!`,
        bn: `সৈন্যকে প্রোমোট করুন (${bestMove.san}) — গেম শেষ করার সময়!`,
      },
      explanation: {
        en: `Pushing to ${bestMove.to} creates a new Queen and seals the endgame.`,
        bn: `${bestMove.to} ঘরে পৌঁছালে নতুন রানী তৈরি হবে এবং ম্যাচ জেতা সহজ হয়ে যাবে।`,
      },
    };
  }

  if (bestMove.flags.includes("k") || bestMove.flags.includes("q")) {
    return {
      bestMove,
      scoreCp,
      prompt: {
        en: "Castle now to protect your King and activate your Rook.",
        bn: "এখন ক্যাসলিং করুন — রাজা নিরাপদ হবে এবং নৌকা অ্যাক্টিভ হবে।",
      },
      explanation: {
        en: "Castling connects your rooks and keeps your king safe while you prepare the final attack.",
        bn: "ক্যাসলিং করলে রাজা সুরক্ষিত থাকে এবং নৌকা আক্রমণে যোগ দিতে পারে।",
      },
    };
  }

  return {
    bestMove,
    scoreCp,
    prompt: {
      en: `Improve your ${pieceName.en}: play ${bestMove.from} → ${bestMove.to} to press the advantage.`,
      bn: `${pieceName.bn} ভালো ঘরে নিন: ${bestMove.from} → ${bestMove.to} খেলে চাপ বাড়ান।`,
    },
    explanation: {
      en: `Moving ${pieceName.en} to ${bestMove.to} controls key squares and prepares your next tactical strike.`,
      bn: `${bestMove.to} ঘরে ${pieceName.bn} নিলে বোর্ডের গুরুত্বপূর্ণ ঘর নিয়ন্ত্রণে আসবে এবং পরের আক্রমণ সহজ হবে।`,
    },
  };
}

export function evaluateContinuationMove(
  fenBefore: string,
  fenAfter: string,
  playerSide: "white" | "black"
): { isBlunder: boolean; deltaCp: number } {
  const before = findBestMove(fenBefore, 2).scoreCp;
  const after = findBestMove(fenAfter, 2).scoreCp;
  const sign = playerSide === "white" ? 1 : -1;
  const deltaCp = (after - before) * sign;
  return {
    isBlunder: deltaCp <= -180,
    deltaCp,
  };
}
