"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Swords } from "lucide-react";
import { PRACTICE_DRILLS } from "@/data/catalog";
import { useAcademyStore } from "@/lib/store";

export default function PracticeArenaPage() {
  const { language, completedDrills, practiceStreak } = useAcademyStore();

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex items-end justify-between border-b border-[#E5E2DA] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#181715] sm:text-3xl">
            {language === "bn" ? "প্র্যাকটিস ড্রিলস" : "Practice Drills"}
          </h1>
          <p className="mt-1 text-xs text-[#706B61]">
            {language === "bn"
              ? "বোর্ডে চাল খেলে ট্র্যাপ অনুশীলন করুন।"
              : "Test your tactical trap moves on the board."}
          </p>
        </div>
        <span className="rounded-full bg-[#FEF3C7] px-3 py-1 font-mono-code text-xs font-bold text-[#B45309]">
          Streak: {practiceStreak}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PRACTICE_DRILLS.map((drill) => {
          const done = completedDrills.includes(drill.slug);
          return (
            <Link
              key={drill.id}
              href={`/practice/${drill.slug}`}
              className="chess-panel flex items-center justify-between gap-4 rounded-2xl p-5 hover:border-[#0F766E]"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                  <Swords className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#706B61]">
                    {drill.category} · {done ? "Solved" : drill.difficulty}
                  </span>
                  <h2 className="font-display text-base font-bold text-[#181715]">
                    {drill.title[language]}
                  </h2>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0F766E]" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
