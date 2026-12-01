import type {
  AcademyPersistedState,
  BoardSettings,
  Language,
  QuizProfile,
} from "@/types/academy";

export const DEFAULT_BOARD_SETTINGS: BoardSettings = {
  boardTheme: "walnut",
  pieceSet: "neo_wood",
  soundTheme: "beat",
  soundEnabled: true,
  showCoordinates: true,
  voiceEnabled: false,
};

const STORAGE_PREFIX = "cga_state_v3_";

function getStorageKey(userId?: string) {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

export function getDefaultPersistedState(): Omit<AcademyPersistedState, "user"> {
  return {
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
}

class LocalStoreAdapter {
  loadState(userId?: string): Omit<AcademyPersistedState, "user"> {
    const defaults = getDefaultPersistedState();
    if (typeof window === "undefined") return defaults;
    try {
      const raw = window.localStorage.getItem(getStorageKey(userId));
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<AcademyPersistedState>;
      return {
        ...defaults,
        ...parsed,
        boardSettings: {
          ...DEFAULT_BOARD_SETTINGS,
          ...(parsed.boardSettings || {}),
        },
        unlockedIds: Array.from(
          new Set([...defaults.unlockedIds, ...(parsed.unlockedIds || [])])
        ),
      };
    } catch {
      return defaults;
    }
  }

  saveState(state: Omit<AcademyPersistedState, "user">, userId?: string) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  saveQuizProfile(profile: QuizProfile, userId?: string) {
    const state = this.loadState(userId);
    state.quizProfile = profile;
    this.saveState(state, userId);
    return state.quizProfile;
  }

  unlockProduct(productId: string, userId?: string): string[] {
    const state = this.loadState(userId);
    if (!state.unlockedIds.includes(productId)) {
      state.unlockedIds = [...state.unlockedIds, productId];
      this.saveState(state, userId);
    }
    return state.unlockedIds;
  }

  markLessonComplete(lessonSlug: string, userId?: string): string[] {
    const state = this.loadState(userId);
    if (!state.completedLessons.includes(lessonSlug)) {
      state.completedLessons = [...state.completedLessons, lessonSlug];
      this.saveState(state, userId);
    }
    return state.completedLessons;
  }

  recordDrillAttempt(
    drillSlug: string,
    solvedCleanly: boolean,
    userId?: string
  ) {
    const state = this.loadState(userId);
    if (solvedCleanly) {
      state.practiceStreak += 1;
      if (state.practiceStreak > state.bestStreak) {
        state.bestStreak = state.practiceStreak;
      }
      if (!state.completedDrills.includes(drillSlug)) {
        state.completedDrills = [...state.completedDrills, drillSlug];
      }
    } else {
      state.practiceStreak = 0;
    }
    this.saveState(state, userId);
    return {
      completedDrills: state.completedDrills,
      practiceStreak: state.practiceStreak,
      bestStreak: state.bestStreak,
    };
  }

  recordCoachGame(won: boolean, userId?: string) {
    const state = this.loadState(userId);
    state.coachGamesPlayed += 1;
    if (won) state.coachWins += 1;
    this.saveState(state, userId);
    return {
      coachGamesPlayed: state.coachGamesPlayed,
      coachWins: state.coachWins,
    };
  }

  setLanguage(language: Language, userId?: string): Language {
    const state = this.loadState(userId);
    state.language = language;
    this.saveState(state, userId);
    return language;
  }

  updateBoardSettings(
    partial: Partial<BoardSettings>,
    userId?: string
  ): BoardSettings {
    const state = this.loadState(userId);
    state.boardSettings = { ...state.boardSettings, ...partial };
    this.saveState(state, userId);
    return state.boardSettings;
  }
}

export const defaultStoreAdapter = new LocalStoreAdapter();
