import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import {
  getAdminSecret,
  parseCookie,
  timingSafeStringEqual,
} from "@/lib/security";

export const ADMIN_COOKIE_NAME = "cga_admin_session";

export type OrderStatus = "pending" | "approved" | "rejected";
export type StaffRole = "owner" | "admin";

export interface AdminPermissions {
  canApprovePayments: boolean;
  canManagePdfs: boolean;
  canManageLessons: boolean;
  canManageBranding: boolean;
  canManageAssets: boolean;
}

export interface StaffAccount {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  passwordSalt: string;
  passwordHash: string;
  tokenVersion?: number;
  permissions: AdminPermissions;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  target?: string;
  ip: string;
  status: "success" | "blocked" | "failed";
  detail?: string;
}

export interface PaymentOrder {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  itemId: string;
  itemType: "pdf" | "course";
  itemSlug: string;
  itemTitle: string;
  expectedAmountInr: number;
  amountPaidInr: number;
  couponCode?: string;
  discountInr?: number;
  screenshotDataUrl?: string | null;
  buyerMessage?: string;
  utrNumber: string;
  status: OrderStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentConfig {
  upiId: string;
  merchantName: string;
  qrImageDataUrl: string | null;
  whatsappSupport: string;
  instructionsEn: string;
  instructionsBn: string;
  updatedAt: string;
}

export interface CouponCode {
  code: string;
  discountInr: number;
  active: boolean;
}

export interface SiteConfig {
  brandName: string;
  tagline: string;
  heroTitleEn: string;
  heroTitleBn: string;
  heroSubtitleEn: string;
  heroSubtitleBn: string;
  promoBannerEnabled: boolean;
  promoBannerTextEn: string;
  promoBannerTextBn: string;
  maintenanceMode: boolean;
  youtubeUrl: string;
  instagramUrl: string;
  whatsappUrl: string;
  defaultBoardTheme: string;
  defaultPieceSet: string;
  defaultSoundTheme: string;
  updatedAt: string;
}

export interface SiteRating {
  id: string;
  rating: number;
  comment: string;
  page: string;
  createdAt: string;
}

export interface PlaybookOverride {
  titleEn?: string;
  titleBn?: string;
  taglineEn?: string;
  taglineBn?: string;
  priceInr?: number;
  originalPriceInr?: number;
  badge?: string;
  deleted?: boolean;
}

interface AdminStoreData {
  orders: PaymentOrder[];
  paymentConfig: PaymentConfig;
  coupons: CouponCode[];
  siteConfig: SiteConfig;
  playbookOverrides: Record<string, PlaybookOverride>;
  staff: StaffAccount[];
  activeOtc?: { code: string; createdAt: string; expiresAt: string } | null;
  ratings: SiteRating[];
  auditLogs: AuditLogEntry[];
}

const DATA_DIR = path.join(process.cwd(), ".next", "cache", "academy-orders");
const FALLBACK_DIR = path.join(os.tmpdir(), "chess-gambit-academy");

function getStorePath(): string {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    return path.join(DATA_DIR, "store.json");
  } catch {
    fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    return path.join(FALLBACK_DIR, "store.json");
  }
}

function getDefaultData(): AdminStoreData {
  const now = new Date().toISOString();
  return {
    orders: [],
    paymentConfig: {
      upiId: "biplobchess@okicici",
      merchantName: "Chess Gambit Academy",
      qrImageDataUrl: null,
      whatsappSupport: "+91 90000 00000",
      instructionsEn:
        "Scan QR or copy UPI ID, pay the exact amount, and enter your 12-digit UTR number below.",
      instructionsBn:
        "QR কোড স্ক্যান করে বা UPI আইডিতে পেমেন্ট করে নিচে ১২-সংখ্যার UTR নম্বর দিন।",
      updatedAt: now,
    },
    coupons: [
      { code: "CHESS20", discountInr: 20, active: true },
      { code: "GAMBIT30", discountInr: 30, active: true },
    ],
    siteConfig: {
      brandName: "Chess Gambit Academy",
      tagline: "Visual Chess Playbooks & Live Teacher",
      heroTitleEn: "Master Deadly Chess Gambits",
      heroTitleBn: "ভয়ঙ্কর চেস গ্যাম্বিট শিখুন",
      heroSubtitleEn:
        "Visual PDF playbooks, interactive drills, and live Teacher games.",
      heroSubtitleBn: "অ্যারো PDF প্লেবুক, বোর্ড ড্রিলস এবং লাইভ টিচার ম্যাচ।",
      promoBannerEnabled: false,
      promoBannerTextEn: "",
      promoBannerTextBn: "",
      maintenanceMode: false,
      youtubeUrl: "https://youtube.com",
      instagramUrl: "https://instagram.com",
      whatsappUrl: "https://wa.me/919000000000",
      defaultBoardTheme: "walnut",
      defaultPieceSet: "neo_wood",
      defaultSoundTheme: "beat",
      updatedAt: now,
    },
    playbookOverrides: {},
    staff: [
      {
        id: "stf_c8fdfe5e-2",
        email: "chessgambit168@gmail.com",
        name: "Biplob",
        role: "owner",
        passwordSalt: "35495d4765dbe60807fea7199bf96836",
        passwordHash:
          "8459a64604faa04b5992d57b96ebb547e9cb26bcddf2ec3de966f044057bea2b85fa8f7ddad93060e9957b126b035972e90cb6547469a3f6f65ba270fb771c18",
        tokenVersion: 1,
        permissions: {
          canApprovePayments: true,
          canManagePdfs: true,
          canManageLessons: true,
          canManageBranding: true,
          canManageAssets: true,
        },
        createdAt: now,
      },
    ],
    activeOtc: null,
    ratings: [],
    auditLogs: [],
  };
}

