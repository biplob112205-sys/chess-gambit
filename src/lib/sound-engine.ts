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

const bufferCache = new Map<string, AudioBuffer>();
const inflightLoads = new Map<string, Promise<AudioBuffer | null>>();
const htmlAudioCache = new Map<string, HTMLAudioElement>();
let audioCtx: AudioContext | null = null;
const preloadedThemes = new Set<string>();

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

async function loadSoundBuffer(src: string): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(src);
  if (cached) return cached;

  const existing = inflightLoads.get(src);
  if (existing) return existing;

  const ctx = getAudioContext();
  if (!ctx) return null;

  const promise = fetch(src)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
    .then((arr) => ctx.decodeAudioData(arr))
    .then((decoded) => {
      bufferCache.set(src, decoded);
      inflightLoads.delete(src);
      return decoded;
    })
    .catch(() => {
      inflightLoads.delete(src);
      return null;
    });

  inflightLoads.set(src, promise);
  return promise;
}

export function unlockChessSounds(soundTheme = "beat"): void {
  if (typeof window === "undefined") return;
  const ctx = getAudioContext();
  const safeTheme = soundTheme || "beat";
  if (preloadedThemes.has(safeTheme)) return;
  preloadedThemes.add(safeTheme);

  if (ctx) {
    for (const fileBase of Object.values(SOUND_FILE_MAP)) {
      const src = `/chess-assets/sounds/${safeTheme}/${fileBase}.mp3`;
      void loadSoundBuffer(src);
    }
  }
}

function playFallbackHtmlAudio(src: string) {
  try {
    let audio = htmlAudioCache.get(src);
    if (!audio) {
      audio = new Audio(src);
      audio.preload = "auto";
      htmlAudioCache.set(src, audio);
    }
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch {
    // Ignore autoplay restrictions
  }
}

export function playChessSound(
  type: ChessSoundType,
  soundTheme = "beat",
  enabled = true
) {
  if (!enabled || typeof window === "undefined") return;
  const fileBase = SOUND_FILE_MAP[type] || "move-self";
  const safeTheme = soundTheme || "beat";
  const src = `/chess-assets/sounds/${safeTheme}/${fileBase}.mp3`;

  const ctx = getAudioContext();
  const cached = bufferCache.get(src);

  if (ctx && cached) {
    try {
      const source = ctx.createBufferSource();
      source.buffer = cached;
      source.connect(ctx.destination);
      source.start(0);
      return;
    } catch {
      // Fall through to HTMLAudio fallback
    }
  }

  if (ctx) {
    void loadSoundBuffer(src).then((buf) => {
      if (buf && ctx.state === "running") {
        try {
          const source = ctx.createBufferSource();
          source.buffer = buf;
          source.connect(ctx.destination);
          source.start(0);
          return;
        } catch {
          // fallback
        }
      }
      playFallbackHtmlAudio(src);
    });
    return;
  }

  playFallbackHtmlAudio(src);
}

export { speakCoachLine, stopCoachSpeech } from "@/lib/voice-coach";
