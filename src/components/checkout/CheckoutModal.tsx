"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Copy,
  FolderDown,
  Lock,
  QrCode,
  RefreshCw,
  Smartphone,
  X,
} from "lucide-react";
import type { PaymentConfig, PaymentOrder } from "@/lib/orders-server";
import { AuthForm } from "@/components/auth/AuthForm";
import { getAuthToken } from "@/lib/auth-adapter";
import { useAcademyStore, useAuth } from "@/lib/store";
import type { UnlockableItem } from "@/types/academy";

export function CheckoutPanel({
  item,
  onUnlocked,
  onClose,
}: {
  item: UnlockableItem;
  onUnlocked?: (item: UnlockableItem) => void;
  onClose?: () => void;
}) {
  const { user } = useAuth();
  const { language, unlockProduct, isUnlocked, showToast } = useAcademyStore();
  const alreadyUnlocked = isUnlocked(item.id);

  const [step, setStep] = useState<"payment" | "submitted">("payment");
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [existingOrder, setExistingOrder] = useState<PaymentOrder | null>(null);
  const [showQr, setShowQr] = useState(false);

  const [buyerName, setBuyerName] = useState(user?.name ?? "");
  const [buyerContact, setBuyerContact] = useState(
    user?.phone || user?.email || ""
  );
  const [utrNumber, setUtrNumber] = useState("");
  const [amountPaid] = useState(String(item.priceInr));
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConfigAndOrder = useCallback(async () => {
    const cfgRes = await fetch("/api/payment-config", { cache: "no-store" });
    if (cfgRes.ok) {
      const cfgJson = (await cfgRes.json()) as { config: PaymentConfig };
      setConfig(cfgJson.config);
      if (cfgJson.config?.qrImageDataUrl) {
        setShowQr(true);
      }
    }
    const uid = user?.id;
    const token = getAuthToken();
    if (uid) {
      const ordRes = await fetch(
        `/api/orders?userId=${encodeURIComponent(uid)}`,
        {
          credentials: "same-origin",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      if (ordRes.ok) {
        const ordJson = (await ordRes.json()) as { orders: PaymentOrder[] };
        const approved = ordJson.orders.find(
          (o) => o.itemId === item.id && o.status === "approved"
        );
        if (approved) {
          unlockProduct(item.id);
          onUnlocked?.(item);
          return;
        }
        const pending = ordJson.orders.find(
          (o) => o.itemId === item.id && o.status === "pending"
        );
        if (pending) {
          setExistingOrder(pending);
          setStep("submitted");
        }
      }
    }
  }, [item, onUnlocked, unlockProduct, user]);

  useEffect(() => {
    let active = true;
    fetch("/api/payment-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfgJson: { config: PaymentConfig } | null) => {
        if (active && cfgJson?.config) {
          setConfig(cfgJson.config);
          if (cfgJson.config.qrImageDataUrl) {
            setShowQr(true);
          }
        }
      })
      .catch(() => {});

    const uid = user?.id;
    const token = getAuthToken();
    if (uid) {
      fetch(`/api/orders?userId=${encodeURIComponent(uid)}`, {
        credentials: "same-origin",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((ordJson: { orders: PaymentOrder[] } | null) => {
          if (!active || !ordJson?.orders) return;
          const approved = ordJson.orders.find(
            (o) => o.itemId === item.id && o.status === "approved"
          );
          if (approved) {
            unlockProduct(item.id);
            onUnlocked?.(item);
            return;
          }
          const pending = ordJson.orders.find(
            (o) => o.itemId === item.id && o.status === "pending"
          );
          if (pending) {
            setExistingOrder(pending);
            setStep("submitted");
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [item, onUnlocked, unlockProduct, user?.id]);

  const upiId = config?.upiId || "biplobchess@okicici";
  const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    config?.merchantName || "Chess Gambit"
  )}&am=${item.priceInr}&cu=INR`;

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const token = getAuthToken();
      const res = await fetch("/api/orders", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          userId: user.id,
          userName: buyerName.trim() || user.name,
          userEmail: user.email,
          userPhone:
            user.phone ||
            (buyerContact.includes("@") ? undefined : buyerContact),
          itemId: item.id,
          itemType: item.type,
          itemSlug: item.slug,
          itemTitle: item.title,
          expectedAmountInr: item.priceInr,
          amountPaidInr: Number(amountPaid),
          utrNumber: utrNumber.trim(),
        }),
      });
      if (res.status === 401) {
        setNeedsReauth(true);
        setError(
          language === "bn"
            ? "আপনার সেশন মেয়াদোত্তীর্ণ হয়েছে। নিচে সাইন ইন করলে অটোমেটিক অর্ডার সম্পন্ন হবে।"
            : "Your session expired. Sign in below to submit your order right away."
        );
        return;
      }
      const data = (await res.json()) as { order?: PaymentOrder; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || "Could not submit payment.");
      }
      setExistingOrder(data.order);
      setStep("submitted");
      showToast({
        type: "success",
        title: language === "bn" ? "পেমেন্ট জমা হয়েছে!" : "Payment Submitted!",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment failed.";
      setError(msg);
      showToast({ type: "error", title: "Payment Error", message: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (alreadyUnlocked) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#22A84E]/40 bg-[#22A84E]/15 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-[#4ADE80]">
            <CheckCircle2 className="h-4 w-4" />
            {language === "bn" ? "আনলক সম্পন্ন হয়েছে!" : "Unlocked & Ready!"}
          </p>
        </div>
        <Link
          href="/library"
          onClick={onClose}
          className="btn-chess-primary flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
        >
          <FolderDown className="h-4 w-4" />
          <span>Open My Library</span>
        </Link>
      </div>
    );
  }

  if (step === "submitted" && existingOrder) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-[#FBBF24]">
            <Clock className="h-4 w-4" />
            {language === "bn"
              ? "পেমেন্ট যাচাই চলছে"
              : "Verifying Payment"}
          </p>
          <p className="mt-1 font-mono-code text-xs text-[#CBD5E1]">
            UTR: {existingOrder.utrNumber} · ₹{existingOrder.amountPaidInr}
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            setIsChecking(true);
            await fetchConfigAndOrder();
            setIsChecking(false);
          }}
          disabled={isChecking}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#32363F] bg-[#25282E] text-sm font-bold text-white hover:bg-[#2F333C]"
        >
          <RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`} />
          <span>Check Unlock Status</span>
        </button>
      </div>
    );
  }

  if (needsReauth) {
    return (
      <div className="space-y-4 text-white">
        <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3.5 text-xs font-semibold text-[#FBBF24]">
          {language === "bn"
            ? "নিরাপত্তার জন্য সেশনটি রিফ্রেশ করুন — আপনার UTR নম্বর সেভ আছে।"
            : "Quick session refresh required — your UTR number is saved."}
        </div>
        <div className="rounded-2xl bg-white p-4 text-[#0F172A]">
          <AuthForm
            onSuccess={() => {
              setNeedsReauth(false);
              setError(null);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmitPayment} className="space-y-4 text-white">
      {/* Order Summary Card */}
      <div className="rounded-xl border border-[#32363F] bg-[#25282E] p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-white">
              {item.title}
            </p>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              {language === "bn"
                ? "তাৎক্ষণিক PDF + PGN + আনলিমিটেড ড্রিলস"
                : "Instant PDF + PGN + Unlimited Drills · Lifetime"}
            </p>
          </div>
          <span className="shrink-0 rounded-lg border border-[#22A84E]/40 bg-[#22A84E]/15 px-3 py-1 font-mono-code text-base font-extrabold text-[#4ADE80]">
            ₹{item.priceInr}
          </span>
        </div>
      </div>

      {/* Step 1: One-Tap UPI Intent Buttons */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#CBD5E1]">
            {language === "bn"
              ? `ধাপ ১ · ₹${item.priceInr} UPI পেমেন্ট করুন`
              : `Step 1 · Pay ₹${item.priceInr} via UPI`}
          </p>
          <span className="rounded-md bg-[#22A84E]/15 px-2 py-0.5 text-[10px] font-bold text-[#4ADE80]">
            Zero Fee
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {["GPay", "PhonePe", "Paytm"].map((app) => (
            <a
              key={app}
              href={upiIntentUrl}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#32363F] bg-[#25282E] text-xs font-bold text-white transition hover:border-[#22A84E] hover:bg-[#2B3038]"
            >
              <Smartphone className="h-3.5 w-3.5 text-[#4ADE80]" />
              <span>{app}</span>
            </a>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#32363F] bg-[#16181D] px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
              UPI ID
            </p>
            <p className="truncate font-mono-code text-xs font-bold text-[#4ADE80]">
              {upiId}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(upiId);
                setCopiedUpi(true);
                setTimeout(() => setCopiedUpi(false), 1800);
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#32363F] bg-[#25282E] px-2.5 text-[11px] font-bold text-white hover:bg-[#2F333C]"
            >
              <Copy className="h-3 w-3 text-[#4ADE80]" />
              {copiedUpi ? "Copied!" : "Copy"}
            </button>
            <button
              type="button"
              onClick={() => setShowQr((q) => !q)}
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold ${
                showQr
                  ? "border-[#22A84E] bg-[#22A84E]/15 text-[#4ADE80]"
                  : "border-[#32363F] bg-[#25282E] text-white hover:bg-[#2F333C]"
              }`}
            >
              <QrCode className="h-3 w-3" />
              QR
            </button>
          </div>
        </div>

        {showQr && (
          <div className="rounded-xl border border-[#32363F] bg-[#25282E] p-3 text-center">
            {config?.qrImageDataUrl ? (
              <img
                src={config.qrImageDataUrl}
                alt="UPI QR"
                className="mx-auto h-40 w-40 rounded-xl border border-[#32363F] bg-white object-contain p-1.5"
              />
            ) : (
              <p className="text-xs font-medium text-[#CBD5E1]">
                QR image not uploaded yet — copy <span className="font-mono-code font-bold text-[#4ADE80]">{upiId}</span> or tap GPay / PhonePe / Paytm above.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Step 2: UTR Verification Input */}
      <div className="space-y-2.5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#CBD5E1]">
          {language === "bn"
            ? "ধাপ ২ · ১২-সংখ্যার UTR / রেফারেন্স নম্বর দিন"
            : "Step 2 · Enter 12-Digit UPI UTR / Ref No."}
        </p>
        <input
          type="text"
          required
          minLength={6}
          value={utrNumber}
          onChange={(e) => setUtrNumber(e.target.value)}
          placeholder="e.g. 432819045612 (12-digit UTR) *"
          className="h-12 w-full rounded-xl border border-[#32363F] bg-[#16181D] px-3.5 font-mono-code text-sm font-semibold text-white placeholder:text-[#64748B] focus:border-[#22A84E] focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            required
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            placeholder="Your Name"
            className="h-10 rounded-xl border border-[#32363F] bg-[#16181D] px-3 text-xs font-medium text-white placeholder:text-[#64748B] focus:border-[#22A84E] focus:outline-none"
          />
          <input
            type="text"
            required
            value={buyerContact}
            onChange={(e) => setBuyerContact(e.target.value)}
            placeholder="Phone / Gmail"
            className="h-10 rounded-xl border border-[#32363F] bg-[#16181D] px-3 text-xs font-medium text-white placeholder:text-[#64748B] focus:border-[#22A84E] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn-chess-primary flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold disabled:opacity-60"
      >
        <span>
          {isSubmitting
            ? "Verifying..."
            : `Confirm ₹${item.priceInr} & Unlock PDF`}
        </span>
      </button>

      <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#9CA3AF]">
        <Lock className="h-3 w-3 text-[#4ADE80]" />
        <span>Instant PDF unlock immediately after payment verification</span>
      </p>
    </form>
  );
}

export function CheckoutModal({
  open,
  onClose,
  item,
  onUnlocked,
}: {
  open: boolean;
  onClose: () => void;
  item: UnlockableItem | null;
  onUnlocked?: (item: UnlockableItem) => void;
}) {
  if (!open || !item) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-[#32363F] bg-[#1F2228] p-5 text-white shadow-2xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#32363F] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#22A84E]/15 text-[#4ADE80]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-white">
                Instant UPI Checkout
              </h2>
              <p className="text-[11px] font-medium text-[#9CA3AF]">
                Direct Verified Payment · Chess Gambit Academy
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9CA3AF] transition hover:bg-[#2F333C] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <CheckoutPanel item={item} onUnlocked={onUnlocked} onClose={onClose} />
      </div>
    </div>
  );
}
