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
    <div className="mx-auto max-w-5xl space-y-4 px-3 py-4 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between text-xs font-bold text-[#64748B]">
        <Link href="/practice" className="inline-flex items-center gap-1 hover:text-[#0F172A]">
          <ArrowLeft className="h-3.5 w-3.5" />
          All Drills
        </Link>
        <button
          type="button"
          onClick={resetDrill}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[#0F172A]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-3 lg:col-span-7">
          {/* Large Clear Commentary Banner Above Board */}
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 sm:p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#15803D]">
              {drill.category} · Move {stepIdx + 1} / {drill.moves.length}
            </p>
            <p className="mt-0.5 text-base font-bold text-[#0F172A] sm:text-lg">
              {solved
                ? language === "bn"
                  ? "অসাধারণ! ট্র্যাপ সম্পন্ন হয়েছে।"
                  : "Trap Completed! Play again anytime."
                : currentStep?.explanation[language]}
            </p>
          </div>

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

        <div className="chess-panel space-y-4 rounded-xl p-5 lg:col-span-5">
          <h1 className="font-display text-xl font-bold text-[#0F172A]">
            {drill.title[language]}
          </h1>

          {solved ? (
            <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" />
                {language === "bn" ? "অসাধারণ! ট্র্যাপ সফল হয়েছে।" : "Trap Completed!"}
              </p>
              <button
                type="button"
                onClick={resetDrill}
                className="btn-chess-primary h-11 w-full rounded-xl text-xs font-bold"
              >
                Practice Again (Unlimited)
              </button>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-[#475569]">
              {currentStep?.explanation[language]}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
