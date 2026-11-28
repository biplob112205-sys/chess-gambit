"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  LockOpen,
  Share2,
} from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { useAcademyStore, useAuth } from "@/lib/store";
import type { PdfPlaybook, UnlockableItem } from "@/types/academy";

export function PdfSalesView({ pdf }: { pdf: PdfPlaybook }) {
  const { user } = useAuth();
  const { language, isUnlocked, showToast } = useAcademyStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  const unlocked = Boolean(pdf.isFreeDemo) || isUnlocked(pdf.id);

  const slides = [
    {
      title: { en: "Cover Diagram", bn: "কভার ডায়াগ্রাম" },
      fen: pdf.coverFen,
      orientation: pdf.coverOrientation,
      arrows: pdf.coverArrows,
      note: pdf.tagline,
      watermarked: false,
    },
    ...(pdf.samplePages || []).map((s) => ({
      ...s,
      watermarked: true,
    })),
  ];

  const activeSlide = slides[slideIdx] || slides[0];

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
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-28 pt-4 sm:px-6 sm:pt-8">
      {/* Header: Back arrow + Share button */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-xs font-bold text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === "bn" ? "স্টোর" : "Back"}</span>
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-xs font-bold text-[#111827]"
        >
          <Share2 className="h-4 w-4" />
          <span>{language === "bn" ? "শেয়ার" : "Share"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Visual Preview Carousel */}
        <div className="chess-panel rounded-xl p-4 lg:col-span-6">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[#111827]">
              {activeSlide.title[language]}
            </span>
            <span className="font-mono-code text-[11px] font-bold text-[#6B7280]">
              {slideIdx + 1} / {slides.length}
            </span>
          </div>

          <div className="relative">
            <div className={activeSlide.watermarked && !unlocked ? "blur-[1px]" : ""}>
              <EditorialBoard
                id={`preview-${pdf.slug}-${slideIdx}`}
                fen={activeSlide.fen}
                orientation={activeSlide.orientation}
                arrows={activeSlide.arrows}
              />
            </div>

            {activeSlide.watermarked && !unlocked && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="rounded-lg border border-[#E5E7EB] bg-white/90 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#111827]">
                  Sample Preview
                </span>
              </div>
            )}
          </div>

          <p className="mt-3 text-xs text-[#6B7280]">
            {activeSlide.note[language]}
          </p>

          {slides.length > 1 && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setSlideIdx((i) => (i - 1 + slides.length) % slides.length)
                }
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-bold text-[#111827]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <div className="flex gap-1.5">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-2 rounded-full transition-all ${
                      slideIdx === idx ? "w-5 bg-[#0F0F0F]" : "w-2 bg-[#D1D5DB]"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-bold text-[#111827]"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Structured Breakdown */}
        <div className="space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-bold text-[#B45309]">
              {pdf.badge}
            </span>
            <span className="rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-1 text-[11px] font-bold text-[#111827]">
              {pdf.difficulty}
            </span>
          </div>

          <h1 className="font-display text-2xl font-bold leading-tight text-[#111827] sm:text-3xl">
            {pdf.title[language]}
          </h1>

          <p className="text-sm leading-relaxed text-[#6B7280] sm:text-base">
            {pdf.tagline[language]}
          </p>

          <div className="chess-panel space-y-3 rounded-xl p-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#111827]">
              {language === "bn" ? "ভেতরে যা থাকছে" : "What's Inside"}
            </h2>
            <ul className="space-y-2.5 text-sm font-medium text-[#111827]">
              {pdf.whatsInside.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                  <span>{bullet[language]}</span>
                </li>
              ))}
            </ul>
            <p className="border-t border-[#E5E7EB] pt-2.5 text-xs font-semibold text-[#6B7280]">
              {pdf.pageCount} Pages • Instant PDF Download • Mobile Optimized
            </p>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Purchase Bar */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-[#E5E7EB] bg-white px-4 py-3 lg:bottom-0">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          {unlocked ? (
            <div className="flex w-full gap-2.5">
              <a
                href={pdf.pdfDownloadUrl}
                download
                className="btn-chess-primary flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold"
              >
                <Download className="h-4 w-4" />
                <span>{language === "bn" ? "PDF ডাউনলোড" : "Download PDF"}</span>
              </a>
              <a
                href={pdf.pgnDownloadUrl}
                download
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 text-sm font-bold text-[#111827]"
              >
                <FileText className="h-4 w-4" />
                PGN
              </a>
            </div>
          ) : (
            <>
              <div className="shrink-0">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-code text-2xl font-bold text-[#111827]">
                    ₹{pdf.priceInr}
                  </span>
                  <span className="font-mono-code text-xs text-[#6B7280] line-through">
                    ₹{pdf.originalPriceInr}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handlePurchaseClick}
                className="btn-chess-primary flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"
              >
                <LockOpen className="h-4 w-4 text-[#F59E0B]" />
                <span>
                  {language === "bn"
                    ? `এখনই আনলক করুন — ₹${pdf.priceInr}`
                    : `Unlock PDF Instantly — ₹${pdf.priceInr}`}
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
