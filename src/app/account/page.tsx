"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Camera,
  ChevronRight,
  LogOut,
  MessageSquarePlus,
  Receipt,
  SlidersHorizontal,
  User,
} from "lucide-react";
import { BoardSettingsModal } from "@/components/chess/BoardSettingsModal";
import { useAcademyStore, useAuth } from "@/lib/store";
import type { SkillLevel } from "@/types/academy";

const RATING_PILLS: Array<{ value: SkillLevel; label: string }> = [
  { value: "casual-under-800", label: "Beginner <1000" },
  { value: "club-800-1400", label: "Club Player 1000-1500" },
  { value: "tournament-1400-plus", label: "Advanced 1500+" },
];

export default function AccountPage() {
  const { user, signOut, updateUserProfile } = useAuth();
  const { quizProfile, saveQuizProfile, language, setLanguage, showToast } =
    useAcademyStore();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const currentSkill = quizProfile?.skillLevel || "casual-under-800";

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        try {
          await updateUserProfile({ avatarUrl: reader.result });
          showToast({
            type: "success",
            title: language === "bn" ? "প্রোফাইল ছবি আপডেট হয়েছে" : "Profile photo updated",
          });
        } catch {
          showToast({ type: "error", title: "Could not save photo" });
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSkill = (skill: SkillLevel) => {
    saveQuizProfile({
      ageGroup: quizProfile?.ageGroup || "19-25",
      skillLevel: skill,
      completedAt: new Date().toISOString(),
    });
    showToast({
      type: "success",
      title: language === "bn" ? "লেভেল আপডেট হয়েছে" : "Level Updated",
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      {/* Minimalist User Header */}
      <div className="chess-panel rounded-xl p-5">
        <div className="flex items-center gap-3.5">
          <label className="relative flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#15803D] text-white">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-6 w-6" />
            )}
            {user && (
              <>
                <span className="absolute inset-x-0 bottom-0 flex h-5 items-center justify-center bg-black/50">
                  <Camera className="h-3 w-3 text-white" />
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </>
            )}
          </label>
          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-lg font-extrabold text-white">
              {user ? user.name : language === "bn" ? "গেস্ট প্লেয়ার" : "Guest Player"}
            </h1>
            <p className="truncate text-xs text-[#9CA3AF]">
              {user ? user.email : "Sign in to sync your purchases"}
            </p>
          </div>
          {!user && (
            <Link
              href="/login"
              className="btn-chess-primary inline-flex h-10 items-center rounded-lg px-4 text-xs font-extrabold"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Editable Chess Rating Pill Selector */}
        <div className="mt-4 border-t border-[#32363F] pt-4">
          <p className="mb-2 text-xs font-bold text-white">
            {language === "bn" ? "আপনার চেস লেভেল" : "Chess Rating Level"}
          </p>
          <div className="flex flex-wrap gap-2">
            {RATING_PILLS.map((pill) => {
              const active = currentSkill === pill.value;
              return (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => handleSelectSkill(pill.value)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                    active
                      ? "bg-[#F59E0B]/20 text-[#FBBF24] ring-1 ring-[#F59E0B]"
                      : "border border-[#32363F] bg-[#1F2228] text-[#9CA3AF]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Language Toggle */}
      <div className="chess-panel flex items-center justify-between rounded-xl px-4 py-3">
        <span className="text-sm font-bold text-white">
          {language === "bn" ? "ভাষা (Language)" : "Language"}
        </span>
        <div className="inline-flex rounded-lg border border-[#32363F] bg-[#1F2228] p-0.5">
          <button
            type="button"
            onClick={() => setLanguage("en")}
            className={`rounded-md px-3 py-1 text-xs font-bold ${
              language === "en" ? "bg-[#22A84E] text-white" : "text-[#9CA3AF]"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLanguage("bn")}
            className={`rounded-md px-3 py-1 text-xs font-bold ${
              language === "bn" ? "bg-[#22A84E] text-white" : "text-[#9CA3AF]"
            }`}
          >
            বাংলা
          </button>
        </div>
      </div>

      {/* Clean Action List */}
      <div className="chess-panel divide-y divide-[#32363F] overflow-hidden rounded-xl">
        <Link
          href="/library"
          className="flex min-h-[52px] items-center justify-between px-4 text-sm font-semibold text-white hover:bg-[#2C3038]"
        >
          <span className="flex items-center gap-3">
            <Receipt className="h-4 w-4 text-[#9CA3AF]" />
            Purchase History & Receipts
          </span>
          <ChevronRight className="h-4 w-4 text-[#9CA3AF]" />
        </Link>

        <Link
          href="/library"
          className="flex min-h-[52px] items-center justify-between px-4 text-sm font-semibold text-white hover:bg-[#2C3038]"
        >
          <span className="flex items-center gap-3">
            <BookOpen className="h-4 w-4 text-[#9CA3AF]" />
            Saved Free Guides
          </span>
          <ChevronRight className="h-4 w-4 text-[#9CA3AF]" />
        </Link>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex min-h-[52px] w-full items-center justify-between px-4 text-left text-sm font-semibold text-white hover:bg-[#2C3038]"
        >
          <span className="flex items-center gap-3">
            <SlidersHorizontal className="h-4 w-4 text-[#9CA3AF]" />
            Board, Pieces & Sound Theme
          </span>
          <ChevronRight className="h-4 w-4 text-[#9CA3AF]" />
        </button>

        <Link
          href="/coach"
          className="flex min-h-[52px] items-center justify-between px-4 text-sm font-semibold text-white hover:bg-[#2C3038]"
        >
          <span className="flex items-center gap-3">
            <MessageSquarePlus className="h-4 w-4 text-[#9CA3AF]" />
            Play With Teacher / Practice
          </span>
          <ChevronRight className="h-4 w-4 text-[#9CA3AF]" />
        </Link>

        {user && (
          <button
            type="button"
            onClick={() => signOut()}
            className="flex min-h-[52px] w-full items-center justify-between px-4 text-left text-sm font-bold text-[#F87171] hover:bg-[#7F1D1D]/30"
          >
            <span className="flex items-center gap-3">
              <LogOut className="h-4 w-4" />
              Logout
            </span>
          </button>
        )}
      </div>

      <BoardSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
