"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAcademyStore } from "@/lib/store";
import type { AgeGroup, SkillLevel } from "@/types/academy";

export default function OnboardingPage() {
  const router = useRouter();
  const { saveQuizProfile, language } = useAcademyStore();
  const [ageGroup, setAgeGroup] = useState<AgeGroup>("19-25");
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("casual-under-800");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveQuizProfile({
      ageGroup,
      skillLevel,
      completedAt: new Date().toISOString(),
    });
    router.push("/dashboard");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <form onSubmit={handleSave} className="chess-panel space-y-5 rounded-2xl p-6">
        <h1 className="font-display text-2xl font-bold text-[#181715]">
          {language === "bn" ? "আপনার লেভেল বেছে নিন" : "Choose Your Chess Level"}
        </h1>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#4A4741]">
            {language === "bn" ? "বয়স গ্রুপ" : "Age Group"}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["under-14", "Under 14"],
                ["14-18", "14 – 18"],
                ["19-25", "19 – 25"],
                ["25-plus", "25+"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setAgeGroup(val)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  ageGroup === val
                    ? "border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]"
                    : "border-[#E5E2DA] bg-white text-[#181715]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#4A4741]">
            {language === "bn" ? "বর্তমান রেটিং" : "Current Skill"}
          </label>
          <div className="space-y-2">
            {(
              [
                ["complete-beginner", "Complete Beginner"],
                ["casual-under-800", "Casual (Under 800)"],
                ["club-800-1400", "Club Player (800–1400)"],
                ["tournament-1400-plus", "Tournament (1400+)"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSkillLevel(val)}
                className={`block w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold ${
                  skillLevel === val
                    ? "border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]"
                    : "border-[#E5E2DA] bg-white text-[#181715]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white"
        >
          <span>{language === "bn" ? "একাডেমিতে যান" : "Continue"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
