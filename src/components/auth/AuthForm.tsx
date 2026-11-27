"use client";

import React, { useState } from "react";
import { ArrowRight, AtSign, Lock, Mail, Phone, User } from "lucide-react";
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

  const handleGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && !acceptedTerms) {
      const msg =
        language === "bn"
          ? "Terms & Privacy Policy-তে সম্মতি দিন।"
          : "Please accept the Terms & Privacy Policy.";
      setError(msg);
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
        message: `${user.name}`,
      });
      onSuccess?.(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setError(msg);
      showToast({
        type: "error",
        title: language === "bn" ? "লগইন ব্যর্থ" : "Authentication Failed",
        message: msg,
      });
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && !acceptedTerms) {
      const msg =
        language === "bn"
          ? "Terms & Privacy Policy-তে সম্মতি দিন।"
          : "Please accept the Terms & Privacy Policy.";
      setError(msg);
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
        title:
          mode === "signup"
            ? language === "bn"
              ? "অ্যাকাউন্ট তৈরি হয়েছে!"
              : "Account Created!"
            : language === "bn"
              ? "লগইন সফল!"
              : "Signed In!",
        message: user.name,
      });
      onSuccess?.(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setError(msg);
      showToast({
        type: "error",
        title: language === "bn" ? "ত্রুটি" : "Error",
        message: msg,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
          className={`rounded-lg py-2 transition-colors ${
            mode === "signup" ? "bg-[#181715] text-white" : "text-[#4A4741]"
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
            mode === "signin" ? "bg-[#181715] text-white" : "text-[#4A4741]"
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
              ? "border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]"
              : "border-[#E5E2DA] bg-white text-[#181715]"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          <span>Google</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setChannel((prev) => (prev === "phone" ? "email" : "phone"));
            setError(null);
          }}
          className={`flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold ${
            channel === "phone"
              ? "border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]"
              : "border-[#E5E2DA] bg-white text-[#181715]"
          }`}
        >
          {channel === "phone" ? (
            <Mail className="h-3.5 w-3.5" />
          ) : (
            <Phone className="h-3.5 w-3.5" />
          )}
          <span>{channel === "phone" ? "Email" : "Phone"}</span>
        </button>
      </div>

      {channel === "google" ? (
        <form onSubmit={handleGoogleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A4741]">
              Gmail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yourname@gmail.com"
              className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white px-3 text-sm text-[#181715] focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A4741]">
              {language === "bn" ? "পাসওয়ার্ড (ন্যূনতম ৬ অক্ষর)" : "Password (min 6 chars)"}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white px-3 text-sm text-[#181715] focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

          <button
            type="submit"
            disabled={isAuthenticating}
            className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white disabled:opacity-60"
          >
            <span>{submitLabel || (language === "bn" ? "এগিয়ে যান" : "Continue")}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleFormSubmit} className="space-y-3">
          {mode === "signup" && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A4741]">
                    {language === "bn" ? "নাম" : "Full Name"}
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#706B61]" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rohan Das"
                      className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A4741]">
                    {language === "bn" ? "বয়স" : "Age"}
                  </label>
                  <input
                    type="number"
                    required
                    min={5}
                    max={99}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white px-3 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A4741]">
                  {language === "bn" ? "ইউজারনেম" : "Username"}
                </label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#706B61]" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="rohan_chess"
                    className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {channel === "phone" ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4A4741]">
                {language === "bn" ? "ফোন নম্বর" : "Phone Number"}
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#706B61]" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4A4741]">
                {language === "bn" ? "ইমেইল / Gmail" : "Email / Gmail"}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#706B61]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A4741]">
              {language === "bn" ? "পাসওয়ার্ড" : "Password"}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#706B61]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          {mode === "signup" && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#4A4741]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0F766E]"
              />
              <span>
                {language === "bn"
                  ? "আমি Terms & Privacy Policy-তে সম্মত।"
                  : "I agree to the Terms & Privacy Policy."}
              </span>
            </label>
          )}

          {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

          <button
            type="submit"
            disabled={isAuthenticating}
            className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white disabled:opacity-60"
          >
            <span>
              {isAuthenticating
                ? language === "bn"
                  ? "অপেক্ষা করুন..."
                  : "Please wait..."
                : submitLabel ||
                  (mode === "signup"
                    ? language === "bn"
                      ? "অ্যাকাউন্ট তৈরি করুন"
                      : "Create Account"
                    : language === "bn"
                      ? "লগইন করুন"
                      : "Sign In")}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
