"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Crown,
  KeyRound,
  LogOut,
  Palette,
  Plus,
  QrCode,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import { FREE_MINI_PDF, PDF_PLAYBOOKS } from "@/data/catalog";
import type {
  AdminPermissions,
  CouponCode,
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

const BOARD_CHOICES = [
  "green",
  "blue",
  "icy_sea",
  "tournament",
  "walnut",
  "brown",
  "dark_wood",
  "newspaper",
];
const PIECE_CHOICES = ["neo", "classic", "alpha", "club", "wood", "modern"];
const SOUND_CHOICES = ["beat", "nature", "newspaper", "space", "lolz", "silly"];

export default function BiplabStudioPage() {
  const { showToast, updateBoardSettings } = useAcademyStore();
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<StaffMember | null>(null);
  const [setupComplete, setSetupComplete] = useState(true);
  const [tab, setTab] = useState<
    "orders" | "payment" | "branding" | "assets" | "playbooks" | "staff" | "ratings"
  >("orders");

  // Auth form
  const [email, setEmail] = useState("");
  const [name, setName] = useState("Biplob");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  // Studio data
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [orderFilter, setOrderFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [coupons, setCoupons] = useState<CouponCode[]>([]);
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponDiscount, setNewCouponDiscount] = useState("20");

  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [activeOtc, setActiveOtc] = useState<{ code: string; expiresAt: string } | null>(null);
  const [ratings, setRatings] = useState<SiteRating[]>([]);

  // New admin form with granular permissions
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminPass, setNewAdminPass] = useState("");
  const [newPerms, setNewPerms] = useState<AdminPermissions>({
    canApprovePayments: true,
    canManagePdfs: false,
    canManageLessons: false,
    canManageBranding: false,
    canManageAssets: false,
  });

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
    if (payRes.ok) {
      const pJson = await payRes.json();
      setPaymentConfig(pJson.config || null);
      setCoupons(pJson.coupons || []);
    }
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
    await loadStudioData(data.token);
  };

  const updateOrderStatus = async (orderId: string, status: "approved" | "rejected") => {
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
    } else {
      showToast({ type: "error", title: "Permission denied or failed" });
    }
  };

  const savePaymentAndCoupons = async (nextCoupons = coupons) => {
    if (!token || !paymentConfig) return;
    const res = await fetch("/api/payment-config", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ...paymentConfig, coupons: nextCoupons }),
    });
    if (res.ok) {
      const d = await res.json();
      setCoupons(d.coupons || nextCoupons);
      showToast({ type: "success", title: "Payment & Coupons saved" });
    } else {
      showToast({ type: "error", title: "Only Owner can edit UPI & Coupons" });
    }
  };

  const saveSiteConfig = async (e?: React.FormEvent) => {
    e?.preventDefault();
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
      updateBoardSettings({
        boardTheme: siteConfig.defaultBoardTheme,
        pieceSet: siteConfig.defaultPieceSet,
        soundTheme: siteConfig.defaultSoundTheme,
      });
      showToast({ type: "success", title: "Settings saved" });
    } else {
      showToast({ type: "error", title: "Failed to save settings" });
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
        permissions: newPerms,
      }),
    });
    if (res.ok) {
      setNewAdminEmail("");
      setNewAdminName("");
      setNewAdminPass("");
      showToast({ type: "success", title: "Admin added" });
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
            <Crown className="mx-auto h-8 w-8 text-[#15803D]" />
            <h1 className="font-display mt-2 text-xl font-bold text-[#0F172A]">
              {setupComplete ? "Owner & Admin Studio" : "First-Time Owner Setup"}
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              Role-protected control panel for Chess Gambit
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            {!setupComplete && (
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Owner Name"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Staff Gmail"
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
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
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 font-mono-code text-xs"
            />
            {authError && (
              <p className="text-xs font-semibold text-[#DC2626]">{authError}</p>
            )}
            <button
              type="submit"
              className="btn-chess-primary h-11 w-full rounded-xl text-sm font-bold"
            >
              {setupComplete ? "Sign In" : "Create Owner Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const isOwner = me.role === "owner";
  const filteredOrders =
    orderFilter === "all" ? orders : orders.filter((o) => o.status === orderFilter);

  const tabs = [
    { key: "orders" as const, label: `1. Orders (${orders.length})`, icon: CheckCircle2, allowed: isOwner || me.permissions.canApprovePayments },
    { key: "payment" as const, label: "2. UPI & Coupons", icon: QrCode, allowed: isOwner },
    { key: "branding" as const, label: "3. Branding & Links", icon: Palette, allowed: isOwner || me.permissions.canManageBranding },
    { key: "assets" as const, label: "4. Chess Assets", icon: SlidersHorizontal, allowed: isOwner || me.permissions.canManageAssets },
    { key: "playbooks" as const, label: "5. Playbooks", icon: BookOpen, allowed: isOwner || me.permissions.canManagePdfs },
    { key: "staff" as const, label: "6. Staff & OTC", icon: KeyRound, allowed: isOwner },
    { key: "ratings" as const, label: `7. Ratings (${ratings.length})`, icon: Star, allowed: true },
  ].filter((t) => t.allowed);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#15803D]">
            <Shield className="h-3 w-3" />
            {me.role} · {me.name}
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold text-[#0F172A]">
            Biplab Control Studio (7 Sections)
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadStudioData(token)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-bold"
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

      {/* 7-Section Navigation Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
                tab === t.key
                  ? "bg-[#15803D] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#475569]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. ORDERS & PAYMENTS */}
      {tab === "orders" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {(["all", "pending", "approved", "rejected"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setOrderFilter(f)}
                className={`rounded-lg px-3 py-1 text-xs font-bold capitalize ${
                  orderFilter === f
                    ? "bg-[#0F172A] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#64748B]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <p className="chess-panel rounded-xl p-6 text-sm text-[#64748B]">
              No matching orders.
            </p>
          ) : (
            filteredOrders.map((o) => (
              <div
                key={o.id}
                className="chess-panel flex flex-col justify-between gap-4 rounded-xl p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#0F172A]">{o.itemTitle}</span>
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
                  <p className="text-xs text-[#475569]">
                    {o.userName} ({o.userEmail}) · UTR:{" "}
                    <strong className="font-mono-code">{o.utrNumber}</strong> · Paid ₹
                    {o.amountPaidInr} (Expected ₹{o.expectedAmountInr})
                  </p>
                  {o.buyerMessage && (
                    <p className="text-xs italic text-[#64748B]">
                      Note: {o.buyerMessage}
                    </p>
                  )}
                </div>

                {o.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(o.id, "approved")}
                      className="btn-chess-primary inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-bold"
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
            ))
          )}
        </div>
      )}

      {/* 2. UPI, QR & COUPONS (OWNER ONLY) */}
      {tab === "payment" && isOwner && paymentConfig && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              savePaymentAndCoupons();
            }}
            className="chess-panel space-y-4 rounded-xl p-5"
          >
            <h2 className="font-display text-base font-bold">UPI & QR Setup</h2>
            <input
              type="text"
              value={paymentConfig.upiId}
              onChange={(e) =>
                setPaymentConfig({ ...paymentConfig, upiId: e.target.value })
              }
              placeholder="UPI ID"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
            />
            <input
              type="text"
              value={paymentConfig.merchantName}
              onChange={(e) =>
                setPaymentConfig({ ...paymentConfig, merchantName: e.target.value })
              }
              placeholder="Merchant Name"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
            />
            <input
              type="text"
              value={paymentConfig.whatsappSupport}
              onChange={(e) =>
                setPaymentConfig({
                  ...paymentConfig,
                  whatsappSupport: e.target.value,
                })
              }
              placeholder="WhatsApp Support"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
            />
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
              className="btn-chess-primary h-10 rounded-xl px-5 text-xs font-bold"
            >
              Save UPI Settings
            </button>
          </form>

          <div className="chess-panel space-y-4 rounded-xl p-5">
            <h2 className="font-display text-base font-bold">Coupon Codes</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                placeholder="Code (e.g. SAVE15)"
                className="h-10 flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3 font-mono-code text-xs"
              />
              <input
                type="number"
                value={newCouponDiscount}
                onChange={(e) => setNewCouponDiscount(e.target.value)}
                placeholder="₹ Off"
                className="h-10 w-20 rounded-xl border border-[#E2E8F0] bg-white px-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCouponCode.trim()) return;
                  const next = [
                    ...coupons.filter((c) => c.code !== newCouponCode.trim()),
                    {
                      code: newCouponCode.trim(),
                      discountInr: Number(newCouponDiscount) || 10,
                      active: true,
                    },
                  ];
                  setNewCouponCode("");
                  savePaymentAndCoupons(next);
                }}
                className="btn-chess-primary inline-flex h-10 items-center gap-1 rounded-xl px-3 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.code}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
                >
                  <span>
                    <strong className="font-mono-code">{c.code}</strong> — ₹
                    {c.discountInr} off
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      savePaymentAndCoupons(coupons.filter((x) => x.code !== c.code))
                    }
                    className="text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. SITE & BRANDING */}
      {tab === "branding" && siteConfig && (
        <form
          onSubmit={saveSiteConfig}
          className="chess-panel max-w-xl space-y-4 rounded-xl p-5"
        >
          <h2 className="font-display text-base font-bold">
            Site, Banner & Social Links
          </h2>
          <input
            type="text"
            value={siteConfig.brandName}
            onChange={(e) =>
              setSiteConfig({ ...siteConfig, brandName: e.target.value })
            }
            placeholder="Brand Name"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
          />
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
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
          />
          <input
            type="text"
            value={siteConfig.promoBannerTextBn}
            onChange={(e) =>
              setSiteConfig({ ...siteConfig, promoBannerTextBn: e.target.value })
            }
            placeholder="Promo Banner Text (Bangla)"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
          />
          <input
            type="url"
            value={siteConfig.youtubeUrl}
            onChange={(e) =>
              setSiteConfig({ ...siteConfig, youtubeUrl: e.target.value })
            }
            placeholder="YouTube URL"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
          />
          <input
            type="url"
            value={siteConfig.instagramUrl}
            onChange={(e) =>
              setSiteConfig({ ...siteConfig, instagramUrl: e.target.value })
            }
            placeholder="Instagram URL"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-bold text-[#B45309]">
            <input
              type="checkbox"
              checked={siteConfig.maintenanceMode}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, maintenanceMode: e.target.checked })
              }
            />
            Maintenance Mode Banner
          </label>
          <button
            type="submit"
            className="btn-chess-primary h-10 rounded-xl px-5 text-xs font-bold"
          >
            Save Branding
          </button>
        </form>
      )}

      {/* 4. CHESS ASSETS STUDIO */}
      {tab === "assets" && siteConfig && (
        <div className="chess-panel max-w-xl space-y-5 rounded-xl p-5">
          <h2 className="font-display text-base font-bold">
            Default Board, Pieces & Sound
          </h2>
          <div>
            <p className="mb-2 text-xs font-bold">Default Board Theme</p>
            <div className="grid grid-cols-4 gap-2">
              {BOARD_CHOICES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSiteConfig({ ...siteConfig, defaultBoardTheme: b })}
                  className={`rounded-xl border p-1.5 text-center text-[11px] font-bold capitalize ${
                    siteConfig.defaultBoardTheme === b
                      ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D]"
                      : "border-[#E2E8F0] bg-white"
                  }`}
                >
                  {b.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold">Default Piece Set</p>
            <div className="grid grid-cols-3 gap-2">
              {PIECE_CHOICES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSiteConfig({ ...siteConfig, defaultPieceSet: p })}
                  className={`rounded-xl border p-2 text-xs font-bold capitalize ${
                    siteConfig.defaultPieceSet === p
                      ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D]"
                      : "border-[#E2E8F0] bg-white"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold">Default Sound Pack</p>
            <div className="flex flex-wrap gap-2">
              {SOUND_CHOICES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSiteConfig({ ...siteConfig, defaultSoundTheme: s })}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold capitalize ${
                    siteConfig.defaultSoundTheme === s
                      ? "border-[#15803D] bg-[#15803D] text-white"
                      : "border-[#E2E8F0] bg-white"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => saveSiteConfig()}
            className="btn-chess-primary h-10 rounded-xl px-5 text-xs font-bold"
          >
            Apply Assets
          </button>
        </div>
      )}

      {/* 5. PLAYBOOKS OVERVIEW */}
      {tab === "playbooks" && (
        <div className="space-y-3">
          {[FREE_MINI_PDF, ...PDF_PLAYBOOKS].map((p) => (
            <div
              key={p.id}
              className="chess-panel flex items-center justify-between rounded-xl p-4"
            >
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">{p.title.en}</h3>
                <p className="text-xs text-[#64748B]">
                  {p.category} · {p.pageCount}p · Drill: {p.linkedDrillSlug || "None"}
                </p>
              </div>
              <span className="rounded-lg bg-[#FEF3C7] px-3 py-1 font-mono-code text-xs font-bold text-[#B45309]">
                {p.priceInr === 0 ? "FREE" : `₹${p.priceInr}`}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 6. STAFF, ROLES & OTC (OWNER ONLY) */}
      {tab === "staff" && isOwner && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="chess-panel space-y-4 rounded-xl p-5">
            <h2 className="font-display text-base font-bold">
              Owner One-Time Code (OTC)
            </h2>
            {activeOtc && (
              <p className="rounded-xl bg-white p-3 font-mono-code text-sm font-bold text-[#15803D]">
                {activeOtc.code}
              </p>
            )}
            <button
              type="button"
              onClick={generateOtc}
              className="btn-chess-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Generate OTC
            </button>

            <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
              {staffList.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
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

          <form onSubmit={createAdmin} className="chess-panel space-y-3 rounded-xl p-5">
            <h2 className="font-display text-base font-bold">
              Add Admin & Assign Roles
            </h2>
            <input
              type="text"
              required
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="Admin Name"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
            />
            <input
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="Admin Gmail"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newAdminPass}
              onChange={(e) => setNewAdminPass(e.target.value)}
              placeholder="Password"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
            />

            <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs font-semibold">
              {(
                [
                  ["canApprovePayments", "Approve / Reject Payments"],
                  ["canManagePdfs", "Manage Playbooks"],
                  ["canManageLessons", "Manage Lessons & Drills"],
                  ["canManageBranding", "Manage Branding & Banners"],
                  ["canManageAssets", "Manage Board & Sound Assets"],
                ] as const
              ).map(([permKey, label]) => (
                <label key={permKey} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newPerms[permKey]}
                    onChange={(e) =>
                      setNewPerms({ ...newPerms, [permKey]: e.target.checked })
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <button
              type="submit"
              className="btn-chess-primary h-10 w-full rounded-xl text-xs font-bold"
            >
              Create Admin
            </button>
          </form>
        </div>
      )}

      {/* 7. RATINGS */}
      {tab === "ratings" && (
        <div className="space-y-3">
          {ratings.length === 0 ? (
            <p className="chess-panel rounded-xl p-6 text-sm text-[#64748B]">
              No user ratings submitted yet.
            </p>
          ) : (
            ratings.map((r) => (
              <div key={r.id} className="chess-panel rounded-xl p-4">
                <div className="flex items-center gap-1 text-[#F59E0B]">
                  {Array.from({ length: r.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                {r.comment && (
                  <p className="mt-2 text-xs text-[#0F172A]">{r.comment}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
