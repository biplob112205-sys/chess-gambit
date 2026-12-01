"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, ShieldAlert, ShieldCheck } from "lucide-react";

export default function HiddenOwnerAccessPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [remainingAttempts, setRemainingAttempts] = useState<number>(5);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin-auth", { credentials: "same-origin" }),
      fetch("/api/admin-auth?ownerCheck=1", { credentials: "same-origin" }),
    ])
      .then(async ([authRes, rlRes]) => {
        if (authRes.ok) {
          router.replace("/biplab");
          return;
        }
        if (rlRes.ok) {
          const rl = (await rlRes.json()) as {
            remainingAttempts?: number;
            locked?: boolean;
          };
          if (typeof rl.remainingAttempts === "number") {
            setRemainingAttempts(rl.remainingAttempts);
          }
          if (rl.locked) {
            setLocked(true);
            setError("0 attempts left. Access locked for 15 minutes.");
          }
        }
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked || remainingAttempts <= 0) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "owner_secret_login",
          code: code.trim(),
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
        remainingAttempts?: number;
        locked?: boolean;
      };
      if (typeof data.remainingAttempts === "number") {
        setRemainingAttempts(data.remainingAttempts);
      }
      if (data.locked || res.status === 429) {
        setLocked(true);
      }
      if (!res.ok || !data.authenticated) {
        setError(data.error || "Access denied.");
        return;
      }
      router.replace("/biplab");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#1D1F24] text-sm font-semibold text-[#9CA3AF]">
        Verifying access...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#1D1F24] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#262421] p-6 shadow-2xl">
        <div className="mb-5 text-center">
          <div
            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
              locked ? "bg-[#EF4444]/20" : "bg-[#81B64C]/20"
            }`}
          >
            {locked ? (
              <ShieldAlert className="h-6 w-6 text-[#EF4444]" />
            ) : (
              <ShieldCheck className="h-6 w-6 text-[#81B64C]" />
            )}
          </div>
          <h1 className="font-display mt-3 text-xl font-extrabold text-white">
            Owner Access
          </h1>
          <p className="mt-1 text-xs text-[#989795]">
            Enter your private backend access code once to stay signed in.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <input
              type={showCode ? "text" : "password"}
              required
              autoFocus
              disabled={locked || remainingAttempts <= 0}
              autoComplete="off"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={locked ? "Locked (0 attempts left)" : "Secret Access Code"}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#1B1917] pl-3.5 pr-10 font-mono-code text-sm text-white placeholder:text-[#64748B] focus:border-[#81B64C] focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => setShowCode((s) => !s)}
              aria-label={showCode ? "Hide code" : "Show code"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#989795] hover:text-white"
            >
              {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || locked || remainingAttempts <= 0}
            className="btn-chess-3d h-11 w-full rounded-xl text-sm font-extrabold disabled:opacity-50"
          >
            {locked || remainingAttempts <= 0
              ? "Locked (15 min)"
              : submitting
                ? "Verifying..."
                : "Unlock Owner Studio"}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#989795]">
          <Lock
            className={`h-3.5 w-3.5 ${
              locked || remainingAttempts <= 2
                ? "text-[#EF4444]"
                : "text-[#81B64C]"
            }`}
          />
          <span>
            {locked || remainingAttempts <= 0
              ? "0 attempts left · IP locked for 15 min"
              : `${remainingAttempts} ${remainingAttempts === 1 ? "attempt" : "attempts"} left before 15-min lockout`}
          </span>
        </div>
      </div>
    </div>
  );
}
