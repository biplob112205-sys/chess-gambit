"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { defaultAuthAdapter } from "@/lib/auth-adapter";
import {
  DEFAULT_BOARD_SETTINGS,
  defaultStoreAdapter,
} from "@/lib/storage-adapter";
import type {
  AcademyPersistedState,
  BoardSettings,
  Language,
  QuizProfile,
  UnlockableItem,
  UserAccount,
} from "@/types/academy";

export interface ToastNotification {
  id: number;
  type: "success" | "error";
  title: string;
  message?: string;
}

interface SnapshotState extends AcademyPersistedState {
  isHydrated: boolean;
}

const DEFAULT_SNAPSHOT: SnapshotState = {
  isHydrated: false,
  user: null,
  quizProfile: null,
  unlockedIds: ["free-mini-stafford-sheet", "demo-stafford-thinking"],
  completedLessons: [],
  completedDrills: [],
  practiceStreak: 0,
  bestStreak: 0,
  coachGamesPlayed: 0,
  coachWins: 0,
  language: "en",
  boardSettings: DEFAULT_BOARD_SETTINGS,
};

let clientSnapshot: SnapshotState | null = null;
const storeListeners = new Set<() => void>();

function subscribeSnapshot(listener: () => void) {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

function getClientSnapshot(): SnapshotState {
  if (!clientSnapshot) {
    const user = defaultAuthAdapter.getCurrentUser();
    clientSnapshot = {
      isHydrated: true,
      user,
      ...defaultStoreAdapter.loadState(user?.id),
    };
  }
  return clientSnapshot;
}

function updateClientSnapshot(updater: (prev: SnapshotState) => SnapshotState) {
  const current = getClientSnapshot();
  clientSnapshot = updater(current);
  storeListeners.forEach((listener) => listener());
}

interface AuthContextValue {
  user: UserAccount | null;
  isHydrated: boolean;
  isAuthenticating: boolean;
  signInWithGoogle: (params?: {
    email?: string;
    name?: string;
    age?: number;
    password?: string;
    credential?: string;
  }) => Promise<UserAccount>;
  signUpWithEmail: (params: {
    name: string;
    username: string;
    email: string;
    age: number;
    password: string;
  }) => Promise<UserAccount>;
  signInWithEmail: (params: {
    email: string;
    password: string;
  }) => Promise<UserAccount>;
  signUpWithPhone: (params: {
    name: string;
    username: string;
    phone: string;
    age: number;
    password: string;
  }) => Promise<UserAccount>;
  signInWithPhone: (params: {
    phone: string;
    password: string;
  }) => Promise<UserAccount>;
  verifyEmailToken: (token: string) => Promise<UserAccount>;
  updateUserProfile: (params: {
    name?: string;
    avatarUrl?: string;
  }) => Promise<UserAccount>;
  signOut: () => Promise<void>;
}

interface StoreContextValue extends Omit<AcademyPersistedState, "user"> {
  isHydrated: boolean;
  pendingCheckoutItem: UnlockableItem | null;
  setPendingCheckoutItem: (item: UnlockableItem | null) => void;
  toast: ToastNotification | null;
  showToast: (toast: Omit<ToastNotification, "id">) => void;
  dismissToast: () => void;
  saveQuizProfile: (profile: QuizProfile) => void;
  unlockProduct: (productId: string) => void;
  isUnlocked: (productId: string) => boolean;
  markLessonComplete: (lessonSlug: string) => void;
  recordDrillAttempt: (drillSlug: string, solvedCleanly: boolean) => void;
  recordCoachGame: (won: boolean) => void;
  setLanguage: (lang: Language) => void;
  updateBoardSettings: (partial: Partial<BoardSettings>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const StoreContext = createContext<StoreContextValue | null>(null);

export function AcademyProviders({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeSnapshot,
    getClientSnapshot,
    () => DEFAULT_SNAPSHOT
  );
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [pendingCheckoutItem, setPendingCheckoutItem] =
    useState<UnlockableItem | null>(null);
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

  const showToast = useCallback((next: Omit<ToastNotification, "id">) => {
    setToast({ ...next, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((curr) => (curr?.id === toast.id ? null : curr));
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync admin-configured default board/piece/sound theme from /api/cms
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem("cga_user_board_custom_v1")) return;
    fetch("/api/cms", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          d: {
            site?: {
              defaultBoardTheme?: string;
              defaultPieceSet?: string;
              defaultSoundTheme?: string;
            };
          } | null
        ) => {
          if (!d?.site) return;
          const { defaultBoardTheme, defaultPieceSet, defaultSoundTheme } = d.site;
          if (!defaultBoardTheme && !defaultPieceSet && !defaultSoundTheme) return;
          updateClientSnapshot((prev) => ({
            ...prev,
            boardSettings: {
              ...prev.boardSettings,
              ...(defaultBoardTheme ? { boardTheme: defaultBoardTheme } : {}),
              ...(defaultPieceSet ? { pieceSet: defaultPieceSet } : {}),
              ...(defaultSoundTheme ? { soundTheme: defaultSoundTheme } : {}),
            },
          }));
        }
      )
      .catch(() => {});
  }, []);

  const applyAuthenticatedUser = (nextUser: UserAccount) => {
    const userState = defaultStoreAdapter.loadState(nextUser.id);
    updateClientSnapshot((prev) => ({
      ...prev,
      ...userState,
      user: nextUser,
    }));
  };

  const signInWithGoogle = useCallback(
    async (params?: {
      email?: string;
      name?: string;
      age?: number;
      password?: string;
      credential?: string;
    }) => {
      setIsAuthenticating(true);
      try {
        const nextUser = await defaultAuthAdapter.signInWithGoogle(params);
        applyAuthenticatedUser(nextUser);
        return nextUser;
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (params: {
      name: string;
      username: string;
      email: string;
      age: number;
      password: string;
    }) => {
      setIsAuthenticating(true);
      try {
        const nextUser = await defaultAuthAdapter.signUpWithEmail(params);
        applyAuthenticatedUser(nextUser);
        return nextUser;
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const signInWithEmail = useCallback(
    async (params: { email: string; password: string }) => {
      setIsAuthenticating(true);
      try {
        const nextUser = await defaultAuthAdapter.signInWithEmail(params);
        applyAuthenticatedUser(nextUser);
        return nextUser;
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const signUpWithPhone = useCallback(
    async (params: {
      name: string;
      username: string;
      phone: string;
      age: number;
      password: string;
    }) => {
      setIsAuthenticating(true);
      try {
        const nextUser = await defaultAuthAdapter.signUpWithPhone(params);
        applyAuthenticatedUser(nextUser);
        return nextUser;
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const signInWithPhone = useCallback(
    async (params: { phone: string; password: string }) => {
      setIsAuthenticating(true);
      try {
        const nextUser = await defaultAuthAdapter.signInWithPhone(params);
        applyAuthenticatedUser(nextUser);
        return nextUser;
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const verifyEmailToken = useCallback(async (token: string) => {
    setIsAuthenticating(true);
    try {
      const nextUser = await defaultAuthAdapter.verifyEmailToken(token);
      applyAuthenticatedUser(nextUser);
      return nextUser;
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const updateUserProfile = useCallback(
    async (params: { name?: string; avatarUrl?: string }) => {
      const nextUser = await defaultAuthAdapter.updateProfile(params);
      updateClientSnapshot((prev) => ({ ...prev, user: nextUser }));
      return nextUser;
    },
    []
  );

  const signOut = useCallback(async () => {
    await defaultAuthAdapter.signOut();
    const guestState = defaultStoreAdapter.loadState(undefined);
    updateClientSnapshot((prev) => ({
      ...prev,
      ...guestState,
      user: null,
    }));
  }, []);

  const saveQuizProfile = useCallback(
    (profile: QuizProfile) => {
      const uid = snapshot.user?.id;
      const quizProfile = defaultStoreAdapter.saveQuizProfile(profile, uid);
      updateClientSnapshot((prev) => ({ ...prev, quizProfile }));
    },
    [snapshot.user?.id]
  );

  const unlockProduct = useCallback(
    (productId: string) => {
      const uid = snapshot.user?.id;
      const unlockedIds = defaultStoreAdapter.unlockProduct(productId, uid);
      updateClientSnapshot((prev) => ({ ...prev, unlockedIds }));
    },
    [snapshot.user?.id]
  );

  const isUnlocked = useCallback(
    (productId: string) => snapshot.unlockedIds.includes(productId),
    [snapshot.unlockedIds]
  );

  const markLessonComplete = useCallback(
    (lessonSlug: string) => {
      const uid = snapshot.user?.id;
      const completedLessons = defaultStoreAdapter.markLessonComplete(
        lessonSlug,
        uid
      );
      updateClientSnapshot((prev) => ({ ...prev, completedLessons }));
    },
    [snapshot.user?.id]
  );

  const recordDrillAttempt = useCallback(
    (drillSlug: string, solvedCleanly: boolean) => {
      const uid = snapshot.user?.id;
      const res = defaultStoreAdapter.recordDrillAttempt(
        drillSlug,
        solvedCleanly,
        uid
      );
      updateClientSnapshot((prev) => ({ ...prev, ...res }));
    },
    [snapshot.user?.id]
  );

  const recordCoachGame = useCallback(
    (won: boolean) => {
      const uid = snapshot.user?.id;
      const res = defaultStoreAdapter.recordCoachGame(won, uid);
      updateClientSnapshot((prev) => ({ ...prev, ...res }));
    },
    [snapshot.user?.id]
  );

  const setLanguage = useCallback(
    (language: Language) => {
      const uid = snapshot.user?.id;
      defaultStoreAdapter.setLanguage(language, uid);
      updateClientSnapshot((prev) => ({ ...prev, language }));
    },
    [snapshot.user?.id]
  );

  const updateBoardSettings = useCallback(
    (partial: Partial<BoardSettings>) => {
      const uid = snapshot.user?.id;
      const boardSettings = defaultStoreAdapter.updateBoardSettings(
        partial,
        uid
      );
      updateClientSnapshot((prev) => ({ ...prev, boardSettings }));
    },
    [snapshot.user?.id]
  );

  return (
    <AuthContext.Provider
      value={{
        user: snapshot.user,
        isHydrated: snapshot.isHydrated,
        isAuthenticating,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        signUpWithPhone,
        signInWithPhone,
        verifyEmailToken,
        updateUserProfile,
        signOut,
      }}
    >
      <StoreContext.Provider
        value={{
          quizProfile: snapshot.quizProfile,
          unlockedIds: snapshot.unlockedIds,
          completedLessons: snapshot.completedLessons,
          completedDrills: snapshot.completedDrills,
          practiceStreak: snapshot.practiceStreak,
          bestStreak: snapshot.bestStreak,
          coachGamesPlayed: snapshot.coachGamesPlayed,
          coachWins: snapshot.coachWins,
          language: snapshot.language,
          boardSettings: snapshot.boardSettings,
          isHydrated: snapshot.isHydrated,
          pendingCheckoutItem,
          setPendingCheckoutItem,
          toast,
          showToast,
          dismissToast,
          saveQuizProfile,
          unlockProduct,
          isUnlocked,
          markLessonComplete,
          recordDrillAttempt,
          recordCoachGame,
          setLanguage,
          updateBoardSettings,
        }}
      >
        {children}
      </StoreContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AcademyProviders");
  return ctx;
}

export function useAcademyStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useAcademyStore must be used inside AcademyProviders");
  return ctx;
}
