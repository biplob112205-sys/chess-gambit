"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Copy,
  FolderDown,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import type { PaymentConfig, PaymentOrder } from "@/lib/orders-server";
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

  const [step, setStep] = useState<"summary" | "payment" | "submitted">("summary");
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [existingOrder, setExistingOrder] = useState<PaymentOrder | null>(null);

  const [buyerName, setBuyerName] = useState(user?.name ?? "");
  const [buyerContact, setBuyerContact] = useState(
    user?.phone || user?.email || ""
  );
  const [utrNumber, setUtrNumber] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountInr: number;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [buyerMessage, setBuyerMessage] = useState("");
  const effectivePrice = Math.max(
    1,
    item.priceInr - (appliedCoupon?.discountInr ?? 0)
  );
  const [amountPaid, setAmountPaid] = useState(String(item.priceInr));
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConfigAndOrder = useCallback(async () => {
    const cfgRes = await fetch("/api/payment-config");
    if (cfgRes.ok) {
      const cfgJson = (await cfgRes.json()) as { config: PaymentConfig };
      setConfig(cfgJson.config);
    }
    const uid = user?.id;
    if (uid) {
      const ordRes = await fetch(
        `/api/orders?userId=${encodeURIComponent(uid)}`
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
    fetch("/api/payment-config")
      .then((r) => (r.ok ? r.json() : null))
      .then((cfgJson: { config: PaymentConfig } | null) => {
        if (active && cfgJson?.config) setConfig(cfgJson.config);
      })
      .catch(() => {});

    const uid = user?.id;
    if (uid) {
      fetch(`/api/orders?userId=${encodeURIComponent(uid)}`)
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

  const handleApplyCoupon = async () => {
    setCouponMsg(null);
    if (!couponInput.trim()) return;
    const res = await fetch(
      `/api/payment-config?coupon=${encodeURIComponent(couponInput.trim())}`
    );
    const data = (await res.json()) as {
      valid?: boolean;
      coupon?: { code: string; discountInr: number };
      error?: string;
    };
    if (res.ok && data.valid && data.coupon) {
      setAppliedCoupon(data.coupon);
      setAmountPaid(String(Math.max(1, item.priceInr - data.coupon.discountInr)));
      setCouponMsg(
        language === "bn"
          ? `${data.coupon.code} প্রয়োগ হয়েছে (₹${data.coupon.discountInr} ছাড়)`
          : `${data.coupon.code} applied (-₹${data.coupon.discountInr})`
      );
    } else {
      setAppliedCoupon(null);
      setCouponMsg(data.error || "Invalid coupon.");
    }
  };

  const handleScreenshot = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setScreenshotDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
          expectedAmountInr: effectivePrice,
          amountPaidInr: Number(amountPaid),
          couponCode: appliedCoupon?.code,
          screenshotDataUrl,
          buyerMessage: buyerMessage.trim() || undefined,
          utrNumber: utrNumber.trim(),
        }),
      });
      const data = (await res.json()) as { order?: PaymentOrder; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || "Could not submit payment.");
      }
      setExistingOrder(data.order);
      setStep("submitted");
      showToast({
        type: "success",
        title: language === "bn" ? "পেমেন্ট জমা হয়েছে!" : "Payment Submitted!",
        message:
          language === "bn"
            ? "অ্যাডমিন যাচাইয়ের পর আনলক হবে।"
            : "UTR received for verification.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment failed.";
      setError(msg);
      showToast({
        type: "error",
        title: language === "bn" ? "পেমেন্ট ত্রুটি" : "Payment Error",
        message: msg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (alreadyUnlocked) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#0F766E]/30 bg-[#ECFDF5] p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F766E]" />
            <div>
              <h3 className="text-base font-bold text-[#181715]">
                {language === "bn"
                  ? "আপনার অ্যাকাউন্টে আনলক সম্পন্ন!"
                  : "Unlocked & Ready!"}
              </h3>
              <p className="mt-1 text-xs text-[#4A4741]">
                {item.title}
              </p>
            </div>
          </div>
        </div>
        <Link
          href={item.type === "pdf" ? "/library" : `/learn/${item.slug}`}
          onClick={onClose}
          className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white"
        >
          <FolderDown className="h-4 w-4" />
          <span>{item.type === "pdf" ? "Open Vault" : "Open Course"}</span>
        </Link>
      </div>
    );
  }

  if (step === "submitted" && existingOrder) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#B45309]/30 bg-[#FEF3C7]/60 p-4">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
            <div>
              <h3 className="text-sm font-bold text-[#181715]">
                {language === "bn"
                  ? "পেমেন্ট যাচাই চলছে"
                  : "Payment Under Verification"}
              </h3>
              <p className="mt-1 font-mono-code text-xs text-[#4A4741]">
                UTR: {existingOrder.utrNumber} · ₹{existingOrder.amountPaidInr}
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            setIsChecking(true);
            await fetchConfigAndOrder();
            setIsChecking(false);
          }}
          disabled={isChecking}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#181715] bg-white text-xs font-bold text-[#181715]"
        >
          <RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`} />
          <span>
            {language === "bn" ? "স্ট্যাটাস রিফ্রেশ করুন" : "Check Approval Status"}
          </span>
        </button>
      </div>
    );
  }

  if (step === "summary") {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#E5E2DA] bg-[#FAF8F3] p-4">
          <p className="text-xs font-semibold text-[#706B61]">{item.title}</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-sm font-bold text-[#181715]">
              {language === "bn" ? "মোট মূল্য" : "Total"}
            </span>
            <span className="rounded-full bg-[#0F766E] px-3.5 py-0.5 font-mono-code text-lg font-bold text-white">
              ₹{effectivePrice}
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value)}
            placeholder={language === "bn" ? "কুপন কোড (ঐচ্ছিক)" : "Coupon code (optional)"}
            className="h-10 flex-1 rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs focus:border-[#0F766E] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleApplyCoupon}
            className="h-10 rounded-xl border border-[#181715] px-4 text-xs font-bold text-[#181715]"
          >
            Apply
          </button>
        </div>
        {couponMsg && <p className="text-xs font-semibold text-[#0F766E]">{couponMsg}</p>}

        <button
          type="button"
          onClick={() => setStep("payment")}
          className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white"
        >
          <QrCode className="h-4 w-4" />
          <span>
            {language === "bn"
              ? `UPI দিয়ে ₹${effectivePrice} পেমেন্ট করুন`
              : `Pay ₹${effectivePrice} via UPI`}
          </span>
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmitPayment} className="space-y-3.5">
      <div className="rounded-xl border border-[#E5E2DA] bg-[#FAF8F3] p-3.5 text-center">
        {config?.qrImageDataUrl && (
          <img
            src={config.qrImageDataUrl}
            alt="UPI QR"
            className="mx-auto mb-2.5 h-40 w-40 rounded-lg border border-[#E5E2DA] bg-white object-contain p-1"
          />
        )}
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#706B61]">
          UPI ID
        </p>
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="font-mono-code text-sm font-bold text-[#181715]">
            {config?.upiId || "biplobchess@okicici"}
          </span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(config?.upiId || "biplobchess@okicici");
              setCopiedUpi(true);
              setTimeout(() => setCopiedUpi(false), 1800);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DA] bg-white px-2 py-1 text-[11px] font-bold"
          >
            <Copy className="h-3 w-3" />
            {copiedUpi ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <input
          type="text"
          required
          value={buyerName}
          onChange={(e) => setBuyerName(e.target.value)}
          placeholder="Your Name"
          className="h-10 rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs"
        />
        <input
          type="text"
          required
          value={buyerContact}
          onChange={(e) => setBuyerContact(e.target.value)}
          placeholder="Phone / Gmail"
          className="h-10 rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs"
        />
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <input
          type="text"
          required
          minLength={6}
          value={utrNumber}
          onChange={(e) => setUtrNumber(e.target.value)}
          placeholder="12-digit UTR *"
          className="col-span-2 h-10 rounded-xl border border-[#E5E2DA] bg-white px-3 font-mono-code text-xs"
        />
        <input
          type="number"
          required
          value={amountPaid}
          onChange={(e) => setAmountPaid(e.target.value)}
          className="h-10 rounded-xl border border-[#E5E2DA] bg-white px-3 font-mono-code text-xs"
        />
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-[#706B61]">
          {language === "bn"
            ? "পেমেন্ট স্ক্রিনশট (ঐচ্ছিক)"
            : "Payment Screenshot (Optional)"}
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={handleScreenshot}
          className="w-full text-xs text-[#4A4741]"
        />
      </div>

      <input
        type="text"
        value={buyerMessage}
        onChange={(e) => setBuyerMessage(e.target.value)}
        placeholder={language === "bn" ? "কোনো বার্তা (ঐচ্ছিক)" : "Note for admin (optional)"}
        className="h-10 w-full rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs"
      />

      {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white disabled:opacity-60"
      >
        <ShieldCheck className="h-4 w-4" />
        <span>
          {isSubmitting
            ? "Submitting..."
            : language === "bn"
              ? "UTR জমা দিন"
              : "Submit UTR for Unlock"}
        </span>
      </button>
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E5E2DA] bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#E5E2DA] pb-3">
          <h2 className="font-display text-base font-bold text-[#181715]">
            UPI Instant Unlock
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#706B61] hover:text-[#181715]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <CheckoutPanel item={item} onUnlocked={onUnlocked} onClose={onClose} />
      </div>
    </div>
  );
}
