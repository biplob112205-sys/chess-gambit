"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, LockOpen, Swords } from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { FREE_MINI_PDF, PDF_PLAYBOOKS } from "@/data/catalog";
import { useAcademyStore, useAuth } from "@/lib/store";
import type { PdfPlaybook, UnlockableItem } from "@/types/academy";

const CATEGORIES = [
  "All",
  "Free Samples",
  "₹49 Gambits",
  "Opening",
  "Middlegame",
  "Endgame",
  "Defense",
  "How to Think",
] as const;

export default function StorefrontPage() {
  const { language, isUnlocked } = useAcademyStore();
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] =
    useState<(typeof CATEGORIES)[number]>("All");
  const [pendingItem, setPendingItem] = useState<UnlockableItem | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const allItems = useMemo(() => [FREE_MINI_PDF, ...PDF_PLAYBOOKS], []);

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return allItems;
    if (activeCategory === "Free Samples") {
      return allItems.filter((p) => Boolean(p.isFreeDemo) || p.priceInr === 0);
    }
    if (activeCategory === "₹49 Gambits") {
      return allItems.filter((p) => p.priceInr === 49);
    }
    return allItems.filter((p) => p.category === activeCategory);
  }, [activeCategory, allItems]);

  const handleBuyClick = (pdf: PdfPlaybook) => {
    const item: UnlockableItem = {
      id: pdf.id,
      type: "pdf",
      slug: pdf.slug,
      title: pdf.title[language],
      priceInr: pdf.priceInr,
    };
    setPendingItem(item);
    if (!user) {
      setAuthOpen(true);
    } else {
      setCheckoutOpen(true);
    }
  };

  return (
    <div className="bg-white">
      {/* Sticky Horizontal Scrollable Category Pills */}
      <div className="sticky top-14 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
        <div className="no-scrollbar mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#15803D] text-white"
                    : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#15803D]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-5 px-4 pt-4 sm:space-y-6 sm:px-6 sm:pt-6">
        {/* Featured Video-Linked Slim Banner (Direct Reel Context) */}
        <Link
          href="/pdf/lasker-trap-guide"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 transition-colors hover:bg-[#DCFCE7]/60"
        >
          <p className="text-sm font-semibold text-[#0F172A]">
            {language === "bn"
              ? "ল্যাস্কার ট্র্যাপ রিল দেখেছেন? চাল বাই চাল PDF নিন"
              : "Just watched the Lasker Trap Reel? Get the exact move-by-move PDF"}
          </p>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#15803D] px-3 py-1.5 font-mono-code text-xs font-bold text-white">
            ₹49 <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        {/* Product Grid: 1-col compact on narrow mobile, 2-col on sm+, 3-col on lg+ */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((pdf) => {
            const unlocked = Boolean(pdf.isFreeDemo) || isUnlocked(pdf.id);
            const isFree = Boolean(pdf.isFreeDemo) || pdf.priceInr === 0;

            return (
              <div
                key={pdf.id}
                className="chess-panel flex flex-col justify-between rounded-xl p-4"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rounded-md border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-bold text-[#111827]">
                      {pdf.category}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        isFree
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : "bg-[#FEF3C7] text-[#B45309]"
                      }`}
                    >
                      {pdf.badge}
                    </span>
                  </div>

                  <Link href={`/pdf/${pdf.slug}`} className="block">
                    <div className="mx-auto max-w-[220px]">
                      <EditorialBoard
                        id={`store-${pdf.slug}`}
                        fen={pdf.coverFen}
                        orientation={pdf.coverOrientation}
                        arrows={pdf.coverArrows}
                        hideNotation
                      />
                    </div>
                  </Link>

                  <Link href={`/pdf/${pdf.slug}`} className="mt-3.5 block">
                    <h2 className="font-display text-base font-bold leading-snug text-[#111827] hover:underline">
                      {pdf.title[language]}
                    </h2>
                  </Link>

                  <p className="mt-1 text-xs font-medium text-[#6B7280]">
                    {pdf.pageCount} Pages • Visual Move-by-Move · {pdf.difficulty}
                  </p>
                </div>

                {/* Clean Pricing Strip */}
                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
                  {isFree ? (
                    <>
                      <span className="font-mono-code text-xl font-bold text-[#15803D]">
                        FREE
                      </span>
                      <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                        100% Free
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono-code text-2xl font-bold tracking-tight text-[#0F172A]">
                          ₹{pdf.priceInr}
                        </span>
                        <span className="font-mono-code text-xs text-[#94A3B8] line-through">
                          ₹{pdf.originalPriceInr}
                        </span>
                      </div>
                      <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                        Save{" "}
                        {Math.round(
                          ((pdf.originalPriceInr - pdf.priceInr) /
                            pdf.originalPriceInr) *
                            100
                        )}
                        %
                      </span>
                    </>
                  )}
                </div>

                {/* Clean Two-Button Action Row */}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {pdf.linkedDrillSlug ? (
                    <Link
                      href={`/practice/${pdf.linkedDrillSlug}`}
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#15803D] hover:text-[#15803D]"
                    >
                      <Swords className="h-4 w-4 shrink-0 text-[#15803D]" />
                      <span>{language === "bn" ? "ড্রিল" : "Drill"}</span>
                    </Link>
                  ) : (
                    <Link
                      href={`/pdf/${pdf.slug}`}
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A]"
                    >
                      Preview
                    </Link>
                  )}

                  {unlocked ? (
                    <a
                      href={pdf.pdfDownloadUrl}
                      download
                      className="btn-chess-primary inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      <span>
                        {isFree
                          ? language === "bn"
                            ? "ফ্রি PDF"
                            : "Free PDF"
                          : language === "bn"
                            ? "ডাউনলোড"
                            : "Download"}
                      </span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuyClick(pdf)}
                      className="btn-chess-primary inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                    >
                      <LockOpen className="h-3.5 w-3.5 shrink-0" />
                      <span>{language === "bn" ? "PDF নিন" : "Get PDF"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AuthGateModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={() => setCheckoutOpen(true)}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        item={pendingItem}
      />
    </div>
  );
}
