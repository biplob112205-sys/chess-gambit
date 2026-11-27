"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FolderDown,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  SlidersHorizontal,
  Swords,
  X,
} from "lucide-react";
import { BoardSettingsModal } from "@/components/chess/BoardSettingsModal";
import { useAcademyStore, useAuth } from "@/lib/store";

export function Navbar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { language, setLanguage, boardSettings } = useAcademyStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const navItems = [
    {
      href: "/dashboard",
      label: language === "bn" ? "একাডেমি" : "Academy",
      icon: LayoutDashboard,
    },
    {
      href: "/practice",
      label: language === "bn" ? "ড্রিলস" : "Drills",
      icon: Swords,
    },
    {
      href: "/coach",
      label: language === "bn" ? "টিচার ম্যাচ" : "Play Teacher",
      icon: GraduationCap,
    },
    {
      href: "/pdf",
      label: language === "bn" ? "প্লেবুক" : "Playbooks",
      icon: BookOpen,
    },
    {
      href: "/library",
      label: language === "bn" ? "ভল্ট" : "Vault",
      icon: FolderDown,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E5E2DA] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 text-[#181715] focus:outline-none"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F766E] sm:h-9 sm:w-9">
              <img
                src={`/chess-assets/pieces/${boardSettings.pieceSet}/wn.png`}
                alt="Chess Gambit Academy"
                className="h-5 w-5 object-contain sm:h-6 sm:w-6"
              />
            </div>

            <span className="font-display truncate text-sm font-bold tracking-tight text-[#181715] sm:text-base">
              Chess Gambit
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#181715] text-white"
                      : "text-[#4A4741] hover:bg-[#F7F6F2] hover:text-[#181715]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Board and sound settings"
              className="hidden h-9 items-center gap-2 rounded-xl border border-[#E5E2DA] bg-white px-2.5 text-xs font-bold text-[#181715] hover:border-[#181715] lg:inline-flex"
            >
              <span
                className="h-4 w-4 shrink-0 rounded border border-[#181715]/30 bg-cover bg-center"
                style={{
                  backgroundImage: `url(/chess-assets/boards/${boardSettings.boardTheme}.png)`,
                }}
              />
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>{language === "bn" ? "থিম" : "Theme"}</span>
            </button>

            <div
              className="hidden rounded-xl border border-[#E5E2DA] bg-white p-0.5 lg:inline-flex"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-colors ${
                  language === "en"
                    ? "bg-[#0F766E] text-white"
                    : "text-[#4A4741] hover:text-[#181715]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage("bn")}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-colors ${
                  language === "bn"
                    ? "bg-[#0F766E] text-white"
                    : "text-[#4A4741] hover:text-[#181715]"
                }`}
              >
                বাংলা
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/dashboard"
                  className="max-w-[96px] truncate rounded-xl border border-[#E5E2DA] bg-white px-2.5 py-1.5 text-xs font-bold text-[#181715] hover:border-[#181715] sm:max-w-[120px]"
                >
                  {user.name}
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  aria-label="Sign out"
                  className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[#E5E2DA] bg-white text-[#4A4741] hover:border-[#181715] hover:text-[#181715] lg:inline-flex"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="btn-chess-primary inline-flex h-8.5 items-center rounded-xl px-3 text-[11px] font-bold text-white sm:h-9 sm:px-3.5 sm:text-xs"
              >
                {language === "bn" ? "শুরু করুন" : "Start Free"}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E2DA] bg-white text-[#181715] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#E5E2DA] bg-[#FAF8F3] px-4 py-4 lg:hidden">
            <div className="space-y-1">
              {navItems.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                      active ? "bg-[#181715] text-white" : "text-[#181715] hover:bg-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5E2DA] pt-3">
              <div className="inline-flex rounded-xl border border-[#E5E2DA] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    language === "en" ? "bg-[#0F766E] text-white" : "text-[#4A4741]"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("bn")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    language === "bn" ? "bg-[#0F766E] text-white" : "text-[#4A4741]"
                  }`}
                >
                  বাংলা
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setSettingsOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E5E2DA] bg-white px-3 py-2 text-xs font-bold text-[#181715]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>{language === "bn" ? "থিম সেটিংস" : "Board Theme"}</span>
              </button>
            </div>

            {user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  signOut();
                }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] py-2.5 text-xs font-bold text-[#B91C1C]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{language === "bn" ? "লগ আউট" : "Sign Out"}</span>
              </button>
            )}
          </div>
        )}
      </header>

      <BoardSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}
