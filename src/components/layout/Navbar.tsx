"use client";

import React from "react";
import Link from "next/link";
import { FolderDown } from "lucide-react";
import { useAcademyStore, useAuth } from "@/lib/store";

export function Navbar() {
  const { user } = useAuth();
  const { language, boardSettings } = useAcademyStore();

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-[#2B2E35] bg-[#1A1C20]/95 backdrop-blur-md md:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2 text-white focus:outline-none"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22A84E]">
            <img
              src={`/chess-assets/pieces/${boardSettings.pieceSet}/wn.png`}
              alt="Chess Gambit"
              className="h-5 w-5 object-contain"
            />
          </div>
          <span className="font-display truncate text-base font-extrabold tracking-tight text-white">
            Chess Gambit
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/library"
            aria-label="My Library"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#32363F] bg-[#25282E] px-2.5 text-xs font-bold text-white"
          >
            <FolderDown className="h-4 w-4 text-[#22A84E]" />
            <span className="hidden sm:inline">
              {language === "bn" ? "লাইব্রেরি" : "My Library"}
            </span>
          </Link>

          {user ? (
            <Link
              href="/account"
              className="inline-flex h-9 max-w-[110px] items-center truncate rounded-lg bg-[#22A84E] px-3 text-xs font-extrabold text-white"
            >
              {user.name}
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-lg bg-[#22A84E] px-3.5 text-xs font-extrabold text-white"
            >
              {language === "bn" ? "লগইন" : "Login"}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
