"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FolderDown, GraduationCap, Swords, User } from "lucide-react";
import { useAcademyStore } from "@/lib/store";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { language } = useAcademyStore();

  if (pathname.startsWith("/biplab") || pathname.startsWith("/admin")) return null;

  const tabs = [
    {
      href: "/",
      label: language === "bn" ? "হোম" : "Home",
      icon: BookOpen,
    },
    {
      href: "/coach",
      label: language === "bn" ? "টিচার" : "Teacher",
      icon: GraduationCap,
    },
    {
      href: "/practice",
      label: language === "bn" ? "ড্রিল" : "Drills",
      icon: Swords,
    },
    {
      href: "/library",
      label: language === "bn" ? "আমার PDF" : "My PDFs",
      icon: FolderDown,
    },
    {
      href: "/account",
      label: language === "bn" ? "অ্যাকাউন্ট" : "Account",
      icon: User,
    },
  ];

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#2B2E35] bg-[#1A1C20]/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1 py-1.5">
        {tabs.map((tab) => {
          const active =
            tab.href === "/"
              ? pathname === "/"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition-colors ${
                active
                  ? "text-[#22A84E]"
                  : "text-[#9CA3AF] hover:text-white"
              }`}
            >
              <div
                className={`flex h-7 w-10 items-center justify-center rounded-lg ${
                  active ? "bg-[#22A84E]/15 text-[#22A84E]" : ""
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