let cachedStore: AdminStoreData | null = null;
let cachedStoreAt = 0;
const STORE_CACHE_TTL_MS = 2000;

export function readAdminStore(): AdminStoreData {
  const now = Date.now();
  if (cachedStore && now - cachedStoreAt < STORE_CACHE_TTL_MS) {
    return cachedStore;
  }
  const filePath = getStorePath();
  if (!fs.existsSync(filePath)) {
    const defaults = getDefaultData();
    fs.writeFileSync(filePath, JSON.stringify(defaults, null, 2), "utf8");
    cachedStore = defaults;
    cachedStoreAt = now;
    return defaults;
  }
  try {
    const parsed = JSON.parse(
      fs.readFileSync(filePath, "utf8")
    ) as Partial<AdminStoreData>;
    const defaults = getDefaultData();
    const hydrated: AdminStoreData = {
      ...defaults,
      ...parsed,
      paymentConfig: { ...defaults.paymentConfig, ...(parsed.paymentConfig || {}) },
      siteConfig: { ...defaults.siteConfig, ...(parsed.siteConfig || {}) },
      playbookOverrides:
        parsed.playbookOverrides && typeof parsed.playbookOverrides === "object"
          ? parsed.playbookOverrides
          : {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : defaults.coupons,
      staff:
        Array.isArray(parsed.staff) && parsed.staff.some((s) => s.role === "owner")
          ? parsed.staff
          : defaults.staff,
      ratings: Array.isArray(parsed.ratings) ? parsed.ratings : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
    cachedStore = hydrated;
    cachedStoreAt = now;
    return hydrated;
  } catch {
    return getDefaultData();
  }
}

export function writeAdminStore(data: AdminStoreData) {
  const filePath = getStorePath();
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
  cachedStore = data;
  cachedStoreAt = Date.now();
}

export function appendAuditLog(
  store: AdminStoreData,
  entry: Omit<AuditLogEntry, "id" | "timestamp">
): void {
  const logs = Array.isArray(store.auditLogs) ? store.auditLogs : [];
  logs.unshift({
    id: `aud_${crypto.randomUUID().slice(0, 10)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  store.auditLogs = logs.slice(0, 250);
}

export function hashStaffPassword(password: string, salt?: string) {
  const usedSalt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, usedSalt, 64).toString("hex");
  return { salt: usedSalt, hash };
}

export function verifyStaffPassword(
  password: string,
  salt: string,
  expectedHash: string
): boolean {
  const computed = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

export function signAdminToken(staff: StaffAccount): string {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const tv = staff.tokenVersion ?? 1;
  const payload = Buffer.from(
    JSON.stringify({ id: staff.id, email: staff.email, role: staff.role, tv, exp })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAdminSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminToken(
  token: string | null | undefined
): { id: string; email: string; role: StaffRole; tv: number } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", getAdminSecret())
    .update(payload)
    .digest("hex");
  if (!timingSafeStringEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { id: string; email: string; role: StaffRole; tv?: number; exp: number };
    if (Date.now() > parsed.exp) return null;
    return { id: parsed.id, email: parsed.email, role: parsed.role, tv: parsed.tv ?? 1 };
  } catch {
    return null;
  }
}

export function getStaffFromRequest(req: Request): StaffAccount | null {
  const cookieToken = parseCookie(req, ADMIN_COOKIE_NAME);
  const auth = req.headers.get("authorization") || "";
  const bearerToken = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const token = cookieToken || bearerToken;
  const verified = verifyAdminToken(token);
  if (!verified) return null;
  const store = readAdminStore();
  const staff = store.staff.find((s) => s.id === verified.id) || null;
  if (!staff) return null;
  if ((staff.tokenVersion ?? 1) !== verified.tv) return null;
  return staff;
}

export function buildAdminCookieHeader(token: string): string {
  const isProd = process.env.NODE_ENV === "production";
  const securePart = isProd && process.env.ALLOW_INSECURE_COOKIE !== "1" ? "" : "";
  // Note: localhost over HTTP ignores Secure in some browsers/proxies unless HTTPS is used;
  // HttpOnly + SameSite=Lax + Path=/ keeps the 30-day session persistent across navigations while protecting against XSS & CSRF.
  void securePart;
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 24 * 60 * 60}`;
}

export function clearAdminCookieHeader(): string {
  return `${ADMIN_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}
