"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AuthForm } from "@/components/auth/AuthForm";
import { useAcademyStore, useAuth } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const { user, isHydrated } = useAuth();
  const { quizProfile, language, boardSettings } = useAcademyStore();

  useEffect(() => {
    if (!isHydrated || !user) return;
    router.replace(quizProfile ? "/account" : "/onboarding");
  }, [isHydrated, quizProfile, router, user]);

  const handleAuthSuccess = () => {
    router.push(quizProfile ? "/account" : "/onboarding");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-12">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {language === "bn" ? "স্টোর" : "Back to Store"}
        </Link>
      </div>

      {/* Reference-Inspired Green Chess Split Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#16A34A] via-[#15803D] to-[#14532D] p-5 shadow-2xl sm:p-8">
        {/* Subtle Decorative Chess Circles */}
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -top-16 left-1/3 h-48 w-48 rounded-full bg-white/5" />

        <div className="relative z-10 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          {/* Left Welcome Column */}
          <div className="space-y-3 text-white md:col-span-6 md:pr-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs">
                <img
                  src={`/chess-assets/pieces/${boardSettings.pieceSet}/wn.png`}
                  alt="Chess Knight"
                  className="h-8 w-8 object-contain"
                />
              </div>
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#DCFCE7]">
                Chess Gambit Academy
              </span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              WELCOME
            </h1>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#BBF7D0]">
              Learn · Play · Master Gambits
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-[#ECFDF5]/90">
              {language === "bn"
                ? "আপনার কেনা সব গ্যাম্বিট PDF, ড্রিল এবং প্রগ্রেস নিরাপদে সেভ রাখতে অ্যাকাউন্ট তৈরি বা লগইন করুন।"
                : "Sign in to save your ₹49 playbooks, unlock unlimited board drills, and track your progress."}
            </p>
          </div>

          {/* Right Crisp White Inner Form Card */}
          <div className="rounded-2xl bg-white p-6 shadow-xl md:col-span-6 sm:p-7">
            <AuthForm onSuccess={handleAuthSuccess} />
          </div>
        </div>
      </div>
    </div>
  );
}
