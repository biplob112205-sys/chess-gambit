"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Download, FileText, LockOpen } from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { useAcademyStore, useAuth } from "@/lib/store";
import type { PdfPlaybook, UnlockableItem } from "@/types/academy";

export function PdfSalesView({ pdf }: { pdf: PdfPlaybook }) {
  const { user } = useAuth();
  const { language, isUnlocked } = useAcademyStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

  const unlocked = Boolean(pdf.isFreeDemo) || isUnlocked(pdf.id);

  const unlockItem: UnlockableItem = {
    id: pdf.id,
    type: "pdf",
    slug: pdf.slug,
    title: pdf.title[language],
    priceInr: pdf.priceInr,
  };

  const handlePurchaseClick = () => {
    if (!user) setAuthModalOpen(true);
    else setCheckoutModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <div className="flex items-center justify-between gap-2 text-xs text-[#4A4741]">
        <Link
          href="/pdf"
          className="inline-flex items-center gap-1.5 font-bold hover:text-[#181715]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {language === "bn" ? "সব প্লেবুক" : "All Playbooks"}
        </Link>
        <span className="font-mono-code font-bold">
          {pdf.pageCount}p · {pdf.fileSizeLabel}
        </span>
      </div>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="order-2 lg:order-1 lg:col-span-5">
          <div className="chess-panel rounded-2xl p-4">
            <EditorialBoard
              id={`sales-${pdf.slug}`}
              fen={pdf.coverFen}
              orientation={pdf.coverOrientation}
              arrows={pdf.coverArrows}
            />
          </div>
        </div>

        <div className="order-1 space-y-5 lg:order-2 lg:col-span-7">
          <h1 className="font-display text-2xl font-bold leading-tight text-[#181715] sm:text-4xl">
            {pdf.title[language]}
          </h1>
          <p className="text-sm leading-relaxed text-[#4A4741] sm:text-base">
            {pdf.tagline[language]}
          </p>

          <ul className="space-y-2 text-sm font-medium text-[#181715]">
            {pdf.whatsInside.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <span>{bullet[language]}</span>
              </li>
            ))}
          </ul>

          <div className="chess-panel rounded-2xl p-5">
            {unlocked ? (
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={pdf.pdfDownloadUrl}
                  download
                  className="btn-chess-primary flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white"
                >
                  <Download className="h-4 w-4" />
                  {language === "bn" ? "PDF ডাউনলোড" : "Download PDF"}
                </a>
                <a
                  href={pdf.pgnDownloadUrl}
                  download
                  className="flex h-12 items-center justify-center gap-2 rounded-xl border border-[#181715] bg-white px-5 text-sm font-bold text-[#181715]"
                >
                  <FileText className="h-4 w-4" />
                  Download PGN
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-bold text-[#706B61]">
                    {language === "bn" ? "এককালীন মূল্য" : "One-time price"}
                  </span>
                  <span className="rounded-full bg-[#0F766E] px-4 py-1 font-mono-code text-xl font-bold text-white">
                    ₹{pdf.priceInr}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePurchaseClick}
                  className="btn-chess-primary flex h-12 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white"
                >
                  <LockOpen className="h-4 w-4" />
                  <span>
                    {language === "bn"
                      ? `এখনই আনলক করুন — ₹${pdf.priceInr}`
                      : `Unlock Playbook — ₹${pdf.priceInr}`}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <AuthGateModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => setCheckoutModalOpen(true)}
      />

      <CheckoutModal
        open={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        item={unlockItem}
      />
    </div>
  );
}
