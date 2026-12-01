"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Chess } from "chess.js";
import {
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Lightbulb,
  LockOpen,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { triggerPostMatchRatingPrompt } from "@/components/layout/SiteRatingWidget";
import { getDrillBySlug, PDF_PLAYBOOKS } from "@/data/catalog";
import { playChessSound } from "@/lib/sound-engine";
import { useAcademyStore, useAuth } from "@/lib/store";
import {
  COACH_VOICE_PRESETS,
  speakCoachLine,
  stopCoachSpeech,
} from "@/lib/voice-coach";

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
  const hasFullAccess =
    isFreeDemo || (linkedPaidPdf ? isUnlocked(linkedPaidPdf.id) : true);

  const [trialSecondsLeft, setTrialSecondsLeft] = useState(TRIAL_DURATION_SEC);
  const trialExpired = !hasFullAccess && trialSecondsLeft <= 0;

  const [fen, setFen] = useState(drill.startFen);
  const [boardOrientation, setBoardOrientation] = useState<"white" | "black">(
    drill.orientation
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [solved, setSolved] = useState(false);
  const [mistakeMade, setMistakeMade] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [showHintArrow, setShowHintArrow] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState<string>("en-US-AvaNeural");
  const [lastMove, setLastMove] = useState<{ from: string; to: string }>();
  const [authOpen, setAuthOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const playerSide = drill.orientation;
  const currentStep = drill.moves[stepIdx];

  // Compute exact SAN (e.g. "Nxe4") for the current expected move
  const expectedMoveInfo = (() => {
    if (!currentStep) return null;
    try {
      const c = new Chess(fen);
      const promo =
        currentStep.playerFrom === "f2" && currentStep.playerTo === "g1"
          ? "n"
          : "q";
      const m = c.move({
        from: currentStep.playerFrom,
        to: currentStep.playerTo,
        promotion: promo,
      });
      return m
        ? {
            san: m.san,
            from: currentStep.playerFrom,
            to: currentStep.playerTo,
          }
        : null;
    } catch {
      return null;
    }
  })();

  const speakText = useCallback(
    (text: string) => {
      speakCoachLine(text, language, voiceEnabled, selectedVoice);
    },
    [voiceEnabled, language, selectedVoice]
  );

  useEffect(() => {
    // Pre-warm speechSynthesis voices list so getVoices() is populated
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      stopCoachSpeech();
    };
  }, []);

  useEffect(() => {
    if (hasFullAccess || trialSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setTrialSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasFullAccess, trialSecondsLeft]);

  const handleMove = (from: string, to: string) => {
    if (solved || trialExpired || !currentStep) return false;
    if (from === currentStep.playerFrom && to === currentStep.playerTo) {
      const chess = new Chess(fen);
      const promo = from === "f2" && to === "g1" ? "n" : "q";
      const m = chess.move({ from, to, promotion: promo });
      if (!m) return false;

      setLastMove({ from, to });
      setWrongAttempts(0);
      setShowHintArrow(false);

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
        }, 950);
      } else {
        setFen(chess.fen());
        setSolved(true);
        recordDrillAttempt(drill.slug, !mistakeMade);
        triggerPostMatchRatingPrompt();
        setTimeout(() => {
          playChessSound("end", boardSettings.soundTheme, boardSettings.soundEnabled);
        }, 250);
        const doneMsg =
          language === "bn"
            ? "অসাধারণ! ড্রিল সম্পন্ন হয়েছে।"
            : "Excellent! Drill solved.";
        speakText(doneMsg);
        showToast({
          type: "success",
          title: language === "bn" ? "ড্রিল সম্পন্ন!" : "Drill Solved!",
        });
      }
      return true;
    }

    const nextWrong = wrongAttempts + 1;
    setMistakeMade(true);
    setWrongAttempts(nextWrong);
    playChessSound("illegal", boardSettings.soundTheme, boardSettings.soundEnabled);

    if (nextWrong >= 2) {
      setShowHintArrow(true);
      const hintLine = expectedMoveInfo
        ? `${expectedMoveInfo.from} to ${expectedMoveInfo.to} (${expectedMoveInfo.san}). ${currentStep.explanation[language]}`
        : currentStep.explanation[language];
      speakText(hintLine);
      showToast({
        type: "error",
        title:
          language === "bn"
            ? `অ্যারো দেখুন: ${currentStep.playerFrom} → ${currentStep.playerTo}`
            : `Follow Arrow: ${currentStep.playerFrom} → ${currentStep.playerTo}`,
        message: currentStep.explanation[language],
      });
    } else {
      const nudge =
        language === "bn"
          ? "ভুল চাল! আবার চেষ্টা করুন বা Show Arrow চাপুন।"
          : "Wrong move! Try again — one more miss will show the arrow.";
      speakText(nudge);
      showToast({
        type: "error",
        title: language === "bn" ? "ভুল চাল!" : "Wrong Move",
        message: nudge,
      });
    }
    return false;
  };

  const resetDrill = () => {
    if (trialExpired) return;
    setFen(drill.startFen);
    setStepIdx(0);
    setSolved(false);
    setMistakeMade(false);
    setWrongAttempts(0);
    setShowHintArrow(false);
    setLastMove(undefined);
  };

  const triggerHint = () => {
    if (!currentStep || solved || trialExpired) return;
    setShowHintArrow(true);
    const hintLine = expectedMoveInfo
      ? `Play ${expectedMoveInfo.from} to ${expectedMoveInfo.to}. ${currentStep.explanation[language]}`
      : currentStep.explanation[language];
    speakText(hintLine);
  };

  const mins = String(Math.floor(trialSecondsLeft / 60)).padStart(2, "0");
  const secs = String(trialSecondsLeft % 60).padStart(2, "0");

  const activeArrows =
    solved || !currentStep || !showHintArrow
      ? []
      : [
          {
            from: currentStep.playerFrom,
            to: currentStep.playerTo,
            intent: "best" as const,
          },
        ];

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-3 py-4 sm:px-6 sm:py-8">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#9CA3AF]">
        <Link
          href="/practice"
          className="inline-flex items-center gap-1 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Drills
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {!hasFullAccess && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono-code text-xs font-bold ${
                trialExpired
                  ? "bg-[#7F1D1D]/40 text-[#FCA5A5]"
                  : "bg-[#F59E0B]/20 text-[#FBBF24]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {trialExpired ? "Trial Ended" : `Trial ${mins}:${secs}`}
            </span>
          )}

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
              voiceEnabled
                ? "border-[#22A84E]/40 bg-[#22A84E]/15 text-[#4ADE80]"
                : "border-[#32363F] bg-[#25282E] text-[#9CA3AF]"
            }`}
            title="Toggle Voice Coach"
          >
            {voiceEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            Voice
          </button>

          {voiceEnabled && (
            <select
              aria-label="Voice Model"
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="h-7 rounded-lg border border-[#32363F] bg-[#25282E] px-2 text-[11px] font-semibold text-white"
            >
              {COACH_VOICE_PRESETS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() =>
              setBoardOrientation((o) => (o === "white" ? "black" : "white"))
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#32363F] bg-[#25282E] px-2.5 py-1.5 text-white hover:bg-[#2F333C]"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#4ADE80]" />
            Flip Board
          </button>

          <button
            type="button"
            disabled={trialExpired}
            onClick={resetDrill}
            className="inline-flex items-center gap-1 rounded-lg border border-[#32363F] bg-[#25282E] px-3 py-1.5 text-white disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Board + Side Banner */}
        <div className="space-y-3 lg:col-span-7">
          <div className="rounded-xl border border-[#22A84E]/40 bg-[#25282E] p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#4ADE80]">
                {drill.category} · Move {Math.min(stepIdx + 1, drill.moves.length)} /{" "}
                {drill.moves.length}
              </p>

              {/* Clear Side Indicator */}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
                  playerSide === "black"
                    ? "bg-[#111317] text-white border border-[#32363F]"
                    : "bg-white text-[#0F172A]"
                }`}
              >
                <span>{playerSide === "black" ? "♚" : "♔"}</span>
                {language === "bn"
                  ? `আপনি খেলছেন: ${playerSide === "black" ? "কালো (Black)" : "সাদা (White)"}`
                  : `You play: ${playerSide.toUpperCase()}`}
              </span>
            </div>

            <p className="mt-1.5 text-base font-extrabold text-white sm:text-lg">
              {trialExpired
                ? language === "bn"
                  ? "২ মিনিটের ফ্রি ট্রায়াল শেষ! আনলিমিটেড প্র্যাকটিস করতে কিনুন।"
                  : "2-minute free trial ended! Unlock Premium to keep practicing."
                : solved
                  ? language === "bn"
                    ? "অসাধারণ! ট্র্যাপ সম্পন্ন হয়েছে।"
                    : "Trap Completed! Play again anytime."
                  : showHintArrow && expectedMoveInfo
                    ? `${expectedMoveInfo.from} → ${expectedMoveInfo.to} (${expectedMoveInfo.san}): ${currentStep?.explanation[language]}`
                    : language === "bn"
                      ? `${playerSide === "black" ? "কালো" : "সাদা"} ঘুঁটির সেরা চালটি খুঁজুন`
                      : `Find ${playerSide === "black" ? "Black" : "White"}'s winning move`}
            </p>
          </div>

          <div className="relative">
            <div
              className={
                trialExpired ? "pointer-events-none opacity-40 blur-[1px]" : ""
              }
            >
              <EditorialBoard
                id={`drill-${drill.slug}`}
                fen={fen}
                orientation={boardOrientation}
                lastMove={lastMove}
                arrows={activeArrows}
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
                    onClick={() =>
                      user ? setCheckoutOpen(true) : setAuthOpen(true)
                    }
                    className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
                  >
                    <span>Unlock ₹{linkedPaidPdf.priceInr}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Coach Panel, Arrow Hint & Explanation */}
        <div className="chess-panel space-y-4 rounded-xl p-5 lg:col-span-5">
          <div>
            <h1 className="font-display text-xl font-extrabold text-white">
              {drill.title[language]}
            </h1>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              {language === "bn"
                ? `বোর্ডের দিক: ${boardOrientation === "white" ? "সাদা নিচে" : "কালো নিচে"} · ভুল করলে অটো অ্যারো দেখাবে`
                : `Board view: ${boardOrientation} at bottom · Arrow hint activates after 2 misses`}
            </p>
          </div>

          {trialExpired && linkedPaidPdf ? (
            <button
              type="button"
              onClick={() => (user ? setCheckoutOpen(true) : setAuthOpen(true))}
              className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold"
            >
              <LockOpen className="h-4 w-4 text-[#FEF08A]" />
              <span>Unlock Full Access — ₹{linkedPaidPdf.priceInr}</span>
            </button>
          ) : solved ? (
            <div className="space-y-3 rounded-xl border border-[#22A84E]/40 bg-[#22A84E]/15 p-4">
              <p className="flex items-center gap-2 text-sm font-extrabold text-[#4ADE80]">
                <CheckCircle2 className="h-4 w-4" />
                {language === "bn"
                  ? "অসাধারণ! ট্র্যাপ সফল হয়েছে।"
                  : "Trap Completed!"}
              </p>
              <button
                type="button"
                onClick={resetDrill}
                className="btn-chess-primary h-11 w-full rounded-xl text-xs font-extrabold"
              >
                Practice Again
              </button>
              {!hasFullAccess && linkedPaidPdf && (
                <button
                  type="button"
                  onClick={() =>
                    user ? setCheckoutOpen(true) : setAuthOpen(true)
                  }
                  className="btn-chess-dark flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold text-[#4ADE80]"
                >
                  Unlock PDF + Unlimited — ₹{linkedPaidPdf.priceInr}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {showHintArrow && currentStep ? (
                <div className="space-y-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#FBBF24]">
                      <Lightbulb className="h-4 w-4" />
                      {language === "bn" ? "সঠিক চাল ও কারণ" : "Arrow Hint & Why"}
                    </span>
                    <span className="rounded-md bg-[#111317] px-2 py-0.5 font-mono-code text-xs font-bold text-white">
                      {expectedMoveInfo
                        ? `${expectedMoveInfo.from} → ${expectedMoveInfo.to} (${expectedMoveInfo.san})`
                        : `${currentStep.playerFrom} → ${currentStep.playerTo}`}
                    </span>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-white">
                    {currentStep?.explanation[language]}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        `${currentStep.playerFrom} to ${currentStep.playerTo}. ${currentStep.explanation[language] || ""}`
                      )
                    }
                    className="btn-chess-dark inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#FBBF24]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {language === "bn" ? "ভয়েসে শুনুন" : "Speak Explanation"}
                  </button>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-[#32363F] bg-[#1F2228] p-4">
                  <p className="text-xs font-semibold text-[#CBD5E1]">
                    {wrongAttempts === 1
                      ? language === "bn"
                        ? "১টি ভুল চাল হয়েছে। আর ১ বার ভুল করলে অ্যারো দিয়ে দেখিয়ে দেওয়া হবে।"
                        : "1 wrong move. One more miss will reveal the exact arrow and explanation."
                      : language === "bn"
                        ? "বোর্ডে সঠিক ঘুঁটিটি টেনে নিয়ে বসান অথবা হিন্ট দেখুন।"
                        : "Drag or tap the right piece on the board, or click below for an arrow hint."}
                  </p>
                  <button
                    type="button"
                    onClick={triggerHint}
                    className="btn-chess-dark inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold text-[#4ADE80]"
                  >
                    <Lightbulb className="h-4 w-4" />
                    {language === "bn"
                      ? "অ্যারো ও কারণ দেখুন (Show Arrow)"
                      : "Show Arrow & Why"}
                  </button>
                </div>
              )}
            </div>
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
