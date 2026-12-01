"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAcademyStore } from "@/lib/store";
import type { AgeGroup, SkillLevel } from "@/types/academy";

export default function OnboardingPage() {
  const router = useRouter();
  const { saveQuizProfile, language, showToast } = useAcademyStore();
  const [ageGroup, setAgeGroup] = useState<AgeGroup>("19-25");
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("casual-under-800");
  const [goal, setGoal] = useState("Win Gambits Fast");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveQuizProfile({
      ageGroup,
      skillLevel,
      goal,
      completedAt: new Date().toISOString(),
    });
    showToast({
      type: "success",
      title: language === "bn" ? "অ্যাকাউন্ট তৈরি সম্পন্ন!" : "Profile Ready!",
    });
    router.push("/account");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <form onSubmit={handleSave} className="chess-panel space-y-5 rounded-2xl p-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#4ADE80]">
            Final Step
          </span>
          <h1 className="font-display mt-1 text-2xl font-extrabold text-white">
            {language === "bn"
              ? "আপনার চেস প্রোফাইল সেট করুন"
              : "Personalize Your Chess Profile"}
          </h1>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#CBD5E1]">
            1. {language === "bn" ? "বয়স গ্রুপ" : "Age Group"}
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
                    ? "border-[#22A84E] bg-[#22A84E]/20 text-[#4ADE80]"
                    : "border-[#32363F] bg-[#1F2228] text-[#E5E7EB]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#CBD5E1]">
            2. {language === "bn" ? "বর্তমান রেটিং" : "Current Skill"}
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
                    ? "border-[#22A84E] bg-[#22A84E]/20 text-[#4ADE80]"
                    : "border-[#32363F] bg-[#1F2228] text-[#E5E7EB]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#CBD5E1]">
            3. {language === "bn" ? "আপনার মূল লক্ষ্য" : "Your Main Goal"}
          </label>
          <div className="grid grid-cols-1 gap-2">
            {["Win Gambits Fast", "Stop Blundering", "Endgame Mastery"].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGoal(g)}
                className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold ${
                  goal === g
                    ? "border-[#22A84E] bg-[#22A84E]/20 text-[#4ADE80]"
                    : "border-[#32363F] bg-[#1F2228] text-[#E5E7EB]"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
        >
          <span>{language === "bn" ? "সম্পন্ন করুন" : "Complete Setup"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
