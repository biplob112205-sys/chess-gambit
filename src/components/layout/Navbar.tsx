"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderDown } from "lucide-react";
import { useAcademyStore, useAuth } from "@/lib/store";

export function Navbar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { language, boardSettings } = useAcademyStore();

  const desktopLinks = [
    { href: "/", label: language === "bn" ? "স্টোর" : "Store" },
    { href: "/practice", label: language === "bn" ? "ফ্রি জোন" : "Free Zone" },
    { href: "/coach", label: language === "bn" ? "টিচার ম্যাচ" : "Play Teacher" },
    { href: "/library", label: language === "bn" ? "আমার PDF" : "My PDFs" },
    { href: "/account", label: language === "bn" ? "অ্যাকাউন্ট" : "Account" },
  ];

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2 text-[#111827] focus:outline-none"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#15803D]">
            <img
              src={`/chess-assets/pieces/${boardSettings.pieceSet}/wn.png`}
              alt="Chess Gambit"
              className="h-5 w-5 object-contain"
            />
          </div>
          <span className="font-display truncate text-base font-bold tracking-tight text-[#0F172A]">
            Chess Gambit
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {desktopLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#15803D] text-white"
                    : "text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/library"
            aria-label="My Library"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0F172A] hover:border-[#15803D]"
          >
            <FolderDown className="h-4 w-4 text-[#15803D]" />
            <span className="hidden sm:inline">
              {language === "bn" ? "লাইব্রেরি" : "My Library"}
            </span>
          </Link>

          {user ? (
            <Link
              href="/account"
              className="inline-flex h-9 max-w-[100px] items-center truncate rounded-lg bg-[#15803D] px-3 text-xs font-bold text-white"
            >
              {user.name}
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-lg bg-[#15803D] px-3.5 text-xs font-bold text-white hover:bg-[#166534]"
            >
              {language === "bn" ? "লগইন" : "Login"}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
