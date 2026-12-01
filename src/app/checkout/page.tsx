"use client";

import React from "react";
import Link from "next/link";
import { CheckoutPanel } from "@/components/checkout/CheckoutModal";
import { PDF_PLAYBOOKS } from "@/data/catalog";
import { useAcademyStore, useAuth } from "@/lib/store";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { pendingCheckoutItem, language } = useAcademyStore();
  const fallbackPdf = PDF_PLAYBOOKS[0];

  const item = pendingCheckoutItem || {
    id: fallbackPdf.id,
    type: "pdf" as const,
    slug: fallbackPdf.slug,
    title: fallbackPdf.title[language],
    priceInr: fallbackPdf.priceInr,
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="chess-panel rounded-2xl p-5 sm:p-6">
        <h1 className="font-display mb-4 text-xl font-extrabold text-white">
          {language === "bn" ? "UPI চেকআউট" : "UPI Checkout"}
        </h1>
        {!user ? (
          <div className="space-y-3 text-center">
            <p className="text-xs text-[#9CA3AF]">
              {language === "bn"
                ? "পেমেন্ট করতে আগে লগইন করুন।"
                : "Please sign in before completing payment."}
            </p>
            <Link
              href="/login"
              className="btn-chess-primary inline-flex h-10 items-center rounded-xl px-5 text-xs font-bold text-white"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <CheckoutPanel item={item} />
        )}
      </div>
    </div>
  );
}
