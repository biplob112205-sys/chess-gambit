"use client";

import React, { useMemo, useRef, useState } from "react";
import type { Square } from "chess.js";
import {
  fenToPieceMap,
  getLegalTargets,
  squareToPercent,
} from "@/lib/chess-helpers";
import { unlockChessSounds } from "@/lib/sound-engine";
import { useAcademyStore } from "@/lib/store";
import { unlockCoachAudio } from "@/lib/voice-coach";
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

interface DragState {
  from: string;
  piece: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  squareSize: number;
  isDragging: boolean;
}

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
  const [drag, setDrag] = useState<DragState | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  const pieceMap = useMemo(() => fenToPieceMap(fen), [fen]);

  const activeSource = drag?.from || selectedSquare;
  const legalTargets = useMemo(() => {
    if (!interactive || !activeSource) return new Set<string>();
    return new Set(getLegalTargets(fen, activeSource as Square));
  }, [fen, interactive, activeSource]);

  const files =
    orientation === "white"
      ? ["a", "b", "c", "d", "e", "f", "g", "h"]
      : ["h", "g", "f", "e", "d", "c", "b", "a"];
  const ranks =
    orientation === "white"
      ? ["8", "7", "6", "5", "4", "3", "2", "1"]
      : ["1", "2", "3", "4", "5", "6", "7", "8"];

  const getSquareIndex = (sq: string) => {
    const f = files.indexOf(sq[0]);
    const r = ranks.indexOf(sq[1]);
    return { f, r };
  };

  const getSquareFromPoint = (clientX: number, clientY: number): string | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }
    const fIdx = Math.min(
      7,
      Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8))
    );
    const rIdx = Math.min(
      7,
      Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8))
    );
    return `${files[fIdx]}${ranks[rIdx]}`;
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    sq: string
  ) => {
    if (!interactive || !onMove) return;
    unlockChessSounds(boardSettings.soundTheme);
    unlockCoachAudio();

    // If user already selected a piece and tapped a legal target square, execute tap-to-move
    if (selectedSquare && legalTargets.has(sq)) {
      const from = selectedSquare;
      setSelectedSquare(null);
      setDrag(null);
      onMove(from, sq);
      return;
    }

    const piece = pieceMap[sq];
    if (!piece) {
      setSelectedSquare(null);
      return;
    }

    const targets = getLegalTargets(fen, sq as Square);
    if (targets.length === 0) {
      setSelectedSquare(null);
      return;
    }

    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = boardRef.current?.getBoundingClientRect();
    setDrag({
      from: sq,
      piece,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      squareSize: rect ? rect.width / 8 : 56,
      isDragging: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    setDrag((prev) =>
      prev
        ? {
            ...prev,
            x: e.clientX,
            y: e.clientY,
            isDragging: prev.isDragging || dist > 6,
          }
        : null
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || !onMove) {
      setDrag(null);
      return;
    }

    const currentDrag = drag;
    setDrag(null);

    if (currentDrag.isDragging) {
      const targetSq = getSquareFromPoint(e.clientX, e.clientY);
      setSelectedSquare(null);
      if (targetSq && targetSq !== currentDrag.from) {
        onMove(currentDrag.from, targetSq);
      }
      return;
    }

    // Short tap without drag -> toggle selection
    setSelectedSquare((prev) =>
      prev === currentDrag.from ? null : currentDrag.from
    );
  };

  const showCoords = !hideNotation && boardSettings.showCoordinates;

  return (
    <div
      ref={boardRef}
      onPointerMove={interactive ? handlePointerMove : undefined}
      onPointerUp={interactive ? handlePointerUp : undefined}
      onPointerCancel={interactive ? () => setDrag(null) : undefined}
      className={`${
        interactive ? "chess-board-touch-guard" : "touch-pan-y select-none"
      } relative isolate z-0 mx-auto aspect-square w-full max-w-[560px] shrink-0 overflow-hidden rounded-xl border border-[#32363F] bg-cover bg-center shadow-sm`}
      style={{
        backgroundImage: `url(/chess-assets/boards/${boardSettings.boardTheme}.png)`,
      }}
    >
      <div
        className={`grid h-full w-full ${
          interactive ? "" : "pointer-events-none"
        }`}
        style={{
          gridTemplateColumns: "repeat(8, minmax(0, 1fr))",
          gridTemplateRows: "repeat(8, minmax(0, 1fr))",
        }}
      >
        {ranks.map((rank, rIdx) =>
          files.map((file, fIdx) => {
            const sq = `${file}${rank}`;
            const piece = pieceMap[sq];
            const isSelected = selectedSquare === sq;
            const isBeingDragged = drag?.isDragging && drag.from === sq;
            const isLast =
              lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isLegal = legalTargets.has(sq);

            return (
              <button
                key={sq}
                type="button"
                disabled={!interactive}
                onPointerDown={(e) => handlePointerDown(e, sq)}
                aria-label={sq}
                className={`relative flex h-full w-full min-h-0 min-w-0 items-center justify-center overflow-hidden p-0.5 focus:outline-none ${
                  interactive ? "cursor-grab active:cursor-grabbing" : "cursor-default"
                }`}
              >
                {isLast && (
                  <span className="pointer-events-none absolute inset-0 bg-[#FACC15]/35 transition-opacity duration-200" />
                )}
                {isSelected && (
                  <span className="pointer-events-none absolute inset-0 bg-[#22A84E]/40" />
                )}

                {piece && (() => {
                  const isGliding =
                    lastMove && lastMove.to === sq && lastMove.from !== sq;
                  let glideStyle: React.CSSProperties | undefined;
                  if (isGliding && lastMove) {
                    const fromIdx = getSquareIndex(lastMove.from);
                    const toIdx = getSquareIndex(lastMove.to);
                    if (fromIdx.f >= 0 && toIdx.f >= 0) {
                      glideStyle = {
                        "--glide-x": `${(fromIdx.f - toIdx.f) * 116}%`,
                        "--glide-y": `${(fromIdx.r - toIdx.r) * 116}%`,
                      } as React.CSSProperties;
                    }
                  }
                  return (
                    <img
                      key={isGliding ? `${piece}-${lastMove?.from}-${sq}` : piece}
                      src={`/chess-assets/pieces/${boardSettings.pieceSet}/${piece}.png`}
                      alt={piece}
                      draggable={false}
                      style={glideStyle}
                      className={`relative z-10 h-[86%] w-[86%] object-contain select-none transition-transform duration-150 ease-out ${
                        piece.startsWith("b")
                          ? "drop-shadow-[0_0_1.5px_rgba(255,255,255,0.7)] drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]"
                          : "drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]"
                      } ${
                        isGliding ? "chess-piece-glide" : ""
                      } ${
                        isBeingDragged
                          ? "opacity-25 scale-90"
                          : interactive
                            ? "hover:scale-105"
                            : ""
                      }`}
                    />
                  );
                })()}

                {isLegal && !piece && (
                  <span className="pointer-events-none relative z-20 h-3 w-3 rounded-full bg-[#181715]/35" />
                )}
                {isLegal && piece && (
                  <span className="pointer-events-none absolute inset-1 z-20 rounded-full border-[3px] border-[#181715]/40" />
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

      {/* Floating Dragged Piece */}
      {drag?.isDragging && (
        <img
          src={`/chess-assets/pieces/${boardSettings.pieceSet}/${drag.piece}.png`}
          alt={drag.piece}
          draggable={false}
          style={{
            position: "fixed",
            left: drag.x - drag.squareSize * 0.55,
            top: drag.y - drag.squareSize * 0.55,
            width: drag.squareSize * 1.1,
            height: drag.squareSize * 1.1,
            pointerEvents: "none",
            zIndex: 60,
          }}
          className="drop-shadow-xl"
        />
      )}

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
