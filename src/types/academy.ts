export type Language = "en" | "bn";

export type AgeGroup = "under-14" | "14-18" | "19-25" | "25-plus";

export type SkillLevel =
  | "complete-beginner"
  | "casual-under-800"
  | "club-800-1400"
  | "tournament-1400-plus";

export interface BoardSettings {
  boardTheme: string;
  pieceSet: string;
  soundTheme: string;
  soundEnabled: boolean;
  showCoordinates: boolean;
  voiceEnabled?: boolean;
}

export interface QuizProfile {
  ageGroup: AgeGroup;
  skillLevel: SkillLevel;
  goal?: string;
  completedAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  age?: number;
  avatarUrl?: string | null;
  emailVerified?: boolean;
  provider: "google" | "email" | "phone";
  acceptedTermsAt?: string;
  createdAt: string;
}

export type ArrowIntent = "best" | "threat" | "control";

export interface BoardArrowSpec {
  from: string;
  to: string;
  intent: ArrowIntent;
  label?: {
    en: string;
    bn: string;
  };
}

export interface BilingualText {
  en: string;
  bn: string;
}

export interface PdfPlaybook {
  id: string;
  slug: string;
  title: BilingualText;
  tagline: BilingualText;
  badge: string;
  category:
    | "Opening"
    | "Middlegame"
    | "Endgame"
    | "Defense"
    | "How to Think";
  difficulty: "Beginner" | "Intermediate";
  pageCount: number;
  fileSizeLabel: string;
  priceInr: number;
  originalPriceInr: number;
  coverFen: string;
  coverOrientation: "white" | "black";
  coverArrows: BoardArrowSpec[];
  whatsInside: BilingualText[];
  pdfDownloadUrl: string;
  pgnDownloadUrl: string;
  isFreeDemo?: boolean;
  linkedDrillSlug?: string;
  keyLineMoves?: string[];
  keyLineStartFen?: string;
  keyLineNotes?: Record<number, BilingualText>;
  samplePages?: Array<{
    title: BilingualText;
    fen: string;
    orientation: "white" | "black";
    arrows: BoardArrowSpec[];
    note: BilingualText;
  }>;
}

export interface LessonStep {
  id: string;
  title: BilingualText;
  fen: string;
  orientation: "white" | "black";
  arrows: BoardArrowSpec[];
  explanation: BilingualText;
  interactivePrompt?: {
    question: BilingualText;
    expectedFrom: string;
    expectedTo: string;
    hint: BilingualText;
    successMessage: BilingualText;
  };
}

export interface VisualCourse {
  id: string;
  slug: string;
  title: BilingualText;
  tagline: BilingualText;
  badge: string;
  level: BilingualText;
  lessonCount: number;
  drillCount: number;
  priceInr: number;
  originalPriceInr: number;
  primaryLessonSlug: string;
  isFreeDemo?: boolean;
  steps: LessonStep[];
}

export interface PracticeDrill {
  id: string;
  slug: string;
  title: BilingualText;
  category: string;
  difficulty: "Beginner" | "Club" | "Trap Master";
  orientation: "white" | "black";
  startFen: string;
  moves: Array<{
    playerFrom: string;
    playerTo: string;
    opponentReplySan?: string;
    explanation: BilingualText;
    arrows?: BoardArrowSpec[];
  }>;
}

export interface UnlockableItem {
  id: string;
  type: "pdf" | "course";
  slug: string;
  title: string;
  priceInr: number;
}

export interface AcademyPersistedState {
  user: UserAccount | null;
  quizProfile: QuizProfile | null;
  unlockedIds: string[];
  completedLessons: string[];
  completedDrills: string[];
  practiceStreak: number;
  bestStreak: number;
  coachGamesPlayed: number;
  coachWins: number;
  language: Language;
  boardSettings: BoardSettings;
}
