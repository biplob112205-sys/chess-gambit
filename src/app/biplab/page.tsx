"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Crown,
  KeyRound,
  LogOut,
  RefreshCw,
  Shield,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import type {
  AdminPermissions,
  PaymentConfig,
  PaymentOrder,
  SiteConfig,
  SiteRating,
  StaffRole,
} from "@/lib/orders-server";
import { useAcademyStore } from "@/lib/store";

interface StaffMember {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  permissions: AdminPermissions;
  createdAt: string;
}

export default function BiplabStudioPage() {
  const { showToast } = useAcademyStore();
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<StaffMember | null>(null);
  const [setupComplete, setSetupComplete] = useState(true);
  const [tab, setTab] = useState<
    "orders" | "payment" | "site" | "staff" | "ratings"
  >("orders");

  // Auth form
  const [email, setEmail] = useState("");
  const [name, setName] = useState("Biplob");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  // Data
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [activeOtc, setActiveOtc] = useState<{
    code: string;
    expiresAt: string;
  } | null>(null);
  const [ratings, setRatings] = useState<SiteRating[]>([]);

  // New admin form
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminPass, setNewAdminPass] = useState("");

  const loadStudioData = useCallback(async (authToken: string) => {
    const headers = { Authorization: `Bearer ${authToken}` };
    const [meRes, ordRes, payRes, cmsRes, ratRes] = await Promise.all([
      fetch("/api/admin-auth", { headers }),
      fetch("/api/orders", { headers }),
      fetch("/api/payment-config", { headers }),
      fetch("/api/cms", { headers }),
      fetch("/api/ratings", { headers }),
    ]);

    if (!meRes.ok) {
      window.localStorage.removeItem("cga_admin_token_v1");
      setToken(null);
      setMe(null);
      return;
    }

    setToken(authToken);
    const meData = await meRes.json();
    setMe(meData.me);
    setStaffList(meData.staff || []);
    setActiveOtc(meData.activeOtc || null);

    if (ordRes.ok) setOrders((await ordRes.json()).orders || []);
    if (payRes.ok) setPaymentConfig((await payRes.json()).config || null);
    if (cmsRes.ok) setSiteConfig((await cmsRes.json()).site || null);
    if (ratRes.ok) setRatings((await ratRes.json()).ratings || []);
  }, []);

  useEffect(() => {
    fetch("/api/admin-auth?status=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { setupComplete?: boolean } | null) => {
        if (d && typeof d.setupComplete === "boolean") {
          setSetupComplete(d.setupComplete);
        }
      })
      .catch(() => {});

    const saved = window.localStorage.getItem("cga_admin_token_v1");
    if (saved) {
      Promise.resolve()
        .then(() => loadStudioData(saved))
        .catch(() => {});
    }
  }, [loadStudioData]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: setupComplete ? "login_otc" : "first_time_setup",
        email,
        name,
        password,
        code,
        otc: code,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.token) {
      setAuthError(data.error || "Login failed.");
      return;
    }
    window.localStorage.setItem("cga_admin_token_v1", data.token);
    setToken(data.token);
    await loadStudioData(data.token);
  };

  const updateOrderStatus = async (
    orderId: string,
    status: "approved" | "rejected"
  ) => {
    if (!token) return;
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      showToast({ type: "success", title: `Order ${status}` });
      await loadStudioData(token);
    }
  };

  const savePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !paymentConfig) return;
    const res = await fetch("/api/payment-config", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(paymentConfig),
    });
    if (res.ok) {
      showToast({ type: "success", title: "UPI settings saved" });
    } else {
      showToast({ type: "error", title: "Failed to save UPI settings" });
    }
  };

  const saveSiteConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !siteConfig) return;
    const res = await fetch("/api/cms", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(siteConfig),
    });
    if (res.ok) {
      showToast({ type: "success", title: "Site settings saved" });
    } else {
      showToast({ type: "error", title: "Failed to save site settings" });
    }
  };

  const generateOtc = async () => {
    if (!token) return;
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "generate_otc" }),
    });
    if (res.ok) {
      const data = await res.json();
      setActiveOtc(data.activeOtc);
      showToast({ type: "success", title: "One-Time Code generated" });
    }
  };

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: "create_admin",
        email: newAdminEmail,
        name: newAdminName,
        password: newAdminPass,
      }),
    });
    if (res.ok) {
      setNewAdminEmail("");
      setNewAdminName("");
      setNewAdminPass("");
      showToast({ type: "success", title: "Admin created" });
      await loadStudioData(token);
    } else {
      const d = await res.json();
      showToast({ type: "error", title: d.error || "Failed" });
    }
  };

  if (!token || !me) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="chess-panel rounded-2xl p-6">
          <div className="mb-5 text-center">
            <Crown className="mx-auto h-8 w-8 text-[#0F766E]" />
            <h1 className="font-display mt-2 text-xl font-bold text-[#181715]">
              {setupComplete ? "Owner & Admin Studio" : "First-Time Owner Setup"}
            </h1>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            {!setupComplete && (
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Owner Name"
                className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Staff Gmail"
              className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
            />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={
                setupComplete
                  ? "One-Time Code (optional)"
                  : "Owner Setup Code (BIPLOB-OWNER-2026)"
              }
              className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 font-mono-code text-xs"
            />
            {authError && (
              <p className="text-xs font-semibold text-[#DC2626]">{authError}</p>
            )}
            <button
              type="submit"
              className="btn-chess-primary h-11 w-full rounded-xl text-sm font-bold text-white"
            >
              {setupComplete ? "Sign In" : "Create Owner Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2DA] pb-4">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0F766E]">
            <Shield className="h-3 w-3" />
            {me.role}
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold text-[#181715]">
            Biplab Control Studio
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadStudioData(token)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              window.localStorage.removeItem("cga_admin_token_v1");
              setToken(null);
              setMe(null);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-bold text-[#B91C1C]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["orders", `Orders (${orders.length})`],
            ["payment", "UPI & QR"],
            ["site", "Site & Banner"],
            ...(me.role === "owner" ? [["staff", "Staff & OTC"] as const] : []),
            ["ratings", `Ratings (${ratings.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === key
                ? "bg-[#181715] text-white"
                : "border border-[#E5E2DA] bg-white text-[#4A4741]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="space-y-3">
          {orders.length === 0 && (
            <p className="chess-panel rounded-2xl p-6 text-sm text-[#706B61]">
              No payment orders yet.
            </p>
          )}
          {orders.map((o) => (
            <div
              key={o.id}
              className="chess-panel flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#181715]">{o.itemTitle}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      o.status === "approved"
                        ? "bg-[#DCFCE7] text-[#15803D]"
                        : o.status === "rejected"
                          ? "bg-[#FEE2E2] text-[#B91C1C]"
                          : "bg-[#FEF3C7] text-[#B45309]"
                    }`}
                  >
                    {o.status}
                  </span>
                </div>
                <p className="text-xs text-[#4A4741]">
                  {o.userName} ({o.userEmail}) · UTR:{" "}
                  <strong className="font-mono-code">{o.utrNumber}</strong> · ₹
                  {o.amountPaidInr}
                </p>
                {o.buyerMessage && (
                  <p className="text-xs italic text-[#706B61]">
                    Note: {o.buyerMessage}
                  </p>
                )}
              </div>

              {o.status === "pending" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(o.id, "approved")}
                    className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#0F766E] px-3 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(o.id, "rejected")}
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-bold text-[#B91C1C]"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "payment" && paymentConfig && (
        <form
          onSubmit={savePaymentConfig}
          className="chess-panel max-w-lg space-y-4 rounded-2xl p-5"
        >
          <div>
            <label className="mb-1 block text-xs font-bold">UPI ID</label>
            <input
              type="text"
              value={paymentConfig.upiId}
              onChange={(e) =>
                setPaymentConfig({ ...paymentConfig, upiId: e.target.value })
              }
              className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Upload QR Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === "string") {
                    setPaymentConfig({
                      ...paymentConfig,
                      qrImageDataUrl: reader.result,
                    });
                  }
                };
                reader.readAsDataURL(file);
              }}
              className="text-xs"
            />
          </div>
          <button
            type="submit"
            className="btn-chess-primary h-10 rounded-xl px-5 text-xs font-bold text-white"
          >
            Save UPI Settings
          </button>
        </form>
      )}

      {tab === "site" && siteConfig && (
        <form
          onSubmit={saveSiteConfig}
          className="chess-panel max-w-lg space-y-4 rounded-2xl p-5"
        >
          <label className="flex items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={siteConfig.promoBannerEnabled}
              onChange={(e) =>
                setSiteConfig({
                  ...siteConfig,
                  promoBannerEnabled: e.target.checked,
                })
              }
            />
            Enable Top Promo Banner
          </label>
          <input
            type="text"
            value={siteConfig.promoBannerTextEn}
            onChange={(e) =>
              setSiteConfig({ ...siteConfig, promoBannerTextEn: e.target.value })
            }
            placeholder="Promo Banner Text (English)"
            className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
          />
          <input
            type="text"
            value={siteConfig.promoBannerTextBn}
            onChange={(e) =>
              setSiteConfig({ ...siteConfig, promoBannerTextBn: e.target.value })
            }
            placeholder="Promo Banner Text (Bangla)"
            className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
          />
          <button
            type="submit"
            className="btn-chess-primary h-10 rounded-xl px-5 text-xs font-bold text-white"
          >
            Save Site Settings
          </button>
        </form>
      )}

      {tab === "staff" && me.role === "owner" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="chess-panel space-y-4 rounded-2xl p-5">
            <h2 className="font-display text-base font-bold">
              Owner One-Time Code (OTC)
            </h2>
            {activeOtc && (
              <p className="rounded-xl bg-[#FAF8F3] p-3 font-mono-code text-sm font-bold text-[#0F766E]">
                {activeOtc.code}
              </p>
            )}
            <button
              type="button"
              onClick={generateOtc}
              className="btn-chess-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold text-white"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Generate OTC
            </button>

            <div className="space-y-2 border-t border-[#E5E2DA] pt-4">
              {staffList.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-[#E5E2DA] px-3 py-2 text-xs"
                >
                  <span>
                    <strong>{s.name}</strong> ({s.role}) — {s.email}
                  </span>
                  {s.role !== "owner" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin-auth", {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                          },
                          body: JSON.stringify({ action: "remove_admin", id: s.id }),
                        });
                        await loadStudioData(token);
                      }}
                      className="text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={createAdmin}
            className="chess-panel space-y-3 rounded-2xl p-5"
          >
            <h2 className="font-display text-base font-bold">Add Admin</h2>
            <input
              type="text"
              required
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="Admin Name"
              className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
            />
            <input
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="Admin Gmail"
              className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newAdminPass}
              onChange={(e) => setNewAdminPass(e.target.value)}
              placeholder="Password"
              className="h-10 w-full rounded-xl border border-[#E5E2DA] px-3 text-sm"
            />
            <button
              type="submit"
              className="btn-chess-primary h-10 w-full rounded-xl text-xs font-bold text-white"
            >
              Create Admin
            </button>
          </form>
        </div>
      )}

      {tab === "ratings" && (
        <div className="space-y-3">
          {ratings.map((r) => (
            <div key={r.id} className="chess-panel rounded-2xl p-4">
              <div className="flex items-center gap-1 text-[#D97706]">
                {Array.from({ length: r.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-current" />
                ))}
              </div>
              {r.comment && (
                <p className="mt-2 text-xs text-[#181715]">{r.comment}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
