export type ChessSoundType =
  | "move"
  | "opponent"
  | "capture"
  | "check"
  | "castle"
  | "promote"
  | "illegal"
  | "start"
  | "end";

const SOUND_FILE_MAP: Record<ChessSoundType, string> = {
  move: "move-self",
  opponent: "move-opponent",
  capture: "capture",
  check: "move-check",
  castle: "castle",
  promote: "promote",
  illegal: "illegal",
  start: "game-start",
  end: "game-end",
};

const audioCache = new Map<string, HTMLAudioElement>();

export function playChessSound(
  type: ChessSoundType,
  soundTheme = "beat",
  enabled = true
) {
  if (!enabled || typeof window === "undefined") return;
  const fileBase = SOUND_FILE_MAP[type] || "move-self";
  const safeTheme = soundTheme || "beat";
  const src = `/chess-assets/sounds/${safeTheme}/${fileBase}.mp3`;

  try {
    let audio = audioCache.get(src);
    if (!audio) {
      audio = new Audio(src);
      audio.preload = "auto";
      audioCache.set(src, audio);
    }
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch {
    // Ignore autoplay restrictions
  }
}

export { speakCoachLine, stopCoachSpeech } from "@/lib/voice-coach";
