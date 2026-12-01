"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Download,
  Flame,
  FolderDown,
  GraduationCap,
  LockOpen,
  Play,
  Puzzle,
  Swords,
  User,
} from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import {
  FREE_MINI_PDF,
  PDF_PLAYBOOKS,
  PRACTICE_DRILLS,
} from "@/data/catalog";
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

const QUICK_GAMBITS = [
  { label: "Stafford", slug: "stafford-8-move-mate", priceLabel: "FREE", isFree: true },
  { label: "Lasker", slug: "lasker-underpromotion-trap", priceLabel: "₹49", isFree: false },
  { label: "Fried Liver", slug: "fried-liver-attack", priceLabel: "₹49", isFree: false },
] as const;

export default function StorefrontPage() {
  const { language, isUnlocked, practiceStreak, completedDrills } =
    useAcademyStore();
  const { user } = useAuth();
  const [selectedGambit, setSelectedGambit] = useState<string>(
    QUICK_GAMBITS[0].slug
  );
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

  const staffordDrill = PRACTICE_DRILLS[0];
  const laskerDrill = PRACTICE_DRILLS[1];
  const friedLiverDrill = PRACTICE_DRILLS[4] || PRACTICE_DRILLS[2];
  const streakCount = Math.max(1, practiceStreak);

  return (
    <div className="min-h-screen bg-[#302E2B] text-white">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6 sm:py-6">
        {/* Top Player Profile + Streak Header (Zero overlap on 360px-390px mobile) */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href={user ? "/account" : "/login"}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-1 pr-1 transition hover:opacity-90"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#262421] text-sm font-extrabold text-[#81B64C] ring-1 ring-white/10">
              {user ? (
                user.name.charAt(0).toUpperCase()
              ) : (
                <User className="h-4 w-4 text-[#989795]" />
              )}
            </div>
            <span className="font-display truncate text-sm font-extrabold text-white sm:text-xl">
              {user
                ? user.name
                : language === "bn"
                  ? "গেস্ট প্লেয়ার"
                  : "Guest Player"}
            </span>
            <span className="shrink-0 rounded-md bg-[#262421] px-1.5 py-0.5 text-[11px] font-bold text-[#E5E5E3]">
              🇮🇳
            </span>
          </Link>

          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-[#262421] px-2.5 py-1.5 text-xs font-extrabold text-white shadow-sm sm:px-3.5 sm:py-2 sm:text-sm">
            <span className="text-sm leading-none" aria-hidden="true">🔥</span>
            <span className="sm:hidden">{streakCount}d</span>
            <span className="hidden sm:inline">
              {streakCount} {language === "bn" ? "দিনের স্ট্রিক" : "Day Streak"}
            </span>
          </div>
        </div>

        {/* Chess.com-style Diamond Promo Banner */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#38BDF8]/25 bg-gradient-to-r from-[#18273F] via-[#1B2B44] to-[#132033] px-4 py-3.5 shadow-lg sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A3FF]/15 text-xl">
              💎
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-white sm:text-base">
                {language === "bn"
                  ? "₹৪৯-এ স্টেপ-বাই-স্টেপ গ্যাম্বিট PDF কিনুন ও ফ্রি ড্রিল করুন"
                  : "Unlock ₹49 Step-by-Step Gambit PDFs + Unlimited Drills"}
              </p>
              <p className="mt-0.5 text-xs text-[#CBD5E1]">
                {language === "bn"
                  ? "প্রতিটি PDF-এর সাথে অ্যারো ডায়াগ্রাম, PGN ও লাইভ ২-ধাপের ড্রিল।"
                  : "Arrow diagrams, PGN files, and interactive 2-phase win conversion."}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/pdf/stafford-gambit-traps"
              className="btn-chess-dark inline-flex h-10 items-center rounded-xl px-3.5 text-xs font-extrabold"
            >
              {language === "bn" ? "ফ্রি স্যাম্পল" : "Free Sample"}
            </Link>
            <Link
              href="/pdf"
              className="inline-flex h-10 items-center rounded-xl border-b-4 border-[#0284C7] bg-[#0EA5E9] px-4 text-xs font-extrabold text-white shadow-md transition hover:bg-[#38BDF8]"
            >
              {language === "bn" ? "₹৪৯ PDF কিনুন" : "Buy ₹49 PDFs"}
            </Link>
          </div>
        </div>

        {/* 4-Column Chess.com-Inspired Gambit Hub Card */}
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-[#262421] p-4 shadow-[0_12px_32px_rgba(0,0,0,0.35)] sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Big Bold Action Panel */}
          <div className="flex flex-col justify-between space-y-3">
            <div className="space-y-3">
              <h2 className="font-display text-lg font-extrabold text-white">
                {language === "bn" ? "দ্রুত গ্যাম্বিট ড্রিল" : "Play Gambits"}
              </h2>

              {/* 3 Gambit Selector Pills with FREE / ₹49 price indicator */}
              <div className="grid grid-cols-3 gap-2">
                {QUICK_GAMBITS.map((g) => {
                  const active = selectedGambit === g.slug;
                  return (
                    <button
                      key={g.slug}
                      type="button"
                      onClick={() => setSelectedGambit(g.slug)}
                      className={`flex flex-col items-center rounded-xl border px-1.5 py-2 text-xs font-extrabold transition ${
                        active
                          ? "border-[#81B64C] bg-[#3D3B38] text-white"
                          : "border-white/10 bg-[#211F1C] text-[#989795] hover:text-white"
                      }`}
                    >
                      <span>{g.label}</span>
                      <span
                        className={`mt-0.5 text-[10px] font-extrabold ${
                          g.isFree ? "text-[#95C75E]" : "text-[#FBBF24]"
                        }`}
                      >
                        {g.priceLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Big Chunky 3D Start Drill Button */}
              <Link
                href={`/practice/${selectedGambit}`}
                className="btn-chess-3d flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-extrabold"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{language === "bn" ? "স্টার্ট ড্রিল" : "Start Drill"}</span>
              </Link>
            </div>

            {/* 4 Chunky Action Buttons */}
            <div className="grid grid-cols-1 gap-2 pt-1">
              <Link
                href="/practice"
                className="btn-chess-dark flex h-11 items-center justify-center gap-2.5 rounded-xl px-3 text-[14px] font-bold"
              >
                <span aria-hidden="true">⚔️</span>
                <span>{language === "bn" ? "গ্যাম্বিট ড্রিলস" : "Play Gambits"}</span>
              </Link>
              <Link
                href="/coach"
                className="btn-chess-dark flex h-11 items-center justify-center gap-2.5 rounded-xl px-3 text-[14px] font-bold"
              >
                <span aria-hidden="true">👨‍🏫</span>
                <span>{language === "bn" ? "প্লে কোচ" : "Play Coach"}</span>
              </Link>
              <Link
                href="/pdf"
                className="btn-chess-dark flex h-11 items-center justify-center gap-2.5 rounded-xl px-3 text-[14px] font-bold"
              >
                <span aria-hidden="true">📘</span>
                <span>{language === "bn" ? "₹৪৯ গ্যাম্বিট PDF" : "₹49 Playbooks"}</span>
              </Link>
              <Link
                href="/library"
                className="btn-chess-dark flex h-11 items-center justify-center gap-2.5 rounded-xl px-3 text-[14px] font-bold"
              >
                <span aria-hidden="true">📦</span>
                <span>{language === "bn" ? "আমার লাইব্রেরি" : "My Library"}</span>
              </Link>
            </div>
          </div>

          {/* Column 2: Solve Drill Card */}
          <div className="flex flex-col justify-between rounded-xl bg-[#211F1C] p-3">
            <div className="overflow-hidden rounded-lg">
              <EditorialBoard
                id="hub-stafford-drill"
                fen={staffordDrill.startFen}
                orientation={staffordDrill.orientation}
                arrows={staffordDrill.moves[0]?.arrows}
                interactive={false}
              />
            </div>
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22A84E]/15">
                  <Puzzle className="h-5 w-5 text-[#22A84E]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-extrabold text-white">
                    {language === "bn"
                      ? "স্ট্যাফোর্ড ৮-চালের ট্র্যাপ"
                      : "Stafford 8-Move Trap"}
                  </p>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#2E323B]">
                    <div
                      className="h-full rounded-full bg-[#22A84E]"
                      style={{
                        width: completedDrills.includes(staffordDrill.slug)
                          ? "100%"
                          : "35%",
                      }}
                    />
                  </div>
                </div>
              </div>
              <Link
                href={`/practice/${staffordDrill.slug}`}
                className="btn-chess-dark flex h-10 w-full items-center justify-center rounded-xl text-sm font-extrabold"
              >
                {language === "bn" ? "ড্রিল সমাধান করুন" : "Solve Drill"}
              </Link>
            </div>
          </div>

          {/* Column 3: Lesson / Lasker Trap Card */}
          <div className="flex flex-col justify-between rounded-xl bg-[#211F1C] p-3">
            <div className="overflow-hidden rounded-lg">
              <EditorialBoard
                id="hub-lasker-lesson"
                fen={laskerDrill.startFen}
                orientation={laskerDrill.orientation}
                arrows={laskerDrill.moves[0]?.arrows}
                interactive={false}
              />
            </div>
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#38BDF8]/15">
                  <BookOpen className="h-5 w-5 text-[#38BDF8]" />
                </div>
                <p className="truncate text-[14px] font-extrabold text-white">
                  {language === "bn"
                    ? "ল্যাস্কার নাইট ট্র্যাপ"
                    : "Albin Lasker Trap"}
                </p>
              </div>
              <Link
                href="/learn/lasker-trap-guide"
                className="btn-chess-dark flex h-10 w-full items-center justify-center rounded-xl text-sm font-extrabold"
              >
                {language === "bn" ? "লেসন শুরু করুন" : "Start Lesson"}
              </Link>
            </div>
          </div>

          {/* Column 4: Play With Coach Card */}
          <div className="flex flex-col justify-between rounded-xl bg-[#211F1C] p-3">
            <div className="overflow-hidden rounded-lg">
              <EditorialBoard
                id="hub-coach-match"
                fen={friedLiverDrill.startFen}
                orientation={friedLiverDrill.orientation}
                arrows={friedLiverDrill.moves[0]?.arrows}
                interactive={false}
              />
            </div>
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/15">
                  <GraduationCap className="h-5 w-5 text-[#F59E0B]" />
                </div>
                <p className="truncate text-[14px] font-extrabold text-white">
                  {language === "bn" ? "বনাম কোচ বিপ্লব" : "vs Coach Biplob"}
                </p>
              </div>
              <Link
                href="/coach"
                className="btn-chess-dark flex h-10 w-full items-center justify-center rounded-xl text-sm font-extrabold"
              >
                {language === "bn" ? "টিচার ম্যাচ খেলুন" : "Play Coach"}
              </Link>
            </div>
          </div>
        </div>

        {/* Clean Ad-Free ₹49 Gambit PDFs & Free Samples Section (Unified Dark Theme) */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
              {language === "bn"
                ? "₹৪৯ গ্যাম্বিট PDF ও ফ্রি স্যাম্পল"
                : "₹49 Gambit PDFs & Free Samples"}
            </h2>
            <Link
              href="/pdf"
              className="text-sm font-bold text-[#22A84E] hover:underline"
            >
              {language === "bn" ? "সব দেখুন →" : "View All →"}
            </Link>
          </div>

          {/* Category Filter Pills */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${
                    active
                      ? "bg-[#81B64C] text-white"
                      : "border border-white/10 bg-[#262421] text-[#C6C5C3] hover:border-[#81B64C] hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((pdf) => {
              const unlocked = Boolean(pdf.isFreeDemo) || isUnlocked(pdf.id);
              const isFree = Boolean(pdf.isFreeDemo) || pdf.priceInr === 0;

              return (
                <div
                  key={pdf.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#262421] p-4 shadow-md"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="rounded-lg border border-white/10 bg-[#211F1C] px-2.5 py-1 text-[11px] font-bold text-[#E5E5E3]">
                        {pdf.category}
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                          isFree
                            ? "bg-[#22A84E]/20 text-[#4ADE80]"
                            : "bg-[#F59E0B]/20 text-[#FBBF24]"
                        }`}
                      >
                        {pdf.badge}
                      </span>
                    </div>

                    <Link href={`/pdf/${pdf.slug}`} className="block">
                      <EditorialBoard
                        id={`store-${pdf.slug}`}
                        fen={pdf.coverFen}
                        orientation={pdf.coverOrientation}
                        arrows={pdf.coverArrows}
                        interactive={false}
                      />
                    </Link>

                    <Link href={`/pdf/${pdf.slug}`} className="mt-3 block">
                      <h3 className="font-display text-lg font-extrabold text-white hover:text-[#4ADE80]">
                        {pdf.title[language]}
                      </h3>
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#9CA3AF]">
                      {pdf.tagline[language]}
                    </p>
                  </div>

                  {/* Clean Pricing Strip + Chunky 2-Button Action Row */}
                  <div className="mt-4 space-y-3 border-t border-[#32363F] pt-3">
                    <div className="flex items-center justify-between">
                      {isFree ? (
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono-code text-xl font-extrabold text-[#4ADE80]">
                            FREE
                          </span>
                          <span className="rounded-md bg-[#22A84E]/20 px-2 py-0.5 text-[11px] font-bold text-[#4ADE80]">
                            100% Free
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono-code text-xl font-extrabold text-white">
                            ₹{pdf.priceInr}
                          </span>
                          {pdf.originalPriceInr > pdf.priceInr && (
                            <span className="font-mono-code text-xs text-[#6B7280] line-through">
                              ₹{pdf.originalPriceInr}
                            </span>
                          )}
                        </div>
                      )}
                      {!isFree && pdf.originalPriceInr > pdf.priceInr && (
                        <span className="rounded-md bg-[#22A84E]/20 px-2 py-0.5 text-[11px] font-bold text-[#4ADE80]">
                          Save{" "}
                          {Math.round(
                            ((pdf.originalPriceInr - pdf.priceInr) /
                              pdf.originalPriceInr) *
                              100
                          )}
                          %
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <Link
                        href={`/practice/${
                          pdf.linkedDrillSlug || "stafford-8-move-mate"
                        }`}
                        className="btn-chess-dark flex h-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold"
                      >
                        <Swords className="h-4 w-4 text-[#4ADE80]" />
                        <span>{language === "bn" ? "ড্রিল" : "Drill"}</span>
                      </Link>

                      {isFree ? (
                        <Link
                          href={`/pdf/${pdf.slug}`}
                          className="btn-chess-3d flex h-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold"
                        >
                          <Download className="h-4 w-4" />
                          <span>
                            {language === "bn" ? "ফ্রি PDF" : "Free PDF"}
                          </span>
                        </Link>
                      ) : unlocked ? (
                        <Link
                          href={`/pdf/${pdf.slug}`}
                          className="btn-chess-3d flex h-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold"
                        >
                          <Download className="h-4 w-4" />
                          <span>
                            {language === "bn" ? "ডাউনলোড" : "Download"}
                          </span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBuyClick(pdf)}
                          className="btn-chess-3d flex h-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold"
                        >
                          <LockOpen className="h-4 w-4 text-[#FEF08A]" />
                          <span>
                            {language === "bn" ? "PDF নিন" : "Get PDF"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <AuthGateModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={() => setCheckoutOpen(true)}
      />

      {pendingItem && (
        <CheckoutModal
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          item={pendingItem}
        />
      )}
    </div>
  );
}
