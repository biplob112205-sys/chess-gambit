"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { buildLineFromMoves } from "@/lib/chess-helpers";
import { useAcademyStore } from "@/lib/store";
import type { BoardArrowSpec } from "@/types/academy";

interface GambitShowcase {
  id: string;
  label: string;
  orientation: "white" | "black";
  line: ReturnType<typeof buildLineFromMoves>;
  startPly: number;
  notes: Record<
    number,
    {
      moveTitle: string;
      caption: { en: string; bn: string };
      arrows: BoardArrowSpec[];
    }
  >;
}

const SHOWCASES: GambitShowcase[] = [
  {
    id: "englund",
    label: "Englund Gambit",
    orientation: "black",
    startPly: 8,
    line: buildLineFromMoves([
      "d4",
      "e5",
      "dxe5",
      "Nc6",
      "Nf3",
      "Qe7",
      "Bf4",
      "Qb4+",
      "Bd2",
      "Qxb2",
      "Bc3",
      "Bb4",
      "Qd2",
      "Bxc3",
      "Qxc3",
      "Qc1#",
    ]),
    notes: {
      8: {
        moveTitle: "4...Qb4+!",
        caption: {
          en: "Forking King, b2 pawn & Bishop",
          bn: "রাজা, পন ও বিশপে একসাথে আক্রমণ",
        },
        arrows: [
          { from: "b4", to: "e1", intent: "best" },
          { from: "b4", to: "b2", intent: "control" },
        ],
      },
      12: {
        moveTitle: "6...Bb4!",
        caption: {
          en: "Pinning the Bishop to the King",
          bn: "বিশপটিকে রাজার সাথে পিন করা হয়েছে",
        },
        arrows: [{ from: "b4", to: "e1", intent: "best" }],
      },
      16: {
        moveTitle: "8...Qc1#",
        caption: {
          en: "Checkmate in 8 moves",
          bn: "মাত্র ৮ চালে চেকমেট",
        },
        arrows: [{ from: "c1", to: "e1", intent: "best" }],
      },
    },
  },
  {
    id: "stafford",
    label: "Stafford Gambit",
    orientation: "black",
    startPly: 10,
    line: buildLineFromMoves([
      "e4",
      "e5",
      "Nf3",
      "Nf6",
      "Nxe5",
      "Nc6",
      "Nxc6",
      "dxc6",
      "d3",
      "Bc5",
      "Bg5",
      "Nxe4",
      "Bxd8",
      "Bxf2+",
      "Ke2",
      "Bg4#",
    ]),
    notes: {
      12: {
        moveTitle: "6...Nxe4!",
        caption: {
          en: "Queen sacrifice bait!",
          bn: "কুইন স্যাক্রিফাইস ফাঁদ!",
        },
        arrows: [
          { from: "f6", to: "e4", intent: "best" },
          { from: "c5", to: "f2", intent: "threat" },
        ],
      },
      14: {
        moveTitle: "7...Bxf2+",
        caption: {
          en: "Forcing the King to e2",
          bn: "রাজাকে e2-তে আসতে বাধ্য করা",
        },
        arrows: [{ from: "c5", to: "f2", intent: "best" }],
      },
      16: {
        moveTitle: "8...Bg4#",
        caption: {
          en: "Stafford Checkmate!",
          bn: "স্ট্যাফোর্ড চেকমেট!",
        },
        arrows: [{ from: "c8", to: "g4", intent: "best" }],
      },
    },
  },
];

export function HeroLiveGameplay() {
  const { language } = useAcademyStore();
  const [gambitIdx, setGambitIdx] = useState(0);
  const [ply, setPly] = useState(SHOWCASES[0].startPly);
  const [isPlaying, setIsPlaying] = useState(true);

  const activeGambit = SHOWCASES[gambitIdx];
  const maxPly = activeGambit.line.fens.length - 1;

  useEffect(() => {
    if (!isPlaying) return;
    const delay = ply >= maxPly ? 2200 : 1050;
    const timer = setTimeout(() => {
      if (ply >= maxPly) {
        const nextIdx = (gambitIdx + 1) % SHOWCASES.length;
        setGambitIdx(nextIdx);
        setPly(SHOWCASES[nextIdx].startPly);
      } else {
        setPly((p) => p + 1);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [gambitIdx, isPlaying, maxPly, ply]);

  const currentFen = activeGambit.line.fens[ply] ?? activeGambit.line.fens[0];
  const lastMove = ply > 0 ? activeGambit.line.history[ply - 1] : undefined;
  const note = activeGambit.notes[ply];

  return (
    <div className="chess-panel overflow-hidden rounded-2xl p-3 sm:p-4">
      <EditorialBoard
        id={`hero-live-${activeGambit.id}`}
        fen={currentFen}
        orientation={activeGambit.orientation}
        arrows={note?.arrows ?? []}
        lastMove={
          lastMove ? { from: lastMove.from, to: lastMove.to } : undefined
        }
      />

      <div className="mt-3 flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <span className="block truncate text-xs font-bold text-[#181715]">
            {activeGambit.label}
            {note?.moveTitle ? ` · ${note.moveTitle}` : ""}
          </span>
          <span className="block truncate text-[11px] text-[#706B61]">
            {note
              ? note.caption[language]
              : language === "bn"
                ? "লাইভ ট্র্যাপ রিপ্লে"
                : "Live trap replay"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const nextIdx = (gambitIdx + 1) % SHOWCASES.length;
              setGambitIdx(nextIdx);
              setPly(SHOWCASES[nextIdx].startPly);
              setIsPlaying(true);
            }}
            className="rounded-lg border border-[#E5E2DA] bg-[#F7F6F2] px-2.5 py-1 text-[11px] font-semibold text-[#181715] hover:border-[#181715]"
          >
            {language === "bn" ? "পরবর্তী" : "Next"}
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? "Pause replay" : "Play replay"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E5E2DA] bg-[#F7F6F2] text-[#181715] hover:border-[#181715]"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
        </div>
      </div>
    </div>
  );
}
