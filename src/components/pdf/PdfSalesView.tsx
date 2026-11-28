"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  LockOpen,
  Pause,
  Play,
  Share2,
  Swords,
} from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { buildLineFromMoves } from "@/lib/chess-helpers";
import { getAuthToken } from "@/lib/auth-adapter";
import { playChessSound } from "@/lib/sound-engine";
import { useAcademyStore, useAuth } from "@/lib/store";
import type { PdfPlaybook, UnlockableItem } from "@/types/academy";

export function PdfSalesView({ pdf }: { pdf: PdfPlaybook }) {
  const { user } = useAuth();
  const { language, isUnlocked, showToast, boardSettings } = useAcademyStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

  const unlocked = Boolean(pdf.isFreeDemo) || isUnlocked(pdf.id);
  const token = getAuthToken();
  const resolvedPdfUrl = pdf.isFreeDemo
    ? pdf.pdfDownloadUrl
    : `${pdf.pdfDownloadUrl}&token=${encodeURIComponent(token)}`;
  const resolvedPgnUrl = pdf.isFreeDemo
    ? pdf.pgnDownloadUrl
    : `${pdf.pgnDownloadUrl}&token=${encodeURIComponent(token)}`;

  // Interactive Move-by-Move Line
  const builtLine = useMemo(() => {
    if (!pdf.keyLineMoves || pdf.keyLineMoves.length === 0) return null;
    return buildLineFromMoves(pdf.keyLineMoves, pdf.keyLineStartFen);
  }, [pdf.keyLineMoves, pdf.keyLineStartFen]);

  const maxPly = builtLine ? builtLine.fens.length - 1 : 0;
  // For locked paid PDFs, allow interactive stepping through the full preview line OR highlight the key moves
  const [ply, setPly] = useState(Math.min(4, maxPly));
  const [autoPlaying, setAutoPlaying] = useState(false);

  useEffect(() => {
    if (!autoPlaying || !builtLine) return;
    if (ply >= maxPly) {
      const stopTimer = setTimeout(() => setAutoPlaying(false), 600);
      return () => clearTimeout(stopTimer);
    }
    const timer = setTimeout(() => {
      const next = ply + 1;
      setPly(next);
      const m = builtLine.history[next - 1];
      if (m) {
        playChessSound(
          m.san.includes("+") || m.san.includes("#")
            ? "check"
            : m.captured
              ? "capture"
              : "move",
          boardSettings.soundTheme,
          boardSettings.soundEnabled
        );
      }
    }, 950);
    return () => clearTimeout(timer);
  }, [autoPlaying, boardSettings.soundEnabled, boardSettings.soundTheme, builtLine, maxPly, ply]);

  const stepToPly = (targetPly: number) => {
    if (!builtLine) return;
    const clamped = Math.max(0, Math.min(maxPly, targetPly));
    setAutoPlaying(false);
    setPly(clamped);
    const m = clamped > 0 ? builtLine.history[clamped - 1] : undefined;
    if (m) {
      playChessSound(
        m.san.includes("+") || m.san.includes("#")
          ? "check"
          : m.captured
            ? "capture"
            : "move",
        boardSettings.soundTheme,
        boardSettings.soundEnabled
      );
    }
  };

  const currentFen = builtLine ? builtLine.fens[ply] : pdf.coverFen;
  const lastMove =
    builtLine && ply > 0 ? builtLine.history[ply - 1] : undefined;
  const moveNote = pdf.keyLineNotes?.[ply]?.[language];

  const unlockItem: UnlockableItem = {
    id: pdf.id,
    type: "pdf",
    slug: pdf.slug,
    title: pdf.title[language],
    priceInr: pdf.priceInr,
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: pdf.title[language], url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast({
          type: "success",
          title: language === "bn" ? "লিংক কপি হয়েছে!" : "Link copied!",
        });
      }
    } catch {
      // ignore cancel
    }
  };

  const handlePurchaseClick = () => {
    if (!user) setAuthModalOpen(true);
    else setCheckoutModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-28 pt-4 sm:px-6 sm:pt-8">
      {/* Header: Back + Share */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === "bn" ? "স্টোর" : "Back"}</span>
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0F172A]"
        >
          <Share2 className="h-4 w-4" />
          <span>{language === "bn" ? "শেয়ার" : "Share"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Interactive Move-by-Move Trap Viewer */}
        <div className="chess-panel rounded-xl p-4 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0F172A]">
              {language === "bn"
                ? "চাল বাই চাল ইন্টারঅ্যাক্টিভ প্রিভিউ"
                : "Move-by-Move Interactive Preview"}
            </span>
            <span className="rounded-md bg-[#DCFCE7] px-2 py-0.5 font-mono-code text-[11px] font-bold text-[#15803D]">
              Move {Math.ceil(ply / 2)} / {Math.ceil(maxPly / 2)}
            </span>
          </div>

          <EditorialBoard
            id={`interactive-${pdf.slug}`}
            fen={currentFen}
            orientation={pdf.coverOrientation}
            arrows={ply === maxPly ? pdf.coverArrows : []}
            lastMove={
              lastMove ? { from: lastMove.from, to: lastMove.to } : undefined
            }
          />

          {/* Move Explanation Box */}
          <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-white p-3">
            <p className="text-xs font-semibold leading-relaxed text-[#0F172A]">
              {moveNote ||
                (lastMove
                  ? `${Math.ceil(ply / 2)}${ply % 2 === 1 ? "." : "..."} ${lastMove.san} — ${pdf.tagline[language]}`
                  : pdf.tagline[language])}
            </p>
          </div>

          {/* Interactive Playback Controls */}
          {builtLine && (
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={ply <= 0}
                  onClick={() => stepToPly(ply - 1)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-[#E2E8F0] bg-white text-xs font-bold text-[#0F172A] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (ply >= maxPly) setPly(0);
                    setAutoPlaying((a) => !a);
                  }}
                  className="btn-chess-primary inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-bold"
                >
                  {autoPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Auto Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={ply >= maxPly}
                  onClick={() => stepToPly(ply + 1)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-[#E2E8F0] bg-white text-xs font-bold text-[#0F172A] disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Clickable Move Sequence Chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {builtLine.history.map((m, i) => {
                  const targetPly = i + 1;
                  const active = ply === targetPly;
                  return (
                    <button
                      key={`${m.san}-${i}`}
                      type="button"
                      onClick={() => stepToPly(targetPly)}
                      className={`rounded-md px-2 py-1 font-mono-code text-[11px] font-bold transition-colors ${
                        active
                          ? "bg-[#15803D] text-white"
                          : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#15803D]"
                      }`}
                    >
                      {i % 2 === 0 ? `${Math.floor(i / 2) + 1}.` : ""}
                      {m.san}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Product Details & Included Board Practice Trial */}
        <div className="space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-bold text-[#B45309]">
              {pdf.badge}
            </span>
            <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
              {pdf.difficulty}
            </span>
          </div>

          <h1 className="font-display text-2xl font-bold leading-tight text-[#0F172A] sm:text-3xl">
            {pdf.title[language]}
          </h1>

          <p className="text-sm leading-relaxed text-[#64748B] sm:text-base">
            {pdf.tagline[language]}
          </p>

          <div className="chess-panel space-y-3 rounded-xl p-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#0F172A]">
              {language === "bn" ? "ভেতরে যা থাকছে" : "What's Inside"}
            </h2>
            <ul className="space-y-2.5 text-sm font-medium text-[#0F172A]">
              {pdf.whatsInside.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                  <span>{bullet[language]}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Practice Trial / Included After Purchase */}
          {pdf.linkedDrillSlug && (
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                    <Swords className="h-4 w-4" />
                    {unlocked
                      ? language === "bn"
                        ? "ওয়েবসাইটে প্র্যাকটিস রেডি"
                        : "Interactive Practice Ready"
                      : language === "bn"
                        ? "কেনার পর ফ্রি বোর্ড প্র্যাকটিস!"
                        : "Includes Interactive Board Practice!"}
                  </p>
                  <p className="mt-1 text-xs text-[#334155]">
                    {unlocked
                      ? language === "bn"
                        ? "পিডিএফ পড়ে সরাসরি বোর্ডে চালগুলো প্র্যাকটিস করুন।"
                        : "Practice the exact moves from this PDF right on our board."
                      : language === "bn"
                        ? "PDF কেনার পর ওয়েবসাইটেই চাল বাই চাল প্র্যাকটিস ও ট্রায়াল করতে পারবেন।"
                        : "After unlocking, practice every trap move-by-move on our website."}
                  </p>
                </div>
              </div>

              <Link
                href={`/practice/${pdf.linkedDrillSlug}`}
                className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#15803D] bg-white text-xs font-bold text-[#15803D] hover:bg-[#DCFCE7]"
              >
                <Swords className="h-4 w-4" />
                <span>
                  {unlocked
                    ? language === "bn"
                      ? "এখনই বোর্ডে প্র্যাকটিস করুন"
                      : "Practice Moves on Board"
                    : language === "bn"
                      ? "ফ্রি ট্রায়াল প্র্যাকটিস দেখুন"
                      : "Try Free Practice Trial"}
                </span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Purchase Bar */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-[#E2E8F0] bg-white px-4 py-3 lg:bottom-0">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          {unlocked ? (
            <div className="flex w-full gap-2.5">
              <a
                href={resolvedPdfUrl}
                download
                className="btn-chess-primary flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold"
              >
                <Download className="h-4 w-4" />
                <span>{language === "bn" ? "PDF ডাউনলোড" : "Download PDF"}</span>
              </a>
              <a
                href={resolvedPgnUrl}
                download
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm font-bold text-[#0F172A]"
              >
                <FileText className="h-4 w-4" />
                PGN
              </a>
            </div>
          ) : (
            <>
              <div className="shrink-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-code text-2xl font-bold text-[#0F172A]">
                    ₹{pdf.priceInr}
                  </span>
                  <span className="font-mono-code text-xs text-[#94A3B8] line-through">
                    ₹{pdf.originalPriceInr}
                  </span>
                </div>
                <span className="inline-block text-[11px] font-bold text-[#15803D]">
                  Save{" "}
                  {Math.round(
                    ((pdf.originalPriceInr - pdf.priceInr) /
                      pdf.originalPriceInr) *
                      100
                  )}
                  % today
                </span>
              </div>
              <button
                type="button"
                onClick={handlePurchaseClick}
                className="btn-chess-primary flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"
              >
                <LockOpen className="h-4 w-4" />
                <span>
                  {language === "bn"
                    ? `এখনই আনলক করুন — ₹${pdf.priceInr}`
                    : `Unlock PDF — ₹${pdf.priceInr}`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      <AuthGateModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => setCheckoutModalOpen(true)}
      />

      <CheckoutModal
        open={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        item={unlockItem}
      />
    </div>
  );
}
