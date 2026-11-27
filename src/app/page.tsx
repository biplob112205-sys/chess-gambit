"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Swords } from "lucide-react";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { HeroLiveGameplay } from "@/components/home/HeroLiveGameplay";
import { PDF_PLAYBOOKS } from "@/data/catalog";
import { useAcademyStore, useAuth } from "@/lib/store";

export default function HomePage() {
  const { language, isUnlocked } = useAcademyStore();
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 pb-16 pt-6 sm:space-y-20 sm:px-6 sm:pb-20 sm:pt-10">
      {/* SECTION 1: CLEAN HERO */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="space-y-5 lg:col-span-6">
          <h1 className="font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#181715] sm:text-5xl">
            {language === "bn"
              ? "ভয়ঙ্কর চেস গ্যাম্বিট শিখুন"
              : "Master Deadly Chess Gambits"}
          </h1>

          <p className="max-w-md text-sm leading-relaxed text-[#4A4741] sm:text-base">
            {language === "bn"
              ? "অ্যারো PDF প্লেবুক, বোর্ড ড্রিলস এবং লাইভ টিচার ম্যাচ।"
              : "Visual PDF playbooks, interactive drills, and live Teacher games."}
          </p>

          <div className="flex flex-col flex-wrap gap-2.5 sm:flex-row sm:items-center">
            <Link
              href={user ? "/dashboard" : "/learn/stafford-gambit-thinking"}
              className="btn-chess-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white sm:h-12"
            >
              <span>
                {user
                  ? language === "bn"
                    ? "একাডেমিতে যান"
                    : "Open Academy"
                  : language === "bn"
                    ? "ফ্রি শুরু করুন"
                    : "Start Learning Free"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/coach"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#181715] bg-white px-5 text-sm font-bold text-[#181715] transition-colors hover:bg-[#181715] hover:text-white sm:h-12"
            >
              <span>
                {language === "bn" ? "টিচারের সাথে খেলুন" : "Play With Teacher"}
              </span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <HeroLiveGameplay />
        </div>
      </section>

      {/* SECTION 2: GAMBIT PDF PLAYBOOKS */}
      <section id="playbooks" className="space-y-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#181715] sm:text-3xl">
              {language === "bn" ? "গ্যাম্বিট PDF প্লেবুক" : "Gambit Playbooks"}
            </h2>
            <p className="mt-1 text-xs text-[#706B61]">
              {language === "bn"
                ? "প্রতিটি ট্র্যাপ ও PGN ফাইল একসাথে"
                : "Arrow-mapped trap guides + PGN"}
            </p>
          </div>
          <Link
            href="/pdf"
            className="text-xs font-bold text-[#0F766E] hover:underline"
          >
            {language === "bn" ? "সব দেখুন →" : "View all →"}
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {PDF_PLAYBOOKS.map((pdf) => {
            const unlocked = isUnlocked(pdf.id);
            return (
              <Link
                key={pdf.id}
                href={unlocked ? "/library" : `/pdf/${pdf.slug}`}
                className="chess-panel group flex flex-col justify-between overflow-hidden rounded-2xl transition-colors hover:border-[#0F766E]"
              >
                <div className="bg-[#FAF8F3] p-5">
                  <div className="mx-auto max-w-[210px]">
                    <EditorialBoard
                      id={`home-pdf-${pdf.slug}`}
                      fen={pdf.coverFen}
                      orientation={pdf.coverOrientation}
                      arrows={pdf.coverArrows}
                      hideNotation
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
                  <h3 className="font-display text-base font-bold text-[#181715] group-hover:text-[#0F766E] sm:text-lg">
                    {pdf.title[language]}
                  </h3>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#706B61]">
                      {pdf.pageCount}{" "}
                      {language === "bn" ? "পাতা · PDF" : "pages · PDF"}
                    </span>
                    {unlocked ? (
                      <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#0F766E]">
                        {language === "bn" ? "আনলকড" : "Unlocked"}
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#0F766E] px-3.5 py-1 font-mono-code text-sm font-bold text-white">
                        ₹{pdf.priceInr}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: 3 SIMPLE WAYS TO TRAIN */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          href="/learn/stafford-gambit-thinking"
          className="chess-panel group flex items-center justify-between gap-4 rounded-2xl p-5 transition-colors hover:border-[#0F766E]"
        >
          <div className="flex items-center gap-3.5">
            <BookOpen className="h-5 w-5 shrink-0 text-[#0F766E]" />
            <div>
              <h3 className="font-display text-sm font-bold text-[#181715] group-hover:text-[#0F766E]">
                {language === "bn" ? "ফ্রি ভিজ্যুয়াল লেসন" : "Free Visual Lesson"}
              </h3>
              <p className="text-xs text-[#706B61]">
                {language === "bn"
                  ? "৮-চালের স্ট্যাফোর্ড ট্র্যাপ"
                  : "8-move Stafford trap"}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#706B61] group-hover:text-[#0F766E]" />
        </Link>

        <Link
          href="/practice"
          className="chess-panel group flex items-center justify-between gap-4 rounded-2xl p-5 transition-colors hover:border-[#0F766E]"
        >
          <div className="flex items-center gap-3.5">
            <Swords className="h-5 w-5 shrink-0 text-[#B45309]" />
            <div>
              <h3 className="font-display text-sm font-bold text-[#181715] group-hover:text-[#0F766E]">
                {language === "bn" ? "প্র্যাকটিস ড্রিলস" : "Practice Drills"}
              </h3>
              <p className="text-xs text-[#706B61]">
                {language === "bn"
                  ? "বোর্ডে ট্র্যাপ প্র্যাকটিস করুন"
                  : "Drill traps on the board"}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#706B61] group-hover:text-[#0F766E]" />
        </Link>

        <Link
          href="/coach"
          className="chess-panel group flex items-center justify-between gap-4 rounded-2xl p-5 transition-colors hover:border-[#0F766E]"
        >
          <div className="flex items-center gap-3.5">
            <GraduationCap className="h-5 w-5 shrink-0 text-[#181715]" />
            <div>
              <h3 className="font-display text-sm font-bold text-[#181715] group-hover:text-[#0F766E]">
                {language === "bn" ? "টিচারের সাথে খেলুন" : "Play With Teacher"}
              </h3>
              <p className="text-xs text-[#706B61]">
                {language === "bn"
                  ? "লাইভ ম্যাচ ও ভুল সংশোধন"
                  : "Live games & move feedback"}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#706B61] group-hover:text-[#0F766E]" />
        </Link>
      </section>
    </div>
  );
}
