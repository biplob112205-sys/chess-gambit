"use client";

import React, { useMemo, useState } from "react";
import type { Square } from "chess.js";
import {
  fenToPieceMap,
  getLegalTargets,
  squareToPercent,
} from "@/lib/chess-helpers";
import { useAcademyStore } from "@/lib/store";
import type { BoardArrowSpec } from "@/types/academy";

interface EditorialBoardProps {
  id?: string;
  fen: string;
  orientation?: "white" | "black";
  arrows?: BoardArrowSpec[];
  lastMove?: { from: string; to: string };
  interactive?: boolean;
  hideNotation?: boolean;
  onMove?: (from: string, to: string) => boolean | void;
}

const ARROW_COLORS = {
  best: "#16A34A",
  threat: "#EF4444",
  control: "#F59E0B",
};

export function EditorialBoard({
  id = "board",
  fen,
  orientation = "white",
  arrows = [],
  lastMove,
  interactive = false,
  hideNotation = false,
  onMove,
}: EditorialBoardProps) {
  const { boardSettings } = useAcademyStore();
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);

  const pieceMap = useMemo(() => fenToPieceMap(fen), [fen]);

  const legalTargets = useMemo(() => {
    if (!interactive || !selectedSquare) return new Set<string>();
    return new Set(getLegalTargets(fen, selectedSquare as Square));
  }, [fen, interactive, selectedSquare]);

  const files =
    orientation === "white"
      ? ["a", "b", "c", "d", "e", "f", "g", "h"]
      : ["h", "g", "f", "e", "d", "c", "b", "a"];
  const ranks =
    orientation === "white"
      ? ["8", "7", "6", "5", "4", "3", "2", "1"]
      : ["1", "2", "3", "4", "5", "6", "7", "8"];

  const handleSquareClick = (sq: string) => {
    if (!interactive || !onMove) return;
    if (selectedSquare && legalTargets.has(sq)) {
      const from = selectedSquare;
      setSelectedSquare(null);
      onMove(from, sq);
      return;
    }
    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }
    if (pieceMap[sq]) {
      const targets = getLegalTargets(fen, sq as Square);
      if (targets.length > 0) {
        setSelectedSquare(sq);
        return;
      }
    }
    setSelectedSquare(null);
  };

  const showCoords = !hideNotation && boardSettings.showCoordinates;

  return (
    <div
      className="chess-board-touch-guard relative isolate z-0 aspect-square w-full overflow-hidden rounded-xl border border-[#D6D0C4] bg-cover bg-center shadow-xs"
      style={{
        backgroundImage: `url(/chess-assets/boards/${boardSettings.boardTheme}.png)`,
      }}
    >
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {ranks.map((rank, rIdx) =>
          files.map((file, fIdx) => {
            const sq = `${file}${rank}`;
            const piece = pieceMap[sq];
            const isSelected = selectedSquare === sq;
            const isLast =
              lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isLegal = legalTargets.has(sq);

            return (
              <button
                key={sq}
                type="button"
                disabled={!interactive}
                onClick={() => handleSquareClick(sq)}
                aria-label={sq}
                className={`relative flex items-center justify-center p-0.5 focus:outline-none ${
                  interactive ? "cursor-pointer" : "cursor-default"
                }`}
              >
                {isLast && (
                  <span className="pointer-events-none absolute inset-0 bg-[#FACC15]/35" />
                )}
                {isSelected && (
                  <span className="pointer-events-none absolute inset-0 bg-[#0F766E]/40" />
                )}

                {piece && (
                  <img
                    src={`/chess-assets/pieces/${boardSettings.pieceSet}/${piece}.png`}
                    alt={piece}
                    draggable={false}
                    className="relative z-10 h-[86%] w-[86%] object-contain select-none"
                  />
                )}

                {isLegal && !piece && (
                  <span className="pointer-events-none relative z-20 h-3 w-3 rounded-full bg-[#181715]/30" />
                )}
                {isLegal && piece && (
                  <span className="pointer-events-none absolute inset-1 z-20 rounded-full border-[3px] border-[#181715]/35" />
                )}

                {showCoords && fIdx === 0 && (
                  <span className="pointer-events-none absolute left-0.5 top-0.5 z-20 font-mono-code text-[9px] font-bold leading-none text-[#181715]/70">
                    {rank}
                  </span>
                )}
                {showCoords && rIdx === 7 && (
                  <span className="pointer-events-none absolute bottom-0.5 right-0.5 z-20 font-mono-code text-[9px] font-bold leading-none text-[#181715]/70">
                    {file}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {arrows.length > 0 && (
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full"
        >
          <defs>
            {(["best", "threat", "control"] as const).map((intent) => (
              <marker
                key={intent}
                id={`${id}-arrow-${intent}`}
                markerWidth="4"
                markerHeight="4"
                refX="2.4"
                refY="2"
                orient="auto"
              >
                <path d="M0,0.5 L3.2,2 L0,3.5 Z" fill={ARROW_COLORS[intent]} />
              </marker>
            ))}
          </defs>
          {arrows.map((arrow, idx) => {
            const from = squareToPercent(arrow.from, orientation);
            const to = squareToPercent(arrow.to, orientation);
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.hypot(dx, dy) || 1;
            const x1 = from.x + (dx / len) * 2.2;
            const y1 = from.y + (dy / len) * 2.2;
            const x2 = to.x - (dx / len) * 2.8;
            const y2 = to.y - (dy / len) * 2.8;
            return (
              <line
                key={`${arrow.from}-${arrow.to}-${idx}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={ARROW_COLORS[arrow.intent]}
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeOpacity="0.88"
                markerEnd={`url(#${id}-arrow-${arrow.intent})`}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}
