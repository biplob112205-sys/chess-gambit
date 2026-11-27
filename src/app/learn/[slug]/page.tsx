"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, HelpCircle } from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { getCourseBySlug } from "@/data/catalog";
import { playChessSound } from "@/lib/sound-engine";
import { useAcademyStore, useAuth } from "@/lib/store";

export default function LearnCoursePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const course = getCourseBySlug(slug);
  if (!course) notFound();

  const { user } = useAuth();
  const { language, isUnlocked, markLessonComplete, boardSettings, showToast } =
    useAcademyStore();

  const unlocked = Boolean(course.isFreeDemo) || isUnlocked(course.id);
  const [stepIdx, setStepIdx] = useState(0);
  const [promptSolved, setPromptSolved] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const step = course.steps[stepIdx] || course.steps[0];

  const handleBoardMove = (from: string, to: string) => {
    if (!step.interactivePrompt || promptSolved) return false;
    if (
      from === step.interactivePrompt.expectedFrom &&
      to === step.interactivePrompt.expectedTo
    ) {
      playChessSound("capture", boardSettings.soundTheme, boardSettings.soundEnabled);
      setPromptSolved(true);
      showToast({
        type: "success",
        title: language === "bn" ? "সঠিক চাল!" : "Correct Move!",
      });
      return true;
    }
    playChessSound("illegal", boardSettings.soundTheme, boardSettings.soundEnabled);
    showToast({
      type: "error",
      title: language === "bn" ? "আবার চেষ্টা করুন" : "Try Another Move",
    });
    return false;
  };

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="chess-panel space-y-4 rounded-2xl p-6 text-center">
          <h1 className="font-display text-2xl font-bold text-[#181715]">
            {course.title[language]}
          </h1>
          <p className="text-sm text-[#4A4741]">{course.tagline[language]}</p>
          <span className="inline-block rounded-full bg-[#0F766E] px-4 py-1 font-mono-code text-lg font-bold text-white">
            ₹{course.priceInr}
          </span>
          <button
            type="button"
            onClick={() => (user ? setCheckoutOpen(true) : setAuthOpen(true))}
            className="btn-chess-primary flex h-11 w-full items-center justify-center rounded-xl text-sm font-bold text-white"
          >
            {language === "bn" ? "কোর্স আনলক করুন" : "Unlock Full Course"}
          </button>
        </div>

        <AuthGateModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onAuthenticated={() => setCheckoutOpen(true)}
        />
        <CheckoutModal
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          item={{
            id: course.id,
            type: "course",
            slug: course.slug,
            title: course.title[language],
            priceInr: course.priceInr,
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex items-center justify-between text-xs font-bold text-[#706B61]">
        <Link href="/dashboard" className="inline-flex items-center gap-1 hover:text-[#181715]">
          <ArrowLeft className="h-3.5 w-3.5" />
          Academy
        </Link>
        <span>
          Step {stepIdx + 1} / {course.steps.length}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-6">
          <div className="chess-panel rounded-2xl p-3 sm:p-4">
            <EditorialBoard
              id={`lesson-${step.id}`}
              fen={step.fen}
              orientation={step.orientation}
              arrows={step.arrows}
              interactive={Boolean(step.interactivePrompt && !promptSolved)}
              onMove={handleBoardMove}
            />
          </div>
        </div>

        <div className="chess-panel space-y-4 rounded-2xl p-5 lg:col-span-6">
          <h1 className="font-display text-xl font-bold text-[#181715] sm:text-2xl">
            {step.title[language]}
          </h1>
          <p className="text-sm leading-relaxed text-[#4A4741]">
            {step.explanation[language]}
          </p>

          {step.interactivePrompt && (
            <div className="rounded-xl border border-[#E5E2DA] bg-[#FAF8F3] p-4">
              <p className="text-xs font-bold text-[#181715]">
                {step.interactivePrompt.question[language]}
              </p>
              {promptSolved ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#0F766E]">
                  <CheckCircle2 className="h-4 w-4" />
                  {step.interactivePrompt.successMessage[language]}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#B45309]"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  {showHint ? step.interactivePrompt.hint[language] : "Show Hint"}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => {
                setStepIdx((i) => Math.max(0, i - 1));
                setPromptSolved(false);
                setShowHint(false);
              }}
              className="h-10 rounded-xl border border-[#E5E2DA] px-4 text-xs font-bold text-[#181715] disabled:opacity-40"
            >
              Prev
            </button>

            {stepIdx < course.steps.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setStepIdx((i) => i + 1);
                  setPromptSolved(false);
                  setShowHint(false);
                }}
                className="btn-chess-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white"
              >
                <span>Next Step</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Link
                href="/practice"
                onClick={() => markLessonComplete(course.slug)}
                className="btn-chess-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white"
              >
                <span>Practice Drills</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
