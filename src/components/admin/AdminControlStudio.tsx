"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Crown,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { FREE_MINI_PDF, PDF_PLAYBOOKS } from "@/data/catalog";
import type {
  AdminPermissions,
  AuditLogEntry,
  CouponCode,
  PaymentConfig,
  PaymentOrder,
  PlaybookOverride,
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

interface AdminUserRow {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  age?: number;
  emailVerified: boolean;
  provider: "google" | "email" | "phone";
  createdAt: string;
  orderCount: number;
  approvedCount: number;
}

const BOARD_CHOICES = [
  "metal",
  "walnut",
  "dark_wood",
  "burled_wood",
  "tournament",
  "green",
  "blue",
  "icy_sea",
  "brown",
  "newspaper",
];
const PIECE_CHOICES = ["neo_wood", "wood", "neo", "classic", "alpha", "club", "modern"];
const SOUND_CHOICES = ["beat", "nature", "newspaper", "space", "lolz", "silly"];

export function AdminControlStudio() {
  const { showToast, updateBoardSettings } = useAcademyStore();
  const [me, setMe] = useState<StaffMember | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [setupComplete, setSetupComplete] = useState(true);
  const [tab, setTab] = useState<
    | "orders"
    | "users"
    | "payment"
    | "branding"
    | "assets"
    | "playbooks"
    | "staff"
    | "security"
    | "ratings"
  >("orders");

  // Auth form
  const [useOtcMode, setUseOtcMode] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("Biplob");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Studio data
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [orderFilter, setOrderFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [previewShot, setPreviewShot] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState("");

  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [coupons, setCoupons] = useState<CouponCode[]>([]);
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponDiscount, setNewCouponDiscount] = useState("20");

  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [playbookOverrides, setPlaybookOverrides] = useState<
    Record<string, PlaybookOverride>
  >({});
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [activeOtc, setActiveOtc] = useState<{
    code: string;
    expiresAt: string;
  } | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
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

  const loadStudioData = useCallback(async () => {
    try {
      const meRes = await fetch("/api/admin-auth", { credentials: "same-origin" });
      if (!meRes.ok) {
        setMe(null);
        return;
      }

      const meData = await meRes.json();
      setMe(meData.me);
      setStaffList(meData.staff || []);
      setActiveOtc(meData.activeOtc || null);
      setAuditLogs(meData.auditLogs || []);

      const [ordRes, payRes, cmsRes, ratRes, usrRes] = await Promise.all([
        fetch("/api/orders", { credentials: "same-origin" }),
        fetch("/api/payment-config", { credentials: "same-origin" }),
        fetch("/api/cms", { credentials: "same-origin" }),
        fetch("/api/ratings", { credentials: "same-origin" }),
        fetch("/api/admin-users", { credentials: "same-origin" }),
      ]);

      if (ordRes.ok) setOrders((await ordRes.json()).orders || []);
      if (payRes.ok) {
        const pJson = await payRes.json();
        setPaymentConfig(pJson.config || null);
        setCoupons(pJson.coupons || []);
      }
      if (cmsRes.ok) {
        const cmsJson = await cmsRes.json();
        setSiteConfig(cmsJson.site || null);
        setPlaybookOverrides(cmsJson.playbookOverrides || {});
      }
      if (ratRes.ok) setRatings((await ratRes.json()).ratings || []);
      if (usrRes.ok) setUsers((await usrRes.json()).users || []);
    } finally {
      setCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    // Remove any legacy localStorage token for strict HttpOnly cookie security
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("cga_admin_token_v1");
    }

    fetch("/api/admin-auth?status=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { setupComplete?: boolean } | null) => {
        if (d && typeof d.setupComplete === "boolean") {
          setSetupComplete(d.setupComplete);
        }
      })
      .catch(() => {});

    loadStudioData().catch(() => setCheckingSession(false));
  }, [loadStudioData]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmittingAuth(true);
    try {
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        credentials: "same-origin",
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
      if (!res.ok || !data.authenticated) {
        setAuthError(data.error || "Authentication failed.");
        return;
      }
      setPassword("");
      setCode("");
      await loadStudioData();
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin-auth", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setMe(null);
    setOrders([]);
    setUsers([]);
    setAuditLogs([]);
    showToast({ type: "success", title: "Signed out securely" });
  };

  const updateOrderStatus = async (
    orderId: string,
    status: "approved" | "rejected"
  ) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      showToast({ type: "success", title: `Order ${status}` });
      await loadStudioData();
    } else {
      showToast({ type: "error", title: "Permission denied or failed" });
    }
  };

  const toggleUserVerified = async (userId: string, nextVerified: boolean) => {
    const res = await fetch("/api/admin-users", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, emailVerified: nextVerified }),
    });
    if (res.ok) {
      showToast({
        type: "success",
        title: nextVerified ? "User verified" : "Verification revoked",
      });
      await loadStudioData();
    } else {
      const d = await res.json();
      showToast({ type: "error", title: d.error || "Failed" });
    }
  };

  const savePaymentAndCoupons = async (
    nextCoupons = coupons,
    overrideConfig?: PaymentConfig
  ) => {
    const cfgToSave = overrideConfig || paymentConfig;
    if (!cfgToSave) return;
    const res = await fetch("/api/payment-config", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cfgToSave, coupons: nextCoupons }),
    });
    if (res.ok) {
      const d = await res.json();
      if (d.config) setPaymentConfig(d.config);
      setCoupons(d.coupons || nextCoupons);
      showToast({ type: "success", title: "Payment & QR saved live!" });
    } else {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      showToast({
        type: "error",
        title: errData.error || "Failed to save payment config",
      });
    }
  };

  const saveSiteConfig = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!siteConfig) return;
    const res = await fetch("/api/cms", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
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
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "generate_otc" }),
    });
    if (res.ok) {
      const data = await res.json();
      setActiveOtc(data.activeOtc);
      showToast({ type: "success", title: "Single-Use OTC generated" });
      await loadStudioData();
    }
  };

  const revokeOtc = async () => {
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_otc" }),
    });
    if (res.ok) {
      setActiveOtc(null);
      showToast({ type: "success", title: "Active OTC revoked" });
      await loadStudioData();
    }
  };

  const revokeAllSessions = async () => {
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_all_sessions" }),
    });
    if (res.ok) {
      setMe(null);
      showToast({ type: "success", title: "All staff sessions invalidated" });
    }
  };

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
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
      await loadStudioData();
    } else {
      const d = await res.json();
      showToast({ type: "error", title: d.error || "Failed" });
    }
  };

  const stats = useMemo(() => {
    const approved = orders.filter((o) => o.status === "approved");
    const pending = orders.filter((o) => o.status === "pending");
    const revenue = approved.reduce((acc, o) => acc + (o.expectedAmountInr || 0), 0);
    const avgRating = ratings.length
      ? (ratings.reduce((acc, r) => acc + r.rating, 0) / ratings.length).toFixed(1)
      : "—";
    return {
      revenue,
      pendingCount: pending.length,
      approvedCount: approved.length,
      userCount: users.length,
      avgRating,
    };
  }, [orders, ratings, users]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== "all" && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.utrNumber.toLowerCase().includes(q) ||
        o.userEmail.toLowerCase().includes(q) ||
        o.userName.toLowerCase().includes(q) ||
        o.itemTitle.toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, orderSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        (u.username || "").toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  if (checkingSession) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm font-semibold text-[#64748B]">
        Verifying secure admin session...
      </div>
    );
  }

  if (!me) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="chess-panel rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <div className="mb-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCFCE7]">
              <Crown className="h-6 w-6 text-[#15803D]" />
            </div>
            <h1 className="font-display mt-3 text-xl font-bold text-[#0F172A]">
              {setupComplete ? "Secure Admin Studio" : "First-Time Owner Setup"}
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              Protected by HttpOnly Strict Cookie, Rate Limiter & Audit Logging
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
            {(!setupComplete || !useOtcMode) && (
              <>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Staff Gmail"
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                />
                <input
                  type="password"
                  required
                  minLength={setupComplete ? 6 : 8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    setupComplete
                      ? "Password"
                      : "Strong Password (min 8 chars)"
                  }
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                />
              </>
            )}
            {(!setupComplete || useOtcMode) && (
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={
                  setupComplete
                    ? "Enter One-Time Code (OTC)"
                    : "Owner Setup Code"
                }
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 font-mono-code text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            )}
            {setupComplete && (
              <button
                type="button"
                onClick={() => {
                  setUseOtcMode((v) => !v);
                  setAuthError(null);
                }}
                className="text-xs font-semibold text-[#15803D] hover:underline"
              >
                {useOtcMode
                  ? "Sign in with Gmail & Password instead"
                  : "Forgot password? Use One-Time Code (OTC)"}
              </button>
            )}
            {authError && (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#DC2626]">
                {authError}
              </div>
            )}
            <button
              type="submit"
              disabled={submittingAuth}
              className="btn-chess-primary h-11 w-full rounded-xl text-sm font-bold disabled:opacity-60"
            >
              {submittingAuth
                ? "Verifying..."
                : setupComplete
                  ? "Sign In Securely"
                  : "Create Owner Account"}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#64748B]">
            <Lock className="h-3.5 w-3.5 text-[#15803D]" />
            5-attempt brute-force lockout active
          </div>
        </div>
      </div>
    );
  }

  const isOwner = me.role === "owner";

  const tabs = [
    {
      key: "orders" as const,
      label: `Orders (${orders.length})`,
      icon: CheckCircle2,
      allowed: isOwner || me.permissions.canApprovePayments,
    },
    {
      key: "users" as const,
      label: `Users (${users.length})`,
      icon: Users,
      allowed: isOwner || me.permissions.canApprovePayments,
    },
    {
      key: "payment" as const,
      label: "UPI & Coupons",
      icon: QrCode,
      allowed: isOwner,
    },
    {
      key: "branding" as const,
      label: "Branding",
      icon: Palette,
      allowed: isOwner || me.permissions.canManageBranding,
    },
    {
      key: "assets" as const,
      label: "Chess Assets",
      icon: SlidersHorizontal,
      allowed: isOwner || me.permissions.canManageAssets,
    },
    {
      key: "playbooks" as const,
      label: "Playbooks",
      icon: BookOpen,
      allowed: isOwner || me.permissions.canManagePdfs,
    },
    {
      key: "staff" as const,
      label: "Staff & OTC",
      icon: KeyRound,
      allowed: isOwner,
    },
    {
      key: "security" as const,
      label: `Security (${auditLogs.length})`,
      icon: ShieldCheck,
      allowed: isOwner,
    },
    {
      key: "ratings" as const,
      label: `Ratings (${ratings.length})`,
      icon: Star,
      allowed: true,
    },
  ].filter((t) => t.allowed);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#15803D]">
              <Shield className="h-3 w-3" />
              {me.role} · {me.name}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10px] font-semibold text-[#334155]">
              <Lock className="h-3 w-3 text-[#15803D]" />
              HttpOnly Session
            </span>
          </div>
          <h1 className="font-display mt-1 text-2xl font-bold text-[#0F172A]">
            Chess Gambit Admin Studio
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadStudioData()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-bold text-[#B91C1C]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Approved Revenue
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#15803D]">
            ₹{stats.revenue}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {stats.approvedCount} paid orders
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Pending Review
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#B45309]">
            {stats.pendingCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Awaiting UTR check</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Registered Users
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
            {stats.userCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Verified & active</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Avg Rating
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
            {stats.avgRating} ★
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {ratings.length} total reviews
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === t.key
                  ? "bg-[#15803D] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(["all", "pending", "approved", "rejected"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOrderFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${
                    orderFilter === f
                      ? "bg-[#0F172A] text-white"
                      : "border border-[#E2E8F0] bg-white text-[#64748B]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search UTR, email, name..."
                className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-3 text-xs"
              />
            </div>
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

                <div className="flex flex-wrap items-center gap-2">
                  {o.screenshotDataUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewShot(o.screenshotDataUrl || null)}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Receipt
                    </button>
                  )}
                  {o.status === "pending" && (
                    <>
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
                    </>
                  )}
                  {isOwner && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/orders?orderId=${encodeURIComponent(o.id)}`,
                          { method: "DELETE", credentials: "same-origin" }
                        );
                        if (res.ok) {
                          showToast({ type: "success", title: "Order deleted" });
                          loadStudioData();
                        }
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2]"
                      title="Delete Order"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 2. USERS & VERIFICATION */}
      {tab === "users" && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search user name or email..."
              className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-3 text-xs"
            />
          </div>

          {filteredUsers.length === 0 ? (
            <p className="chess-panel rounded-xl p-6 text-sm text-[#64748B]">
              No registered users found.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className="chess-panel flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#0F172A]">{u.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          u.emailVerified
                            ? "bg-[#DCFCE7] text-[#15803D]"
                            : "bg-[#FEF3C7] text-[#B45309]"
                        }`}
                      >
                        {u.emailVerified ? "Verified" : "Unverified"}
                      </span>
                      <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#475569]">
                        {u.provider}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {u.email} · Orders: {u.orderCount} ({u.approvedCount} approved)
                    </p>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleUserVerified(u.id, !u.emailVerified)}
                        className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A]"
                      >
                        {u.emailVerified ? "Revoke Verify" : "Verify Email"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(
                            `/api/admin-users?userId=${encodeURIComponent(u.id)}`,
                            { method: "DELETE", credentials: "same-origin" }
                          );
                          if (res.ok) {
                            showToast({ type: "success", title: "User deleted" });
                            loadStudioData();
                          }
                        }}
                        className="inline-flex h-8 items-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-xs font-bold text-[#DC2626]"
                        title="Delete User"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. UPI, QR & COUPONS (OWNER ONLY) */}
      {tab === "payment" && isOwner && paymentConfig && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="chess-panel space-y-3 rounded-2xl p-5">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              UPI & QR Settings
            </h2>
            <input
              type="text"
              value={paymentConfig.upiId}
              onChange={(e) =>
                setPaymentConfig({ ...paymentConfig, upiId: e.target.value })
              }
              placeholder="UPI ID"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <input
              type="text"
              value={paymentConfig.merchantName}
              onChange={(e) =>
                setPaymentConfig({ ...paymentConfig, merchantName: e.target.value })
              }
              placeholder="Merchant Name"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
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
              className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <textarea
              value={paymentConfig.instructionsEn}
              onChange={(e) =>
                setPaymentConfig({
                  ...paymentConfig,
                  instructionsEn: e.target.value,
                })
              }
              placeholder="Payment Instructions (English)"
              className="h-20 w-full rounded-xl border border-[#E2E8F0] p-3 text-xs"
            />
            <textarea
              value={paymentConfig.instructionsBn}
              onChange={(e) =>
                setPaymentConfig({
                  ...paymentConfig,
                  instructionsBn: e.target.value,
                })
              }
              placeholder="Payment Instructions (Bengali)"
              className="h-20 w-full rounded-xl border border-[#E2E8F0] p-3 text-xs"
            />
            <label className="block text-xs font-bold text-[#475569]">
              Upload QR Image (Auto-saves)
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result !== "string") return;
                    const img = new Image();
                    img.onload = () => {
                      const maxDim = 420;
                      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                      const canvas = document.createElement("canvas");
                      canvas.width = Math.max(1, Math.round(img.width * scale));
                      canvas.height = Math.max(1, Math.round(img.height * scale));
                      const ctx = canvas.getContext("2d");
                      if (!ctx) return;
                      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                      const compressed = canvas.toDataURL("image/png");
                      const nextCfg = {
                        ...paymentConfig,
                        qrImageDataUrl: compressed,
                      };
                      setPaymentConfig(nextCfg);
                      void savePaymentAndCoupons(coupons, nextCfg);
                    };
                    img.src = reader.result;
                  };
                  reader.readAsDataURL(file);
                }}
                className="mt-1 block w-full text-xs"
              />
            </label>
            {paymentConfig.qrImageDataUrl && (
              <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <img
                  src={paymentConfig.qrImageDataUrl}
                  alt="Uploaded UPI QR Preview"
                  className="h-24 w-24 rounded-lg border border-[#E2E8F0] bg-white object-contain p-1"
                />
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#15803D]">
                    QR Code Active on Checkout
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const nextCfg = { ...paymentConfig, qrImageDataUrl: null };
                      setPaymentConfig(nextCfg);
                      void savePaymentAndCoupons(coupons, nextCfg);
                    }}
                    className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-bold text-[#DC2626]"
                  >
                    Remove QR
                  </button>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => savePaymentAndCoupons(coupons)}
              className="btn-chess-primary h-10 w-full rounded-xl text-xs font-bold"
            >
              Save UPI & QR
            </button>
          </div>

          <div className="chess-panel space-y-3 rounded-2xl p-5">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Promo Coupon Codes
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                placeholder="CODE (e.g. BIPLOB25)"
                className="h-10 flex-1 rounded-xl border border-[#E2E8F0] px-3 text-xs font-bold"
              />
              <input
                type="number"
                value={newCouponDiscount}
                onChange={(e) => setNewCouponDiscount(e.target.value)}
                placeholder="₹ Off"
                className="h-10 w-20 rounded-xl border border-[#E2E8F0] px-3 text-xs font-bold"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCouponCode.trim()) return;
                  const next = [
                    ...coupons,
                    {
                      code: newCouponCode.trim().toUpperCase(),
                      discountInr: Math.max(1, Number(newCouponDiscount) || 10),
                      active: true,
                    },
                  ];
                  setCoupons(next);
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
              {coupons.map((c, idx) => (
                <div
                  key={`${c.code}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
                >
                  <div>
                    <strong className="font-mono-code text-[#0F172A]">
                      {c.code}
                    </strong>{" "}
                    <span className="text-[#15803D]">(-₹{c.discountInr})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = coupons.map((item, i) =>
                          i === idx ? { ...item, active: !item.active } : item
                        );
                        setCoupons(next);
                        savePaymentAndCoupons(next);
                      }}
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        c.active
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : "bg-[#E2E8F0] text-[#64748B]"
                      }`}
                    >
                      {c.active ? "Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = coupons.filter((_, i) => i !== idx);
                        setCoupons(next);
                        savePaymentAndCoupons(next);
                      }}
                      className="text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. BRANDING, MAINTENANCE & LINKS */}
      {tab === "branding" && siteConfig && (
        <form onSubmit={saveSiteConfig} className="chess-panel space-y-4 rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Site Branding, Promo Banner & Maintenance
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={siteConfig.brandName}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, brandName: e.target.value })
              }
              placeholder="Brand Name"
              className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <input
              type="text"
              value={siteConfig.tagline}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, tagline: e.target.value })
              }
              placeholder="Tagline"
              className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <input
              type="text"
              value={siteConfig.heroTitleEn}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, heroTitleEn: e.target.value })
              }
              placeholder="Hero Title (English)"
              className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <input
              type="text"
              value={siteConfig.heroTitleBn}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, heroTitleBn: e.target.value })
              }
              placeholder="Hero Title (Bengali)"
              className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <input
              type="text"
              value={siteConfig.youtubeUrl}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, youtubeUrl: e.target.value })
              }
              placeholder="YouTube URL"
              className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <input
              type="text"
              value={siteConfig.instagramUrl}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, instagramUrl: e.target.value })
              }
              placeholder="Instagram URL"
              className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-xs font-semibold text-[#0F172A]">
            <label className="inline-flex items-center gap-2">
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
            <label className="inline-flex items-center gap-2 text-[#B91C1C]">
              <input
                type="checkbox"
                checked={siteConfig.maintenanceMode}
                onChange={(e) =>
                  setSiteConfig({
                    ...siteConfig,
                    maintenanceMode: e.target.checked,
                  })
                }
              />
              Maintenance Mode (Pause Storefront)
            </label>
          </div>

          {siteConfig.promoBannerEnabled && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={siteConfig.promoBannerTextEn}
                onChange={(e) =>
                  setSiteConfig({
                    ...siteConfig,
                    promoBannerTextEn: e.target.value,
                  })
                }
                placeholder="Promo Banner Text (EN)"
                className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm"
              />
              <input
                type="text"
                value={siteConfig.promoBannerTextBn}
                onChange={(e) =>
                  setSiteConfig({
                    ...siteConfig,
                    promoBannerTextBn: e.target.value,
                  })
                }
                placeholder="Promo Banner Text (BN)"
                className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            className="btn-chess-primary h-10 rounded-xl px-6 text-xs font-bold"
          >
            Save Branding & Links
          </button>
        </form>
      )}

      {/* 5. CHESS ASSETS */}
      {tab === "assets" && siteConfig && (
        <div className="chess-panel space-y-4 rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Global Default Board, Pieces & Sound
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Default Board Theme
              </label>
              <select
                value={siteConfig.defaultBoardTheme}
                onChange={(e) =>
                  setSiteConfig({
                    ...siteConfig,
                    defaultBoardTheme: e.target.value,
                  })
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
              >
                {BOARD_CHOICES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Default Piece Set
              </label>
              <select
                value={siteConfig.defaultPieceSet}
                onChange={(e) =>
                  setSiteConfig({
                    ...siteConfig,
                    defaultPieceSet: e.target.value,
                  })
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
              >
                {PIECE_CHOICES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">
                Default Sound Theme
              </label>
              <select
                value={siteConfig.defaultSoundTheme}
                onChange={(e) =>
                  setSiteConfig({
                    ...siteConfig,
                    defaultSoundTheme: e.target.value,
                  })
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm"
              >
                {SOUND_CHOICES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={() => saveSiteConfig()}
            className="btn-chess-primary h-10 rounded-xl px-6 text-xs font-bold"
          >
            Apply Default Chess Assets
          </button>
        </div>
      )}

      {/* 6. PLAYBOOKS (EDITABLE & HIDE/DELETE) */}
      {tab === "playbooks" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#64748B]">
              Edit prices, titles, badges, or hide/delete any playbook from the storefront.
            </p>
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/cms", {
                  method: "PUT",
                  credentials: "same-origin",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ playbookOverrides }),
                });
                if (res.ok) {
                  showToast({ type: "success", title: "Playbooks saved!" });
                } else {
                  showToast({ type: "error", title: "Permission denied" });
                }
              }}
              className="btn-chess-primary h-9 rounded-xl px-4 text-xs font-bold"
            >
              Save All Playbooks
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[FREE_MINI_PDF, ...PDF_PLAYBOOKS].map((p) => {
              const ov = playbookOverrides[p.id] || {};
              const isDeleted = Boolean(ov.deleted);
              const updateOv = (patch: Partial<PlaybookOverride>) => {
                setPlaybookOverrides((prev) => ({
                  ...prev,
                  [p.id]: { ...(prev[p.id] || {}), ...patch },
                }));
              };
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border bg-white p-4 space-y-2.5 ${
                    isDeleted
                      ? "border-[#FECACA] bg-[#FEF2F2]/40 opacity-70"
                      : "border-[#E2E8F0]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                      {p.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateOv({ deleted: !isDeleted })}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                        isDeleted
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : "bg-[#FEE2E2] text-[#B91C1C]"
                      }`}
                    >
                      {isDeleted ? "Restore" : "Hide / Delete"}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={ov.titleEn ?? p.title.en}
                    onChange={(e) => updateOv({ titleEn: e.target.value })}
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-bold text-[#0F172A]"
                    placeholder="Title (EN)"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={ov.priceInr ?? p.priceInr}
                      onChange={(e) =>
                        updateOv({ priceInr: Math.max(0, Number(e.target.value)) })
                      }
                      className="h-9 rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-bold text-[#0F172A]"
                      placeholder="Price ₹"
                    />
                    <input
                      type="text"
                      value={ov.badge ?? p.badge}
                      onChange={(e) => updateOv({ badge: e.target.value })}
                      className="h-9 rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-bold text-[#0F172A]"
                      placeholder="Badge"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. STAFF & OTC (OWNER ONLY) */}
      {tab === "staff" && isOwner && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="chess-panel space-y-4 rounded-2xl p-5">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Single-Use OTC & Session Panic Control
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={generateOtc}
                className="btn-chess-primary h-10 rounded-xl px-4 text-xs font-bold"
              >
                Generate 2h Single-Use OTC
              </button>
              {activeOtc && (
                <button
                  type="button"
                  onClick={revokeOtc}
                  className="h-10 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A]"
                >
                  Revoke OTC
                </button>
              )}
              <button
                type="button"
                onClick={revokeAllSessions}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-bold text-[#B91C1C]"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Revoke All Sessions
              </button>
            </div>

            {activeOtc && (
              <div className="rounded-xl border border-[#DCFCE7] bg-[#F0FDF4] p-3 text-xs">
                Active Single-Use OTC:{" "}
                <strong className="font-mono-code text-sm text-[#15803D]">
                  {activeOtc.code}
                </strong>
                <p className="mt-1 text-[11px] text-[#475569]">
                  Expires: {new Date(activeOtc.expiresAt).toLocaleString()} (Auto-destroys after 1 login)
                </p>
              </div>
            )}

            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold uppercase text-[#64748B]">
                Current Staff ({staffList.length})
              </h3>
              {staffList.map((s) => (
                <div
                  key={s.id}
                  className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <strong className="text-[#0F172A]">{s.name}</strong> ({s.role})
                      <p className="text-[11px] text-[#64748B]">{s.email}</p>
                    </div>
                    {s.role !== "owner" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/admin-auth", {
                            method: "POST",
                            credentials: "same-origin",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "remove_admin", id: s.id }),
                          });
                          loadStudioData();
                        }}
                        className="text-xs font-bold text-[#DC2626]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {s.role !== "owner" && (
                    <div className="flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-2 text-[11px]">
                      {(
                        [
                          ["canApprovePayments", "Orders/Users"],
                          ["canManagePdfs", "Playbooks"],
                          ["canManageBranding", "Branding"],
                          ["canManageAssets", "Assets"],
                          ["canManageLessons", "Lessons"],
                        ] as const
                      ).map(([permKey, permLabel]) => (
                        <label
                          key={permKey}
                          className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 border border-[#E2E8F0]"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(s.permissions[permKey])}
                            onChange={async (e) => {
                              const nextPermsObj = {
                                ...s.permissions,
                                [permKey]: e.target.checked,
                              };
                              await fetch("/api/admin-auth", {
                                method: "POST",
                                credentials: "same-origin",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "update_admin_permissions",
                                  id: s.id,
                                  permissions: nextPermsObj,
                                }),
                              });
                              showToast({
                                type: "success",
                                title: "Role permissions updated",
                              });
                              loadStudioData();
                            }}
                          />
                          {permLabel}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={createAdmin} className="chess-panel space-y-3 rounded-2xl p-5">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Add Admin with Granular Permissions
            </h2>
            <input
              type="text"
              required
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="Admin Name"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <input
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="Admin Gmail"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newAdminPass}
              onChange={(e) => setNewAdminPass(e.target.value)}
              placeholder="Strong Password (min 8 chars)"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm"
            />
            <div className="space-y-1.5 text-xs text-[#334155]">
              {(
                [
                  ["canApprovePayments", "Approve / Reject Payments & View Users"],
                  ["canManageBranding", "Edit Branding & Social Links"],
                  ["canManageAssets", "Change Default Board / Pieces / Sound"],
                  ["canManagePdfs", "Manage Playbooks"],
                  ["canManageLessons", "Manage Teacher Lessons"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newPerms[key]}
                    onChange={(e) =>
                      setNewPerms({ ...newPerms, [key]: e.target.checked })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
            <button
              type="submit"
              className="btn-chess-primary h-10 w-full rounded-xl text-xs font-bold"
            >
              Create Admin Account
            </button>
          </form>
        </div>
      )}

      {/* 8. SECURITY & AUDIT LOGS (OWNER ONLY) */}
      {tab === "security" && isOwner && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                title: "HttpOnly + SameSite=Strict Cookie",
                desc: "Admin token is never stored in localStorage; XSS cannot read it.",
              },
              {
                title: "Brute-Force Rate Limit & Lockout",
                desc: "5 failed login/OTC attempts trigger an automatic 15-min lockout.",
              },
              {
                title: "Timing-Safe HMAC & Single-Use OTC",
                desc: "Per-install 48-byte CSPRNG secrets, CSRF Origin guard, and 1-time OTC.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#DCFCE7] bg-[#F0FDF4] p-4"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#15803D]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  {item.title}
                </div>
                <p className="mt-1 text-[11px] text-[#334155]">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="chess-panel overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <Activity className="h-4 w-4 text-[#15803D]" />
                Security Audit Log (Latest {auditLogs.length})
              </div>
            </div>
            {auditLogs.length === 0 ? (
              <p className="p-6 text-xs text-[#64748B]">No security events logged yet.</p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {auditLogs.slice(0, 60).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            log.status === "success"
                              ? "bg-[#DCFCE7] text-[#15803D]"
                              : log.status === "blocked"
                                ? "bg-[#FEE2E2] text-[#B91C1C]"
                                : "bg-[#FEF3C7] text-[#B45309]"
                          }`}
                        >
                          {log.action}
                        </span>
                        <span className="font-semibold text-[#0F172A]">
                          {log.actorEmail}
                        </span>
                        {log.target && (
                          <span className="text-[#475569]">→ {log.target}</span>
                        )}
                      </div>
                      {log.detail && (
                        <p className="text-[11px] text-[#64748B]">{log.detail}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-[11px] text-[#64748B] sm:text-right">
                      <div className="font-mono-code">{log.ip}</div>
                      <div>{new Date(log.timestamp).toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. RATINGS */}
      {tab === "ratings" && (
        <div className="space-y-3">
          {ratings.length === 0 ? (
            <p className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
              No user ratings yet.
            </p>
          ) : (
            ratings.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs"
              >
                <div>
                  <strong className="text-[#F59E0B]">{"★".repeat(r.rating)}</strong>
                  <span className="ml-2 text-[#64748B]">
                    {r.page} · {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                  {r.comment && <p className="mt-1 text-[#0F172A]">{r.comment}</p>}
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch(
                        `/api/ratings?id=${encodeURIComponent(r.id)}`,
                        { method: "DELETE", credentials: "same-origin" }
                      );
                      if (res.ok) {
                        showToast({ type: "success", title: "Rating deleted" });
                        loadStudioData();
                      }
                    }}
                    className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-2 text-[#DC2626]"
                    title="Delete Rating"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Payment Screenshot Lightbox */}
      {previewShot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewShot(null)}
        >
          <div
            className="max-h-[85vh] max-w-lg overflow-auto rounded-2xl bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A]">
                Payment Receipt Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewShot(null)}
                className="rounded-lg bg-[#F1F5F9] px-2.5 py-1 text-xs font-bold"
              >
                Close
              </button>
            </div>
            <img
              src={previewShot}
              alt="Payment receipt"
              className="max-h-[70vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
