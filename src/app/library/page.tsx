"use client";

import React from "react";
import Link from "next/link";
import { Download, FileText, Lock } from "lucide-react";
import { FREE_MINI_PDF, PDF_PLAYBOOKS } from "@/data/catalog";
import { useAcademyStore } from "@/lib/store";

export default function LibraryVaultPage() {
  const { language, isUnlocked } = useAcademyStore();
  const allPdfs = [FREE_MINI_PDF, ...PDF_PLAYBOOKS];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="border-b border-[#E5E2DA] pb-5">
        <h1 className="font-display text-2xl font-bold text-[#181715] sm:text-3xl">
          {language === "bn" ? "PDF ও PGN ভল্ট" : "PDF & PGN Vault"}
        </h1>
        <p className="mt-1 text-xs text-[#706B61]">
          {language === "bn"
            ? "আপনার আনলক করা সব গাইড এখান থেকে ডাউনলোড করুন।"
            : "Download your unlocked playbooks and PGN study files."}
        </p>
      </div>

      <div className="space-y-3">
        {allPdfs.map((pdf) => {
          const unlocked = Boolean(pdf.isFreeDemo) || isUnlocked(pdf.id);
          return (
            <div
              key={pdf.id}
              className="chess-panel flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5"
            >
              <div>
                <h2 className="font-display text-base font-bold text-[#181715]">
                  {pdf.title[language]}
                </h2>
                <p className="mt-0.5 text-xs text-[#706B61]">
                  {pdf.pageCount} pages · {pdf.fileSizeLabel}
                </p>
              </div>

              {unlocked ? (
                <div className="flex flex-wrap gap-2">
                  <a
                    href={pdf.pdfDownloadUrl}
                    download
                    className="btn-chess-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </a>
                  <a
                    href={pdf.pgnDownloadUrl}
                    download
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#181715] bg-white px-4 text-xs font-bold text-[#181715]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    PGN
                  </a>
                </div>
              ) : (
                <Link
                  href={`/pdf/${pdf.slug}`}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DA] bg-[#FAF8F3] px-4 text-xs font-bold text-[#181715] hover:border-[#0F766E]"
                >
                  <Lock className="h-3.5 w-3.5 text-[#B45309]" />
                  <span>Unlock · ₹{pdf.priceInr}</span>
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
