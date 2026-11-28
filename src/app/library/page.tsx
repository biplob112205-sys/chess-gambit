"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Download, Eye, Lock, Swords, X } from "lucide-react";
import { FREE_MINI_PDF, PDF_PLAYBOOKS } from "@/data/catalog";
import { getAuthToken } from "@/lib/auth-adapter";
import type { PaymentOrder } from "@/lib/orders-server";
import { useAcademyStore, useAuth } from "@/lib/store";
import type { PdfPlaybook } from "@/types/academy";

export default function LibraryVaultPage() {
  const { language, isUnlocked, unlockProduct } = useAcademyStore();
  const { user } = useAuth();
  const [tab, setTab] = useState<"purchased" | "free">("purchased");
  const [readerPdf, setReaderPdf] = useState<PdfPlaybook | null>(null);

  useEffect(() => {
    const uid = user?.id;
    const token = getAuthToken();
    if (!uid || !token) return;
    fetch(`/api/orders?userId=${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { orders?: PaymentOrder[] } | null) => {
        if (!data?.orders) return;
        for (const o of data.orders) {
          if (o.status === "approved") unlockProduct(o.itemId);
        }
      })
      .catch(() => {});
  }, [unlockProduct, user?.id]);

  const token = getAuthToken();
  const getPdfUrl = (pdf: PdfPlaybook) =>
    pdf.isFreeDemo
      ? pdf.pdfDownloadUrl
      : `${pdf.pdfDownloadUrl}&token=${encodeURIComponent(token)}`;

  const purchasedItems = PDF_PLAYBOOKS.filter((p) => isUnlocked(p.id));
  const lockedItems = PDF_PLAYBOOKS.filter((p) => !isUnlocked(p.id));
  const freeItems = [FREE_MINI_PDF];

  const activeItems = tab === "purchased" ? purchasedItems : freeItems;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#111827] sm:text-3xl">
          {language === "bn" ? "আমার লাইব্রেরি" : "My Library"}
        </h1>
        <p className="mt-1 text-xs text-[#6B7280]">
          {language === "bn"
            ? "আপনার কেনা ও ফ্রি গাইডগুলো যেকোনো সময় পড়ুন বা ডাউনলোড করুন।"
            : "Read online or download your PDFs anytime."}
        </p>
      </div>

      {/* Clean Filter Tabs */}
      <div className="grid grid-cols-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab("purchased")}
          className={`h-10 rounded-lg transition-colors ${
            tab === "purchased" ? "bg-[#0F0F0F] text-white" : "text-[#6B7280]"
          }`}
        >
          Purchased ({purchasedItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("free")}
          className={`h-10 rounded-lg transition-colors ${
            tab === "free" ? "bg-[#0F0F0F] text-white" : "text-[#6B7280]"
          }`}
        >
          Free Downloads ({freeItems.length})
        </button>
      </div>

      {/* Owned / Free Item Cards */}
      <div className="space-y-3">
        {activeItems.length === 0 ? (
          <div className="chess-panel rounded-xl p-6 text-center">
            <BookOpen className="mx-auto h-7 w-7 text-[#6B7280]" />
            <p className="mt-2 text-sm font-semibold text-[#111827]">
              {language === "bn"
                ? "এখনও কোনো PDF কেনা হয়নি।"
                : "No purchased PDFs yet."}
            </p>
            <Link
              href="/"
              className="btn-chess-primary mt-4 inline-flex h-11 items-center gap-2 rounded-xl px-5 text-xs font-bold"
            >
              <span>Browse ₹49 Gambits</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          activeItems.map((pdf) => (
            <div key={pdf.id} className="chess-panel space-y-3 rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                    <CheckCircle2 className="h-3 w-3" />
                    Unlocked
                  </span>
                  <h2 className="font-display mt-1.5 text-base font-bold text-[#111827]">
                    {pdf.title[language]}
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    {pdf.pageCount} Pages • {pdf.fileSizeLabel}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setReaderPdf(pdf)}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-[#0F172A] hover:border-[#15803D]"
                >
                  <Eye className="h-4 w-4" />
                  <span>Read Online</span>
                </button>
                <a
                  href={getPdfUrl(pdf)}
                  download
                  className="btn-chess-primary flex h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-bold"
                >
                  <Download className="h-4 w-4" />
                  <span>Download PDF</span>
                </a>
                {pdf.linkedDrillSlug && (
                  <Link
                    href={`/practice/${pdf.linkedDrillSlug}`}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#15803D] bg-[#F0FDF4] text-xs font-bold text-[#15803D] hover:bg-[#DCFCE7]"
                  >
                    <Swords className="h-4 w-4" />
                    <span>Practice Moves</span>
                  </Link>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Locked Upsell Strip */}
      {lockedItems.length > 0 && (
        <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FEF3C7]/45 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold text-[#B45309]">
                Complete your repertoire
              </p>
              <p className="text-sm font-bold text-[#111827]">
                Bundle 3 Gambits for ₹119
              </p>
            </div>
            <Link
              href={`/pdf/${lockedItems[0].slug}`}
              className="btn-chess-primary inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold"
            >
              <Lock className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>Unlock More</span>
            </Link>
          </div>
        </div>
      )}

      {/* Mobile-Optimized PDF Reader Modal */}
      {readerPdf && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
          <div className="flex h-14 items-center justify-between border-b border-[#E5E7EB] px-4">
            <span className="truncate text-sm font-bold text-[#111827]">
              {readerPdf.title[language]}
            </span>
            <button
              type="button"
              onClick={() => setReaderPdf(null)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <iframe
            src={getPdfUrl(readerPdf)}
            title={readerPdf.title[language]}
            className="h-full w-full flex-1 bg-[#F8F9FA]"
          />
        </div>
      )}
    </div>
  );
}
