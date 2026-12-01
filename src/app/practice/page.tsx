"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Flame, Swords } from "lucide-react";
import { PRACTICE_DRILLS } from "@/data/catalog";
import { useAcademyStore } from "@/lib/store";

export default function PracticeArenaPage() {
  const { language, completedDrills, practiceStreak } = useAcademyStore();

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#32363F] pb-5">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-4xl">
            {language === "bn" ? "প্র্যাকটিস ড্রিলস" : "Practice Drills"}
          </h1>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            {language === "bn"
              ? "বোর্ডে চাল খেলে ট্র্যাপ অনুশীলন করুন।"
              : "Test your tactical trap moves live on the board."}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#25282E] border border-[#32363F] px-3.5 py-2 font-mono-code text-xs font-extrabold text-[#FBBF24]">
          <Flame className="h-4 w-4 text-[#F59E0B]" />
          Streak: {practiceStreak}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PRACTICE_DRILLS.map((drill) => {
          const done = completedDrills.includes(drill.slug);
          const isFree = drill.slug === "stafford-8-move-mate";
          return (
            <Link
              key={drill.id}
              href={`/practice/${drill.slug}`}
              className="chess-panel flex items-center justify-between gap-4 rounded-2xl p-5 transition hover:border-[#22A84E]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#22A84E]/15 text-[#4ADE80]">
                  {done ? (
                    <CheckCircle2 className="h-6 w-6" />
                  ) : (
                    <Swords className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9CA3AF]">
                      {drill.category} · {done ? "Solved" : drill.difficulty}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                        isFree
                          ? "bg-[#22A84E]/20 text-[#4ADE80]"
                          : "bg-[#F59E0B]/20 text-[#FBBF24]"
                      }`}
                    >
                      {isFree ? "FREE" : "2m Trial · ₹49"}
                    </span>
                  </div>
                  <h2 className="font-display mt-0.5 text-lg font-extrabold text-white">
                    {drill.title[language]}
                  </h2>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#4ADE80]" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
