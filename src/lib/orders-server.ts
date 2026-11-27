import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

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
  permissions: AdminPermissions;
  createdAt: string;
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

interface AdminStoreData {
  orders: PaymentOrder[];
  paymentConfig: PaymentConfig;
  coupons: CouponCode[];
  siteConfig: SiteConfig;
  staff: StaffAccount[];
  activeOtc?: { code: string; createdAt: string; expiresAt: string } | null;
  ratings: SiteRating[];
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
      defaultBoardTheme: "tournament",
      defaultPieceSet: "neo",
      defaultSoundTheme: "beat",
      updatedAt: now,
    },
    staff: [],
    activeOtc: null,
    ratings: [],
  };
}

export function readAdminStore(): AdminStoreData {
  const filePath = getStorePath();
  if (!fs.existsSync(filePath)) {
    const defaults = getDefaultData();
    fs.writeFileSync(filePath, JSON.stringify(defaults, null, 2), "utf8");
    return defaults;
  }
  try {
    const parsed = JSON.parse(
      fs.readFileSync(filePath, "utf8")
    ) as Partial<AdminStoreData>;
    const defaults = getDefaultData();
    return {
      ...defaults,
      ...parsed,
      paymentConfig: { ...defaults.paymentConfig, ...(parsed.paymentConfig || {}) },
      siteConfig: { ...defaults.siteConfig, ...(parsed.siteConfig || {}) },
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : defaults.coupons,
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      ratings: Array.isArray(parsed.ratings) ? parsed.ratings : [],
    };
  } catch {
    return getDefaultData();
  }
}

export function writeAdminStore(data: AdminStoreData) {
  const filePath = getStorePath();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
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

const ADMIN_SECRET =
  process.env.ADMIN_AUTH_SECRET || "cga_admin_secret_2026_v1";

export function signAdminToken(staff: StaffAccount): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({ id: staff.id, email: staff.email, role: staff.role, exp })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminToken(
  token: string | null | undefined
): { id: string; email: string; role: StaffRole } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(payload)
    .digest("hex");
  if (sig !== expectedSig) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { id: string; email: string; role: StaffRole; exp: number };
    if (Date.now() > parsed.exp) return null;
    return { id: parsed.id, email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

export function getStaffFromRequest(req: Request): StaffAccount | null {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const verified = verifyAdminToken(token);
  if (!verified) return null;
  const store = readAdminStore();
  return store.staff.find((s) => s.id === verified.id) || null;
}
