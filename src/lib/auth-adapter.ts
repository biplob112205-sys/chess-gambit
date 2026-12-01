import type { UserAccount } from "@/types/academy";

export interface PendingVerificationError extends Error {
  pendingVerification?: boolean;
  email?: string;
  emailSent?: boolean;
  verificationUrl?: string;
}

export interface AuthAdapter {
  getCurrentUser(): UserAccount | null;
  signInWithGoogle(params?: {
    email?: string;
    name?: string;
    age?: number;
    password?: string;
  }): Promise<UserAccount>;
  signUpWithEmail(params: {
    name: string;
    username: string;
    email: string;
    age: number;
    password: string;
  }): Promise<UserAccount>;
  signInWithEmail(params: {
    email: string;
    password: string;
  }): Promise<UserAccount>;
  signUpWithPhone(params: {
    name: string;
    username: string;
    phone: string;
    age: number;
    password: string;
  }): Promise<UserAccount>;
  signInWithPhone(params: {
    phone: string;
    password: string;
  }): Promise<UserAccount>;
  verifyEmailToken(token: string): Promise<UserAccount>;
  updateProfile(params: {
    name?: string;
    avatarUrl?: string;
  }): Promise<UserAccount>;
  signOut(): Promise<void>;
}

const AUTH_SESSION_KEY = "cga_auth_session_v2";
const AUTH_TOKEN_KEY = "cga_auth_token_v2";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getAuthToken(): string {
  if (!isBrowser()) return "";
  return window.localStorage.getItem(AUTH_TOKEN_KEY) || "";
}

function persistSession(user: UserAccount, token?: string) {
  if (!isBrowser()) return;
  window.localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
  if (token) {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  }
}

async function postUserAuth(
  payload: Record<string, unknown>,
  extraHeaders?: Record<string, string>
): Promise<UserAccount> {
  const res = await fetch("/api/user-auth", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(extraHeaders || {}),
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    user?: UserAccount;
    token?: string;
    error?: string;
    pendingVerification?: boolean;
    email?: string;
    emailSent?: boolean;
    verificationUrl?: string;
  };

  if (data.pendingVerification) {
    const err: PendingVerificationError = new Error(
      data.error || `Verification link sent to ${data.email}`
    );
    err.pendingVerification = true;
    err.email = data.email;
    err.emailSent = Boolean(data.emailSent);
    err.verificationUrl = data.verificationUrl;
    throw err;
  }

  if (!res.ok || !data.user) {
    throw new Error(data.error || "Authentication failed. Please try again.");
  }
  persistSession(data.user, data.token);
  return data.user;
}

export class LocalAuthAdapter implements AuthAdapter {
  getCurrentUser(): UserAccount | null {
    if (!isBrowser()) return null;
    const raw = window.localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserAccount;
    } catch {
      return null;
    }
  }

  async signInWithGoogle(params?: {
    email?: string;
    name?: string;
    age?: number;
    password?: string;
  }): Promise<UserAccount> {
    if (!params?.email || !params?.password) {
      throw new Error("Gmail and password are required.");
    }
    return postUserAuth({
      action: "google_oauth",
      email: params.email,
      name: params.name,
      age: params.age,
      password: params.password,
    });
  }

  async signUpWithEmail(params: {
    name: string;
    username: string;
    email: string;
    age: number;
    password: string;
  }): Promise<UserAccount> {
    return postUserAuth({ action: "signup_email", ...params });
  }

  async signInWithEmail(params: {
    email: string;
    password: string;
  }): Promise<UserAccount> {
    return postUserAuth({ action: "signin_email", ...params });
  }

  async signUpWithPhone(params: {
    name: string;
    username: string;
    phone: string;
    age: number;
    password: string;
  }): Promise<UserAccount> {
    return postUserAuth({ action: "signup_phone", ...params });
  }

  async signInWithPhone(params: {
    phone: string;
    password: string;
  }): Promise<UserAccount> {
    return postUserAuth({ action: "signin_phone", ...params });
  }

  async verifyEmailToken(token: string): Promise<UserAccount> {
    return postUserAuth({ action: "verify_email", token });
  }

  async updateProfile(params: {
    name?: string;
    avatarUrl?: string;
  }): Promise<UserAccount> {
    const token = getAuthToken();
    return postUserAuth(
      { action: "update_profile", ...params },
      token ? { Authorization: `Bearer ${token}` } : undefined
    );
  }

  async signOut(): Promise<void> {
    if (!isBrowser()) return;
    window.localStorage.removeItem(AUTH_SESSION_KEY);
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

export const defaultAuthAdapter: AuthAdapter = new LocalAuthAdapter();
