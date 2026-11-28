"use client";

import React from "react";
import { X } from "lucide-react";
import { AuthForm } from "@/components/auth/AuthForm";
import { useAcademyStore } from "@/lib/store";
import type { UserAccount } from "@/types/academy";

export function AuthGateModal({
  open,
  onClose,
  onAuthenticated,
  title,
}: {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: UserAccount) => void;
  title?: string;
}) {
  const { language } = useAcademyStore();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="mb-3 flex items-center justify-between border-b border-[#E5E7EB] pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">
              {title ||
                (language === "bn"
                  ? "এগিয়ে যেতে সাইন ইন করুন"
                  : "Quick Sign In (Zero OTP)")}
            </h2>
            <p className="text-xs text-[#6B7280]">
              {language === "bn"
                ? "আপনার কেনা সব PDF আজীবন লাইব্রেরিতে সেভ থাকবে।"
                : "Your purchased PDFs are saved forever in your library."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B7280] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <AuthForm
          onSuccess={(u) => {
            onAuthenticated(u);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
