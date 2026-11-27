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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E2DA] bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#E5E2DA] pb-3">
          <h2 className="font-display text-lg font-bold text-[#181715]">
            {title ||
              (language === "bn"
                ? "এগিয়ে যেতে লগইন করুন"
                : "Sign in to continue")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#706B61] hover:text-[#181715]"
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
