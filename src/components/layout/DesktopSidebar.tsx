"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  ChevronDown,
  Crown,
  Flame,
  FolderDown,
  Gem,
  Globe,
  GraduationCap,
  Mail,
  Search,
  Settings,
  Swords,
  User,
  Users,
} from "lucide-react";
import { useAcademyStore, useAuth } from "@/lib/store";

type FlyoutKey = "gambits" | "drills" | "coach" | "pdfs" | "more" | null;

export function DesktopSidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { language, setLanguage, boardSettings, practiceStreak } =
    useAcademyStore();
  const [activeFlyout, setActiveFlyout] = useState<FlyoutKey>(null);

  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/biplab") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/12345")
  ) {
    return null;
  }

  return (
    <aside
      onMouseLeave={() => setActiveFlyout(null)}
      className="hidden md:sticky md:top-0 md:z-40 md:flex md:h-screen md:w-52 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-[#34322E] md:bg-[#262421] md:px-3 md:py-4 md:text-[#E5E5E3]"
    >
      <div className="space-y-3">
        {/* Top Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-[#34322E]"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#81B64C] shadow-sm">
            <img
              src={`/chess-assets/pieces/${boardSettings.pieceSet}/wn.png`}
              alt="Chess Gambit"
              className="h-5 w-5 object-contain"
            />
          </div>
          <span className="font-display truncate text-[16px] font-black tracking-tight text-white">
            Chess Gambit
          </span>
        </Link>

        {/* Main Navigation with Chess.com-style Right Flyout Popovers */}
        <nav aria-label="Sidebar" className="space-y-1">
          {/* 1. Gambits */}
          <div
            className="relative"
            onMouseEnter={() => setActiveFlyout("gambits")}
          >
            <Link
              href="/"
              onClick={() => setActiveFlyout(null)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition-colors ${
                pathname === "/" || activeFlyout === "gambits"
                  ? "bg-[#34322E] text-white"
                  : "text-[#C6C5C3] hover:bg-[#2E2C29] hover:text-white"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden="true">♟️</span>
              <span>{language === "bn" ? "গ্যাম্বিটস" : "Gambits"}</span>
            </Link>

            {activeFlyout === "gambits" && (
              <div className="absolute left-full top-0 z-50 ml-1 w-56 rounded-xl border border-[#3C3A36] bg-[#1F1D1A] p-2 shadow-2xl">
                <Link
                  href="/"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-white hover:bg-[#262A32]"
                >
                  <Crown className="h-4 w-4 text-[#22A84E]" />
                  <span>All Gambits Hub</span>
                </Link>
                <Link
                  href="/pdf/stafford-gambit-traps"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <Swords className="h-4 w-4 text-[#4ADE80]" />
                  <span>Stafford Gambit</span>
                </Link>
                <Link
                  href="/pdf/lasker-trap-guide"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <BookOpen className="h-4 w-4 text-[#F59E0B]" />
                  <span>Albin Lasker Trap</span>
                </Link>
                <Link
                  href="/practice/fried-liver-attack"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <Flame className="h-4 w-4 text-[#EF4444]" />
                  <span>Fried Liver Attack</span>
                </Link>
              </div>
            )}
          </div>

          {/* 2. Drills */}
          <div
            className="relative"
            onMouseEnter={() => setActiveFlyout("drills")}
          >
            <Link
              href="/practice"
              onClick={() => setActiveFlyout(null)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition-colors ${
                pathname.startsWith("/practice") || activeFlyout === "drills"
                  ? "bg-[#34322E] text-white"
                  : "text-[#C6C5C3] hover:bg-[#2E2C29] hover:text-white"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden="true">🧩</span>
              <span>{language === "bn" ? "ড্রিলস" : "Drills"}</span>
            </Link>

            {activeFlyout === "drills" && (
              <div className="absolute left-full top-0 z-50 ml-1 w-56 rounded-xl border border-[#3C3A36] bg-[#1F1D1A] p-2 shadow-2xl">
                <Link
                  href="/practice"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-white hover:bg-[#262A32]"
                >
                  <Swords className="h-4 w-4 text-[#F59E0B]" />
                  <span>All Practice Drills</span>
                </Link>
                <Link
                  href="/practice/stafford-8-move-mate"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <Flame className="h-4 w-4 text-[#4ADE80]" />
                  <span>Stafford 8-Move Mate</span>
                </Link>
                <Link
                  href="/practice/lasker-underpromotion-trap"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <Crown className="h-4 w-4 text-[#38BDF8]" />
                  <span>Lasker Knight Trap</span>
                </Link>
              </div>
            )}
          </div>

          {/* 3. Play Coach */}
          <div
            className="relative"
            onMouseEnter={() => setActiveFlyout("coach")}
          >
            <Link
              href="/coach"
              onClick={() => setActiveFlyout(null)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition-colors ${
                pathname.startsWith("/coach") || activeFlyout === "coach"
                  ? "bg-[#34322E] text-white"
                  : "text-[#C6C5C3] hover:bg-[#2E2C29] hover:text-white"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden="true">🎓</span>
              <span>{language === "bn" ? "প্লে কোচ" : "Play Coach"}</span>
            </Link>

            {activeFlyout === "coach" && (
              <div className="absolute left-full top-0 z-50 ml-1 w-56 rounded-xl border border-[#2F333B] bg-[#16181C] p-2 shadow-2xl">
                <Link
                  href="/coach"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-white hover:bg-[#262A32]"
                >
                  <GraduationCap className="h-4 w-4 text-[#38BDF8]" />
                  <span>Play vs Coach Biplob</span>
                </Link>
                <Link
                  href="/learn/lasker-trap-guide"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <BookOpen className="h-4 w-4 text-[#4ADE80]" />
                  <span>Interactive Lessons</span>
                </Link>
              </div>
            )}
          </div>

          {/* 4. Buy PDFs */}
          <div
            className="relative"
            onMouseEnter={() => setActiveFlyout("pdfs")}
          >
            <Link
              href="/pdf"
              onClick={() => setActiveFlyout(null)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition-colors ${
                pathname.startsWith("/pdf") || activeFlyout === "pdfs"
                  ? "bg-[#34322E] text-white"
                  : "text-[#C6C5C3] hover:bg-[#2E2C29] hover:text-white"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden="true">📘</span>
              <span>{language === "bn" ? "PDF কিনুন" : "Buy PDFs"}</span>
            </Link>

            {activeFlyout === "pdfs" && (
              <div className="absolute left-full top-0 z-50 ml-1 w-56 rounded-xl border border-[#3C3A36] bg-[#1F1D1A] p-2 shadow-2xl">
                <Link
                  href="/pdf"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-white hover:bg-[#262A32]"
                >
                  <BookOpen className="h-4 w-4 text-[#A78BFA]" />
                  <span>All ₹49 Playbooks</span>
                </Link>
                <Link
                  href="/pdf/stafford-gambit-traps"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#4ADE80] hover:bg-[#262A32]"
                >
                  <Gem className="h-4 w-4" />
                  <span>Free Sample PDF</span>
                </Link>
                <Link
                  href="/library"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <FolderDown className="h-4 w-4 text-[#F59E0B]" />
                  <span>My Downloaded PDFs</span>
                </Link>
              </div>
            )}
          </div>

          {/* 5. More */}
          <div
            className="relative"
            onMouseEnter={() => setActiveFlyout("more")}
          >
            <button
              type="button"
              onClick={() =>
                setActiveFlyout((prev) => (prev === "more" ? null : "more"))
              }
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition-colors ${
                activeFlyout === "more"
                  ? "bg-[#34322E] text-white"
                  : "text-[#C6C5C3] hover:bg-[#2E2C29] hover:text-white"
              }`}
            >
              <ChevronDown className="h-5 w-5 shrink-0 text-[#989795]" />
              <span>{language === "bn" ? "আরও" : "More"}</span>
            </button>

            {activeFlyout === "more" && (
              <div className="absolute left-full top-0 z-50 ml-1 w-56 rounded-xl border border-[#3C3A36] bg-[#1F1D1A] p-2 shadow-2xl">
                <Link
                  href="/library"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-white hover:bg-[#262A32]"
                >
                  <FolderDown className="h-4 w-4 text-[#22A84E]" />
                  <span>My Library</span>
                </Link>
                <Link
                  href="/account"
                  onClick={() => setActiveFlyout(null)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <User className="h-4 w-4 text-[#38BDF8]" />
                  <span>Account & Stats</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setLanguage(language === "en" ? "bn" : "en");
                    setActiveFlyout(null);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-bold text-[#E5E7EB] hover:bg-[#262A32]"
                >
                  <Globe className="h-4 w-4 text-[#F59E0B]" />
                  <span>{language === "en" ? "বাংলা ভাষা" : "English"}</span>
                </button>
              </div>
            )}
          </div>

          {/* 6. Get 75% Off ₹49 Offer */}
          <Link
            href="/pdf"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-extrabold text-[#38BDF8] transition hover:bg-[#23262D]"
          >
            <Gem className="h-5 w-5 shrink-0 text-[#38BDF8]" />
            <span>{language === "bn" ? "৭৫% ছাড় ₹৪৯" : "Get 75% Off"}</span>
          </Link>
        </nav>
      </div>

      {/* Bottom Utility Section */}
      <div className="space-y-1.5 border-t border-[#2B2E35] pt-3">
        <Link
          href="/pdf"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#9CA3AF] hover:bg-[#23262D] hover:text-white"
        >
          <Search className="h-4 w-4" />
          <span>{language === "bn" ? "খুঁজুন" : "Search"}</span>
        </Link>

        <Link
          href={user ? "/account" : "/login"}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-bold text-white transition hover:bg-[#25282E]"
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#22A84E] text-[11px] font-extrabold text-white">
            {user ? (
              user.name.charAt(0).toUpperCase()
            ) : (
              <User className="h-3.5 w-3.5" />
            )}
          </div>
          <span className="truncate">
            {user ? user.name : language === "bn" ? "সাইন ইন" : "Sign In"}
          </span>
        </Link>

        <div className="flex items-center justify-between px-1 pt-1 text-[#9CA3AF]">
          <Link
            href="/coach"
            className="rounded-lg p-2 hover:bg-[#23262D] hover:text-white"
            title="Play Teacher"
          >
            <Users className="h-4 w-4" />
          </Link>
          <Link
            href="/library"
            className="rounded-lg p-2 hover:bg-[#23262D] hover:text-white"
            title="My PDFs & Library"
          >
            <Mail className="h-4 w-4" />
          </Link>
          <Link
            href="/practice"
            className="relative rounded-lg p-2 hover:bg-[#23262D] hover:text-white"
            title={`Drills · ${Math.max(1, practiceStreak)} Day Streak`}
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-[#EF4444]" />
          </Link>
          <Link
            href="/account"
            className="rounded-lg p-2 hover:bg-[#23262D] hover:text-white"
            title="Account & Settings"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
