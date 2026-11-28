"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Chess } from "chess.js";
import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { getDrillBySlug } from "@/data/catalog";
import { playChessSound } from "@/lib/sound-engine";
import { useAcademyStore } from "@/lib/store";

export default function DrillPlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const drill = getDrillBySlug(slug);
  if (!drill) notFound();

  const { language, recordDrillAttempt, boardSettings, showToast } =
    useAcademyStore();

  const [fen, setFen] = useState(drill.startFen);
  const [stepIdx, setStepIdx] = useState(0);
  const [solved, setSolved] = useState(false);
  const [mistakeMade, setMistakeMade] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string }>();

  const currentStep = drill.moves[stepIdx];

  const handleMove = (from: string, to: string) => {
    if (solved || !currentStep) return false;
    if (from === currentStep.playerFrom && to === currentStep.playerTo) {
      const chess = new Chess(fen);
      const promo = from === "f2" && to === "g1" ? "n" : "q";
      const m = chess.move({ from, to, promotion: promo });
      if (!m) return false;
      setLastMove({ from, to });
      playChessSound(
        m.san.includes("#") || m.san.includes("+")
          ? "check"
          : m.captured
            ? "capture"
            : "move",
        boardSettings.soundTheme,
        boardSettings.soundEnabled
      );

      if (currentStep.opponentReplySan) {
        setFen(chess.fen());
        setTimeout(() => {
          const reply = chess.move(currentStep.opponentReplySan!);
          if (reply) {
            setFen(chess.fen());
            setLastMove({ from: reply.from, to: reply.to });
            playChessSound(
              "opponent",
              boardSettings.soundTheme,
              boardSettings.soundEnabled
            );
          }
          setStepIdx((i) => i + 1);
        }, 420);
      } else {
        setFen(chess.fen());
        setSolved(true);
        recordDrillAttempt(drill.slug, !mistakeMade);
        showToast({
          type: "success",
          title: language === "bn" ? "ড্রিল সম্পন্ন!" : "Drill Solved!",
        });
      }
      return true;
    }

    setMistakeMade(true);
    playChessSound("illegal", boardSettings.soundTheme, boardSettings.soundEnabled);
    showToast({
      type: "error",
      title: language === "bn" ? "ভুল চাল!" : "Wrong Move",
      message: currentStep.explanation[language],
    });
    return false;
  };

  const resetDrill = () => {
    setFen(drill.startFen);
    setStepIdx(0);
    setSolved(false);
    setMistakeMade(false);
    setLastMove(undefined);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex items-center justify-between text-xs font-bold text-[#706B61]">
        <Link href="/practice" className="inline-flex items-center gap-1 hover:text-[#181715]">
          <ArrowLeft className="h-3.5 w-3.5" />
          All Drills
        </Link>
        <button
          type="button"
          onClick={resetDrill}
          className="inline-flex items-center gap-1 text-[#181715]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
        <div className="chess-panel rounded-2xl p-3 sm:p-4 md:col-span-6">
          <EditorialBoard
            id={`drill-${drill.slug}`}
            fen={fen}
            orientation={drill.orientation}
            lastMove={lastMove}
            arrows={solved ? [] : currentStep?.arrows}
            interactive={!solved}
            onMove={handleMove}
          />
        </div>

        <div className="chess-panel space-y-4 rounded-2xl p-5 md:col-span-6">
          <h1 className="font-display text-xl font-bold text-[#181715]">
            {drill.title[language]}
          </h1>

          {solved ? (
            <div className="space-y-3 rounded-xl border border-[#0F766E]/30 bg-[#ECFDF5] p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-[#0F766E]">
                <CheckCircle2 className="h-4 w-4" />
                {language === "bn" ? "অসাধারণ! ট্র্যাপ সফল হয়েছে।" : "Trap Completed!"}
              </p>
              <button
                type="button"
                onClick={resetDrill}
                className="btn-chess-primary h-10 w-full rounded-xl text-xs font-bold text-white"
              >
                Play Again
              </button>
            </div>
          ) : (
            <p className="text-sm text-[#4A4741]">
              {currentStep?.explanation[language]}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
