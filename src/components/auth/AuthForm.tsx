"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, AtSign, CheckCircle2, Lock, Mail, Phone, User } from "lucide-react";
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
    signUpWithPhone,
    signInWithPhone,
    isAuthenticating,
  } = useAuth();
  const { language, showToast } = useAcademyStore();

  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [channel, setChannel] = useState<"email" | "phone" | "google">("email");

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("18");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingState, setPendingState] = useState<{
    email: string;
    verificationUrl?: string;
  } | null>(null);

  const handlePendingOrError = (err: unknown) => {
    const pErr = err as PendingVerificationError;
    if (pErr?.pendingVerification && pErr.email) {
      setPendingState({
        email: pErr.email,
        verificationUrl: pErr.verificationUrl,
      });
      showToast({
        type: "success",
        title:
          language === "bn"
            ? "ভেরিফিকেশন লিংক পাঠানো হয়েছে!"
            : "Verification Link Sent!",
        message: pErr.email,
      });
      return;
    }
    const msg = err instanceof Error ? err.message : "Authentication failed.";
    setError(msg);
    showToast({
      type: "error",
      title: language === "bn" ? "ত্রুটি" : "Authentication Error",
      message: msg,
    });
  };

  const handleGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && !acceptedTerms) {
      setError("Please accept the Terms & Privacy Policy.");
      return;
    }
    try {
      const user = await signInWithGoogle({
        email,
        name: name.trim() || undefined,
        age: parseInt(age, 10) || 18,
        password,
      });
      showToast({
        type: "success",
        title: language === "bn" ? "স্বাগতম!" : "Signed In",
        message: user.name,
      });
      onSuccess?.(user);
    } catch (err) {
      handlePendingOrError(err);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && !acceptedTerms) {
      setError("Please accept the Terms & Privacy Policy.");
      return;
    }

    const parsedAge = parseInt(age, 10) || 18;
    try {
      let user: UserAccount;
      if (channel === "phone") {
        user =
          mode === "signup"
            ? await signUpWithPhone({
                name,
                username,
                phone,
                age: parsedAge,
                password,
              })
            : await signInWithPhone({ phone, password });
      } else {
        user =
          mode === "signup"
            ? await signUpWithEmail({
                name,
                username,
                email,
                age: parsedAge,
                password,
              })
            : await signInWithEmail({ email, password });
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
          {language === "bn"
            ? "আপনার Gmail ভেরিফাই করুন"
            : "Verify Your Gmail"}
        </h3>
        <p className="text-xs leading-relaxed text-[#334155]">
          {language === "bn"
            ? `${pendingState.email} ঠিকানায় ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করলেই অ্যাকাউন্ট তৈরি সম্পন্ন হবে।`
            : `We prepared a verification link for ${pendingState.email}. Click verify below to activate your account and continue.`}
        </p>

        {pendingState.verificationUrl && (
          <Link
            href={pendingState.verificationUrl.replace(/^https?:\/\/[^/]+/, "")}
            className="btn-chess-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
          >
            <span>
              {language === "bn"
                ? "ইমেইল ভেরিফাই করুন →"
                : "Verify Email & Continue →"}
            </span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => setPendingState(null)}
          className="text-xs font-semibold text-[#64748B] underline"
        >
          {language === "bn" ? "ফিরে যান" : "Use a different email"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
          className={`rounded-lg py-2 transition-colors ${
            mode === "signup" ? "bg-[#15803D] text-white" : "text-[#64748B]"
          }`}
        >
          {language === "bn" ? "নতুন অ্যাকাউন্ট" : "Create Account"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
          }}
          className={`rounded-lg py-2 transition-colors ${
            mode === "signin" ? "bg-[#15803D] text-white" : "text-[#64748B]"
          }`}
        >
          {language === "bn" ? "লগইন করুন" : "Sign In"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setChannel("google");
            setError(null);
          }}
          className={`flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold ${
            channel === "google"
              ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D]"
              : "border-[#E2E8F0] bg-white text-[#0F172A]"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          <span>Continue with Google</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setChannel((prev) => (prev === "phone" ? "email" : "phone"));
            setError(null);
          }}
          className={`flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold ${
            channel === "phone"
              ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D]"
              : "border-[#E2E8F0] bg-white text-[#0F172A]"
          }`}
        >
          {channel === "phone" ? (
            <Mail className="h-3.5 w-3.5" />
          ) : (
            <Phone className="h-3.5 w-3.5" />
          )}
          <span>{channel === "phone" ? "Use Gmail" : "Phone"}</span>
        </button>
      </div>

      {channel === "google" ? (
        <form onSubmit={handleGoogleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Select / Enter Gmail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yourname@gmail.com"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Password (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

          <button
            type="submit"
            disabled={isAuthenticating}
            className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-60"
          >
            <span>{submitLabel || "Continue with Google"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleFormSubmit} className="space-y-3">
          {mode === "signup" && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Real Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rohan Das"
                      className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-3 text-sm focus:border-[#15803D] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Age
                  </label>
                  <input
                    type="number"
                    required
                    min={5}
                    max={99}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Username
                </label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="rohan_chess"
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-3 text-sm focus:border-[#15803D] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {channel === "phone" ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-3 text-sm focus:border-[#15803D] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Gmail Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-3 text-sm focus:border-[#15803D] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-3 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          {mode === "signup" && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#475569]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="h-4 w-4 rounded accent-[#15803D]"
              />
              <span>I agree to the Terms & Privacy Policy.</span>
            </label>
          )}

          {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

          <button
            type="submit"
            disabled={isAuthenticating}
            className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-60"
          >
            <span>
              {isAuthenticating
                ? "Please wait..."
                : submitLabel ||
                  (mode === "signup" ? "Create Account & Verify Gmail" : "Sign In")}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
