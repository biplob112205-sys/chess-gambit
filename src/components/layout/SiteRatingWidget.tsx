"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Star, X } from "lucide-react";
import { useAcademyStore } from "@/lib/store";

const RATING_SESSION_KEY = "cga_rating_prompted_v1";

export function triggerPostMatchRatingPrompt() {
  if (typeof window === "undefined") return;
  try {
    if (sessionStorage.getItem(RATING_SESSION_KEY)) return;
    sessionStorage.setItem(RATING_SESSION_KEY, "1");
    window.dispatchEvent(new CustomEvent("cga:open-rating"));
  } catch {
    // ignore
  }
}

export function SiteRatingWidget() {
  const { language, showToast } = useAcademyStore();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("cga:open-rating", handler);
    return () => window.removeEventListener("cga:open-rating", handler);
  }, []);

  const handleClose = () => {
    try {
      sessionStorage.setItem(RATING_SESSION_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
          page: typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      });
      if (!res.ok) {
        throw new Error("Could not submit rating.");
      }
      setSubmitted(true);
      showToast({
        type: "success",
        title: language === "bn" ? "ধন্যবাদ!" : "Thank You!",
        message:
          language === "bn"
            ? "আপনার মতামত সেভ হয়েছে।"
            : "Your feedback has been saved.",
      });
      window.setTimeout(() => {
        setOpen(false);
        setSubmitted(false);
        setComment("");
      }, 1500);
    } catch {
      showToast({
        type: "error",
        title: language === "bn" ? "ত্রুটি" : "Error",
        message: "Failed to save rating.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#32363F] bg-[#25282E] p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4ADE80]">
              {language === "bn" ? "ফিডব্যাক" : "Quick Feedback"}
            </p>
            <h3 className="font-display mt-0.5 text-lg font-extrabold text-white">
              {language === "bn"
                ? "ম্যাচ/ড্রিলটি কেমন লাগল?"
                : "How was your match?"}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close rating modal"
            className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#32363F] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-5 flex flex-col items-center gap-2 rounded-xl border border-[#22A84E]/40 bg-[#22A84E]/15 p-6 text-center">
            <CheckCircle2 className="h-8 w-8 text-[#4ADE80]" />
            <p className="text-sm font-bold text-[#4ADE80]">
              {language === "bn" ? "আপনার রেটিংয়ের জন্য ধন্যবাদ!" : "Thank you!"}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[#32363F] bg-[#1F2228] py-3">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  className="p-1 transition-transform hover:scale-110"
                  aria-label={`Rate ${value} stars`}
                >
                  <Star
                    className={`h-7 w-7 ${
                      value <= rating
                        ? "fill-[#D97706] text-[#D97706]"
                        : "text-[#D1C9BA]"
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                language === "bn"
                  ? "আপনার মতামত লিখুন (ঐচ্ছিক)..."
                  : "Share your thoughts (optional)..."
              }
              className="w-full rounded-xl border border-[#E5E2DA] bg-white px-3 py-2 text-xs text-[#181715] focus:border-[#0F766E] focus:outline-none"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="h-11 flex-1 rounded-xl border border-[#E5E2DA] bg-white text-xs font-bold text-[#4A4741]"
              >
                {language === "bn" ? "পরে দেব" : "Later"}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-chess-primary h-11 flex-1 rounded-xl text-xs font-bold text-white disabled:opacity-60"
              >
                {submitting
                  ? language === "bn"
                    ? "পাঠানো হচ্ছে..."
                    : "Submitting..."
                  : language === "bn"
                    ? "রেটিং পাঠান"
                    : "Submit"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
