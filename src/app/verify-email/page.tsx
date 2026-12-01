"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useAuth } from "@/lib/store";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { verifyEmailToken } = useAuth();
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    token ? "verifying" : "error"
  );
  const [message, setMessage] = useState(
    token ? "Verifying your Gmail..." : "Missing verification token."
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    verifyEmailToken(token)
      .then(() => {
        if (!active) return;
        setStatus("success");
        setMessage("Gmail verified! Redirecting to quick setup...");
        setTimeout(() => {
          router.replace("/onboarding");
        }, 1200);
      })
      .catch((err) => {
        if (!active) return;
        setStatus("error");
        setMessage(
          err instanceof Error ? err.message : "Verification link expired."
        );
      });
    return () => {
      active = false;
    };
  }, [router, token, verifyEmailToken]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="chess-panel space-y-4 rounded-2xl p-6 text-center">
        {status === "verifying" && (
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#15803D]" />
        )}
        {status === "success" && (
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D]" />
        )}
        {status === "error" && (
          <XCircle className="mx-auto h-10 w-10 text-[#DC2626]" />
        )}

        <h1 className="font-display text-xl font-extrabold text-white">
          {status === "success"
            ? "Email Verified!"
            : status === "error"
              ? "Verification Failed"
              : "Verifying Email..."}
        </h1>
        <p className="text-xs text-[#9CA3AF]">{message}</p>

        {status === "error" && (
          <Link
            href="/login"
            className="btn-chess-primary inline-flex h-10 items-center rounded-xl px-5 text-xs font-bold"
          >
            Back to Login
          </Link>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-xs">Loading...</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
