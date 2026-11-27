"use client";

import React from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useAcademyStore } from "@/lib/store";

export function ToastBanner() {
  const { toast, dismissToast } = useAcademyStore();
  if (!toast) return null;

  const isSuccess = toast.type === "success";

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3 sm:top-20 sm:justify-end sm:px-6"
    >
      <div
        className={`pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl border p-3.5 shadow-lg backdrop-blur-md ${
          isSuccess
            ? "border-[#0F766E]/30 bg-[#ECFDF5]/95 text-[#064E3B]"
            : "border-[#DC2626]/30 bg-[#FEF2F2]/95 text-[#991B1B]"
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold leading-snug">{toast.title}</p>
          {toast.message && (
            <p className="mt-0.5 break-words text-[11px] leading-relaxed opacity-90">
              {toast.message}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 opacity-60 hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
