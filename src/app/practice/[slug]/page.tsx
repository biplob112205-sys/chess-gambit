"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Chess } from "chess.js";
import { ArrowLeft, CheckCircle2, Clock, LockOpen, RotateCcw } from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { getDrillBySlug, PDF_PLAYBOOKS } from "@/data/catalog";
import { playChessSound } from "@/lib/sound-engine";
import { useAcademyStore, useAuth } from "@/lib/store";

const TRIAL_DURATION_SEC = 120; // 2-minute free trial on paid drills

export default function DrillPlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const drill = getDrillBySlug(slug);
  if (!drill) notFound();

  const { user } = useAuth();
  const { language, recordDrillAttempt, boardSettings, showToast, isUnlocked } =
    useAcademyStore();

  const linkedPaidPdf = PDF_PLAYBOOKS.find((p) => p.linkedDrillSlug === slug);
  const isFreeDemo = slug === "stafford-8-move-mate" || !linkedPaidPdf;
  const hasFullAccess = isFreeDemo || (linkedPaidPdf ? isUnlocked(linkedPaidPdf.id) : true);

  const [trialSecondsLeft, setTrialSecondsLeft] = useState(TRIAL_DURATION_SEC);
  const trialExpired = !hasFullAccess && trialSecondsLeft <= 0;

  const [fen, setFen] = useState(drill.startFen);
  const [stepIdx, setStepIdx] = useState(0);
  const [solved, setSolved] = useState(false);
  const [mistakeMade, setMistakeMade] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string }>();
  const [authOpen, setAuthOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    if (hasFullAccess || trialSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setTrialSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasFullAccess, trialSecondsLeft]);

  const currentStep = drill.moves[stepIdx];

  const handleMove = (from: string, to: string) => {
    if (solved || trialExpired || !currentStep) return false;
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
    if (trialExpired) return;
    setFen(drill.startFen);
    setStepIdx(0);
    setSolved(false);
    setMistakeMade(false);
    setLastMove(undefined);
  };

  const mins = String(Math.floor(trialSecondsLeft / 60)).padStart(2, "0");
  const secs = String(trialSecondsLeft % 60).padStart(2, "0");

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-3 py-4 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between text-xs font-bold text-[#64748B]">
        <Link href="/practice" className="inline-flex items-center gap-1 hover:text-[#0F172A]">
          <ArrowLeft className="h-3.5 w-3.5" />
          All Drills
        </Link>

        <div className="flex items-center gap-2">
          {!hasFullAccess && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono-code text-xs font-bold ${
                trialExpired
                  ? "bg-[#FEE2E2] text-[#DC2626]"
                  : "bg-[#FEF3C7] text-[#B45309]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {trialExpired ? "Trial Ended" : `Trial ${mins}:${secs}`}
            </span>
          )}
          <button
            type="button"
            disabled={trialExpired}
            onClick={resetDrill}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[#0F172A] disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-3 lg:col-span-7">
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 sm:p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#15803D]">
              {drill.category} · Move {stepIdx + 1} / {drill.moves.length}
            </p>
            <p className="mt-0.5 text-base font-bold text-[#0F172A] sm:text-lg">
              {trialExpired
                ? language === "bn"
                  ? "২ মিনিটের ফ্রি ট্রায়াল শেষ! আনলিমিটেড প্র্যাকটিস করতে কিনুন।"
                  : "2-minute free trial ended! Unlock Premium to keep practicing."
                : solved
                  ? language === "bn"
                    ? "অসাধারণ! ট্র্যাপ সম্পন্ন হয়েছে।"
                    : "Trap Completed! Play again anytime."
                  : currentStep?.explanation[language]}
            </p>
          </div>

          <div className="relative">
            <div className={trialExpired ? "pointer-events-none opacity-40 blur-[1px]" : ""}>
              <EditorialBoard
                id={`drill-${drill.slug}`}
                fen={fen}
                orientation={drill.orientation}
                lastMove={lastMove}
                arrows={solved ? [] : currentStep?.arrows}
                interactive={!solved && !trialExpired}
                onMove={handleMove}
              />
            </div>

            {trialExpired && linkedPaidPdf && (
              <div className="absolute inset-0 flex items-center justify-center p-4">
                <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 text-center shadow-xl">
                  <LockOpen className="mx-auto h-7 w-7 text-[#15803D]" />
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    {language === "bn"
                      ? "ফ্রি ট্রায়াল সময় শেষ"
                      : "Free Trial Ended"}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {language === "bn"
                      ? `আনলিমিটেড ড্রিল ও PDF গাইড পেতে ₹${linkedPaidPdf.priceInr} দিয়ে আনলক করুন।`
                      : `Unlock ${linkedPaidPdf.title.en} + unlimited board drills for ₹${linkedPaidPdf.priceInr}.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => (user ? setCheckoutOpen(true) : setAuthOpen(true))}
                    className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
                  >
                    <span>Unlock ₹{linkedPaidPdf.priceInr}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="chess-panel space-y-4 rounded-xl p-5 lg:col-span-5">
          <h1 className="font-display text-xl font-bold text-[#0F172A]">
            {drill.title[language]}
          </h1>

          {trialExpired && linkedPaidPdf ? (
            <button
              type="button"
              onClick={() => (user ? setCheckoutOpen(true) : setAuthOpen(true))}
              className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
            >
              <LockOpen className="h-4 w-4 text-[#FDE68A]" />
              <span>Unlock Full Access — ₹{linkedPaidPdf.priceInr}</span>
            </button>
          ) : solved ? (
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
                Practice Again
              </button>
              {!hasFullAccess && linkedPaidPdf && (
                <button
                  type="button"
                  onClick={() => (user ? setCheckoutOpen(true) : setAuthOpen(true))}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#15803D] bg-white text-xs font-bold text-[#15803D]"
                >
                  Unlock PDF + Unlimited — ₹{linkedPaidPdf.priceInr}
                </button>
              )}
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-[#475569]">
              {currentStep?.explanation[language]}
            </p>
          )}
        </div>
      </div>

      {linkedPaidPdf && (
        <>
          <AuthGateModal
            open={authOpen}
            onClose={() => setAuthOpen(false)}
            onAuthenticated={() => setCheckoutOpen(true)}
          />
          <CheckoutModal
            open={checkoutOpen}
            onClose={() => setCheckoutOpen(false)}
            item={{
              id: linkedPaidPdf.id,
              type: "pdf",
              slug: linkedPaidPdf.slug,
              title: linkedPaidPdf.title[language],
              priceInr: linkedPaidPdf.priceInr,
            }}
          />
        </>
      )}
    </div>
  );
}
