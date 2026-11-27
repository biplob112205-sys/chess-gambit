"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Crown, KeyRound, X } from "lucide-react";
import { AuthForm } from "@/components/auth/AuthForm";
import { useAcademyStore, useAuth } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const { user, isHydrated } = useAuth();
  const { quizProfile, language } = useAcademyStore();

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
    router.replace(quizProfile ? "/dashboard" : "/onboarding");
  }, [isHydrated, quizProfile, router, user]);

  const handleAuthSuccess = () => {
    router.push(quizProfile ? "/dashboard" : "/onboarding");
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminLoading(true);
    try {
      const action = setupComplete ? "login_otc" : "first_time_setup";
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          email: adminEmail,
          password: adminPassword,
          otc: adminOtc,
          code: adminOtc,
        }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || "Admin login failed.");
      }
      window.localStorage.setItem("cga_admin_token_v1", data.token);
      setAdminModalOpen(false);
      router.push("/biplab");
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "Failed.");
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#706B61] hover:text-[#181715]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {language === "bn" ? "হোম" : "Home"}
        </Link>

        <button
          type="button"
          onClick={() => {
            setAdminModalOpen(true);
            setAdminError(null);
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#706B61] hover:text-[#181715]"
        >
          <KeyRound className="h-3 w-3" />
          {language === "bn" ? "অ্যাডমিন" : "Admin"}
        </button>
      </div>

      <div className="chess-panel rounded-2xl p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white">
            <Crown className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#181715]">
            {language === "bn" ? "Chess Gambit-এ স্বাগতম" : "Welcome to Chess Gambit"}
          </h1>
          <p className="mt-1 text-xs text-[#706B61]">
            {language === "bn"
              ? "আপনার অ্যাকাউন্ট তৈরি করুন বা লগইন করুন"
              : "Create an account or sign in to continue"}
          </p>
        </div>

        <AuthForm onSuccess={handleAuthSuccess} />
      </div>

      {adminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E5E2DA] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E2DA] pb-3">
              <h2 className="font-display text-base font-bold text-[#181715]">
                {setupComplete ? "Admin Sign In" : "Owner Setup"}
              </h2>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="rounded-lg p-1 text-[#706B61] hover:text-[#181715]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdminSubmit} className="mt-4 space-y-3">
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="Staff Gmail"
                className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
              />
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Password"
                className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
              />
              <input
                type="text"
                value={adminOtc}
                onChange={(e) => setAdminOtc(e.target.value)}
                placeholder={
                  setupComplete ? "One-Time Code (optional)" : "Owner Setup Code"
                }
                className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 font-mono-code text-xs"
              />
              {adminError && (
                <p className="text-xs font-semibold text-[#DC2626]">{adminError}</p>
              )}
              <button
                type="submit"
                disabled={adminLoading}
                className="btn-chess-primary h-10 w-full rounded-xl text-xs font-bold text-white"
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
