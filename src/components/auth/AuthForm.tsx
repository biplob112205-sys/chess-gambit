"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Mail } from "lucide-react";
import type { PendingVerificationError } from "@/lib/auth-adapter";
import { useAcademyStore, useAuth } from "@/lib/store";
import type { UserAccount } from "@/types/academy";

interface AuthFormProps {
  onSuccess?: (user: UserAccount) => void;
  submitLabel?: string;
}

export function AuthForm({ onSuccess, submitLabel }: AuthFormProps) {
  const {
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    isAuthenticating,
  } = useAuth();
  const { language, showToast } = useAcademyStore();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [channel, setChannel] = useState<"email" | "google">("email");
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingState, setPendingState] = useState<{
    email: string;
    emailSent: boolean;
    verificationUrl?: string;
  } | null>(null);

  const handlePendingOrError = (err: unknown) => {
    const pErr = err as PendingVerificationError;
    if (pErr?.pendingVerification && pErr.email) {
      setPendingState({
        email: pErr.email,
        emailSent: Boolean(pErr.emailSent),
        verificationUrl: pErr.verificationUrl,
      });
      showToast({
        type: "success",
        title: pErr.emailSent
          ? "Verification Email Sent!"
          : "Verify Your Gmail",
        message: pErr.email,
      });
      return;
    }
    const msg = err instanceof Error ? err.message : "Authentication failed.";
    setError(msg);
    showToast({ type: "error", title: "Authentication Error", message: msg });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      let user: UserAccount;
      if (channel === "google") {
        user = await signInWithGoogle({
          email,
          name: name.trim() || undefined,
          password,
        });
      } else if (mode === "signup") {
        user = await signUpWithEmail({
          name,
          username,
          email,
          age: 18,
          password,
        });
      } else {
        user = await signInWithEmail({ email, password });
      }
      showToast({
        type: "success",
        title: language === "bn" ? "লগইন সফল!" : "Signed In!",
        message: user.name,
      });
      onSuccess?.(user);
    } catch (err) {
      handlePendingOrError(err);
    }
  };

  if (pendingState) {
    return (
      <div className="space-y-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-center">
        <CheckCircle2 className="mx-auto h-9 w-9 text-[#15803D]" />
        <h3 className="font-display text-lg font-bold text-[#0F172A]">
          {language === "bn" ? "আপনার Gmail চেক করুন" : "Check Your Gmail Inbox"}
        </h3>
        <p className="text-xs leading-relaxed text-[#334155]">
          {pendingState.emailSent
            ? `We sent a real verification email to ${pendingState.email}. Open your Gmail Inbox (or Spam) and click Verify My Gmail to continue.`
            : `Gmail SMTP is not configured on this server yet (set GMAIL_USER & GMAIL_APP_PASSWORD). Use the instant verification link below for testing:`}
        </p>

        {!pendingState.emailSent && pendingState.verificationUrl && (
          <Link
            href={pendingState.verificationUrl.replace(/^https?:\/\/[^/]+/, "")}
            className="btn-chess-primary inline-flex h-11 w-full items-center justify-center rounded-xl text-sm font-bold"
          >
            Verify Email & Continue →
          </Link>
        )}

        <button
          type="button"
          onClick={() => setPendingState(null)}
          className="text-xs font-semibold text-[#64748B] underline"
        >
          Back to Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0F172A]">
          {channel === "google"
            ? "Continue with Google"
            : mode === "signin"
              ? "Sign in"
              : "Sign up"}
        </h2>
        <p className="mt-1 text-xs text-[#64748B]">
          {channel === "google"
            ? "Verify your Gmail to protect your chess library."
            : mode === "signin"
              ? "Access your PDFs, drills, and progress."
              : "Create your account and verify via Gmail."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {channel === "email" && mode === "signup" && (
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Real Name"
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] focus:border-[#15803D] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] focus:border-[#15803D] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Gmail Address"
          className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] focus:border-[#15803D] focus:bg-white focus:outline-none"
        />

        <div className="relative">
          <input
            type={showPass ? "text" : "password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-3.5 pr-14 text-sm text-[#0F172A] focus:border-[#15803D] focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPass((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold uppercase tracking-wider text-[#64748B] hover:text-[#0F172A]"
          >
            {showPass ? "HIDE" : "SHOW"}
          </button>
        </div>

        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded accent-[#15803D]"
            />
            <span>Remember me</span>
          </label>
          <button
            type="button"
            onClick={() =>
              setChannel((c) => (c === "google" ? "email" : "google"))
            }
            className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline"
          >
            <Mail className="h-3.5 w-3.5" />
            {channel === "google" ? "Use Form" : "Continue with Google"}
          </button>
        </div>

        {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

        <button
          type="submit"
          disabled={isAuthenticating}
          className="btn-chess-primary flex h-11 w-full items-center justify-center rounded-xl text-sm font-bold disabled:opacity-60"
        >
          {isAuthenticating
            ? "Please wait..."
            : submitLabel ||
              (channel === "google"
                ? "Continue with Google"
                : mode === "signin"
                  ? "Sign in"
                  : "Create Account")}
        </button>
      </form>

      <div className="pt-1 text-center text-xs text-[#64748B]">
        {mode === "signin" ? (
          <>
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={() => {
                setChannel("email");
                setMode("signup");
                setError(null);
              }}
              className="font-bold text-[#15803D] hover:underline"
            >
              Sign up
            </button>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => {
                setChannel("email");
                setMode("signin");
                setError(null);
              }}
              className="font-bold text-[#15803D] hover:underline"
            >
              Sign in
            </button>
          </>
        )}
      </div>
    </div>
  );
}
