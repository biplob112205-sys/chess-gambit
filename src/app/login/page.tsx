"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, X } from "lucide-react";
import { AuthForm } from "@/components/auth/AuthForm";
import { useAcademyStore, useAuth } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const { user, isHydrated } = useAuth();
  const { quizProfile, language, boardSettings } = useAcademyStore();

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [setupComplete, setSetupComplete] = useState(true);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminOtc, setAdminOtc] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin-auth?status=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { setupComplete?: boolean } | null) => {
        if (d && typeof d.setupComplete === "boolean") {
          setSetupComplete(d.setupComplete);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isHydrated || !user) return;
    router.replace(quizProfile ? "/account" : "/onboarding");
  }, [isHydrated, quizProfile, router, user]);

  const handleAuthSuccess = () => {
    router.push(quizProfile ? "/account" : "/onboarding");
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminLoading(true);
    try {
      const action = setupComplete ? "login_otc" : "first_time_setup";
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          email: adminEmail,
          password: adminPassword,
          otc: adminOtc,
          code: adminOtc,
        }),
      });
      const data = (await res.json()) as { authenticated?: boolean; error?: string };
      if (!res.ok || !data.authenticated) {
        throw new Error(data.error || "Admin login failed.");
      }
      setAdminModalOpen(false);
      router.push("/biplab");
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "Failed.");
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-12">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {language === "bn" ? "স্টোর" : "Back to Store"}
        </Link>

        <button
          type="button"
          onClick={() => {
            setAdminModalOpen(true);
            setAdminError(null);
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
        >
          <KeyRound className="h-3 w-3" />
          Admin
        </button>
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

      {adminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                {setupComplete ? "Admin Sign In" : "Owner Setup"}
              </h2>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="rounded-lg p-1 text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdminSubmit} className="mt-4 space-y-3">
              <input
                type="email"
                required={!setupComplete || !adminOtc.trim()}
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder={setupComplete ? "Staff Gmail (or use OTC below)" : "Staff Gmail"}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
              />
              <input
                type="password"
                required={!setupComplete || !adminOtc.trim()}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder={setupComplete ? "Password (or use OTC below)" : "Password"}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
              />
              <input
                type="text"
                value={adminOtc}
                onChange={(e) => setAdminOtc(e.target.value)}
                placeholder={
                  setupComplete ? "One-Time Code (OTC)" : "Owner Setup Code"
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 font-mono-code text-xs"
              />
              {adminError && (
                <p className="text-xs font-semibold text-[#DC2626]">{adminError}</p>
              )}
              <button
                type="submit"
                disabled={adminLoading}
                className="btn-chess-primary h-10 w-full rounded-xl text-xs font-bold"
              >
                {adminLoading ? "Verifying..." : "Open Studio"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
