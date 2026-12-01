"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, FolderDown, GraduationCap, Swords } from "lucide-react";
import { FREE_MINI_PDF, PDF_PLAYBOOKS, VISUAL_COURSES } from "@/data/catalog";
import { useAcademyStore, useAuth } from "@/lib/store";

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    language,
    isUnlocked,
    completedLessons,
    completedDrills,
    practiceStreak,
    coachGamesPlayed,
  } = useAcademyStore();

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#32363F] pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            {user
              ? language === "bn"
                ? `স্বাগতম, ${user.name}`
                : `Welcome, ${user.name}`
              : language === "bn"
                ? "একাডেমি ড্যাশবোর্ড"
                : "Academy Dashboard"}
          </h1>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            {completedLessons.length} lessons · {completedDrills.length} drills ·{" "}
            {coachGamesPlayed} teacher games · {practiceStreak} streak
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href="/coach"
            className="btn-chess-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold text-white"
          >
            <GraduationCap className="h-4 w-4" />
            <span>{language === "bn" ? "টিচার ম্যাচ" : "Play Teacher"}</span>
          </Link>
          <Link
            href="/library"
            className="btn-chess-dark inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold"
          >
            <FolderDown className="h-4 w-4" />
            <span>{language === "bn" ? "ভল্ট" : "Vault"}</span>
          </Link>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-extrabold text-white">
          {language === "bn" ? "ইন্টারঅ্যাক্টিভ কোর্স" : "Interactive Courses"}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {VISUAL_COURSES.map((course) => {
            const unlocked = Boolean(course.isFreeDemo) || isUnlocked(course.id);
            return (
              <Link
                key={course.id}
                href={`/learn/${course.primaryLessonSlug}`}
                className="chess-panel flex items-center justify-between gap-4 rounded-2xl p-5 hover:border-[#22A84E]"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#4ADE80]">
                    {unlocked ? "UNLOCKED" : `₹${course.priceInr}`}
                  </span>
                  <h3 className="font-display mt-1 text-lg font-extrabold text-white">
                    {course.title[language]}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#9CA3AF]">
                    {course.tagline[language]}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#4ADE80]" />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold text-white">
            {language === "bn" ? "ড্রিল ও প্লেবুক" : "Drills & Playbooks"}
          </h2>
          <Link href="/pdf" className="text-xs font-bold text-[#4ADE80] hover:underline">
            {language === "bn" ? "সব প্লেবুক →" : "All Playbooks →"}
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/practice"
            className="chess-panel flex items-center justify-between rounded-2xl p-5 hover:border-[#22A84E]"
          >
            <div className="flex items-center gap-3">
              <Swords className="h-5 w-5 text-[#F59E0B]" />
              <div>
                <h3 className="font-display text-base font-extrabold text-white">
                  {language === "bn" ? "প্র্যাকটিস ড্রিলস" : "Practice Arena"}
                </h3>
                <p className="text-xs text-[#9CA3AF]">
                  {language === "bn" ? "ট্র্যাপ প্র্যাকটিস করুন" : "Test your trap moves"}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#9CA3AF]" />
          </Link>

          <Link
            href={`/pdf/${FREE_MINI_PDF.slug}`}
            className="chess-panel flex items-center justify-between rounded-2xl p-5 hover:border-[#22A84E]"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="h-5 w-5 text-[#4ADE80]" />
              <div>
                <h3 className="font-display text-base font-extrabold text-white">
                  {FREE_MINI_PDF.title[language]}
                </h3>
                <p className="text-xs text-[#9CA3AF]">
                  {PDF_PLAYBOOKS.filter((p) => isUnlocked(p.id)).length} paid unlocked
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#9CA3AF]" />
          </Link>
        </div>
      </section>
    </div>
  );
}
