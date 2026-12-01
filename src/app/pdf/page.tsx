"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { FREE_MINI_PDF, PDF_PLAYBOOKS } from "@/data/catalog";
import { useAcademyStore } from "@/lib/store";

export default function PdfCatalogPage() {
  const { language, isUnlocked } = useAcademyStore();

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="border-b border-[#32363F] pb-5">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
          {language === "bn" ? "গ্যাম্বিট PDF প্লেবুক" : "Gambit PDF Playbooks"}
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-[#9CA3AF]">
          {language === "bn"
            ? "প্রতিটি ট্র্যাপ, অ্যারো ডায়াগ্রাম ও PGN ফাইল একসাথে।"
            : "Arrow-mapped trap guides and PGN files."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {PDF_PLAYBOOKS.map((pdf) => {
          const unlocked = isUnlocked(pdf.id);
          return (
            <div
              key={pdf.id}
              className="chess-panel flex flex-col justify-between overflow-hidden rounded-2xl p-4 sm:p-5"
            >
              <div>
                <div className="mb-3 flex items-center justify-between text-xs font-bold text-[#9CA3AF]">
                  <span className="rounded-md bg-[#F59E0B]/20 px-2 py-0.5 text-[#FBBF24]">
                    {pdf.badge}
                  </span>
                  <span className="font-mono-code">{pdf.pageCount}p</span>
                </div>

                <EditorialBoard
                  id={`catalog-${pdf.slug}`}
                  fen={pdf.coverFen}
                  orientation={pdf.coverOrientation}
                  arrows={pdf.coverArrows}
                  hideNotation
                />

                <h2 className="font-display mt-4 text-lg font-extrabold text-white">
                  {pdf.title[language]}
                </h2>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  {pdf.tagline[language]}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#32363F] pt-4">
                {unlocked ? (
                  <Link
                    href="/library"
                    className="btn-chess-dark flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-extrabold"
                  >
                    <Download className="h-4 w-4 text-[#4ADE80]" />
                    {language === "bn" ? "ভল্টে দেখুন" : "Open Vault"}
                  </Link>
                ) : (
                  <>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-code text-2xl font-extrabold text-white">
                        ₹{pdf.priceInr}
                      </span>
                      <span className="font-mono-code text-xs text-[#6B7280] line-through">
                        ₹{pdf.originalPriceInr}
                      </span>
                      <span className="rounded-full bg-[#22A84E]/20 px-2 py-0.5 text-[10px] font-bold text-[#4ADE80]">
                        Save 75%
                      </span>
                    </div>
                    <Link
                      href={`/pdf/${pdf.slug}`}
                      className="btn-chess-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold"
                    >
                      <span>{language === "bn" ? "দেখুন" : "View"}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="chess-panel flex flex-col items-start justify-between gap-3 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-[#22A84E]/20 px-3 py-1 font-mono-code text-xs font-extrabold text-[#4ADE80]">
            FREE · ₹0
          </span>
          <h3 className="font-display text-base font-extrabold text-white">
            {FREE_MINI_PDF.title[language]}
          </h3>
        </div>
        <Link
          href={`/pdf/${FREE_MINI_PDF.slug}`}
          className="btn-chess-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-extrabold"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{language === "bn" ? "ফ্রি ডাউনলোড" : "Grab Free PDF"}</span>
        </Link>
      </div>
    </div>
  );
}
