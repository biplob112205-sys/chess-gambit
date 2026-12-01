"use client";

export function formatChessTextForSpeech(raw: string): string {
  return raw
    .replace(/→|->/g, " to ")
    .replace(/\bN([a-h]?[1-8]?)x([a-h][1-8])/g, "Knight takes $2")
    .replace(/\bN([a-h]?[1-8]?)\s?([a-h][1-8])/g, "Knight $2")
    .replace(/\bB([a-h]?[1-8]?)x([a-h][1-8])/g, "Bishop takes $2")
    .replace(/\bB([a-h]?[1-8]?)\s?([a-h][1-8])/g, "Bishop $2")
    .replace(/\bQ([a-h]?[1-8]?)x([a-h][1-8])/g, "Queen takes $2")
    .replace(/\bQ([a-h]?[1-8]?)\s?([a-h][1-8])/g, "Queen $2")
    .replace(/\bR([a-h]?[1-8]?)x([a-h][1-8])/g, "Rook takes $2")
    .replace(/\bR([a-h]?[1-8]?)\s?([a-h][1-8])/g, "Rook $2")
    .replace(/\bK([a-h]?[1-8]?)x([a-h][1-8])/g, "King takes $2")
    .replace(/\bK([a-h]?[1-8]?)\s?([a-h][1-8])/g, "King $2")
    .replace(/\b([a-h])x([a-h][1-8])/g, "$1 takes $2")
    .replace(/=N/g, " promotes to Knight")
    .replace(/=Q/g, " promotes to Queen")
    .replace(/#/g, " checkmate")
    .replace(/\+/g, " check")
    .replace(/[()♚♔]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const COACH_VOICE_PRESETS = [
  { id: "en-US-AvaNeural", label: "Ava (Expressive HD)" },
  { id: "en-US-EmmaNeural", label: "Emma (Conversational)" },
  { id: "en-US-BrianNeural", label: "Brian (Natural Male)" },
  { id: "en-IN-NeerjaExpressiveNeural", label: "Neerja (Indian Expressive)" },
  { id: "en-IN-PrabhatNeural", label: "Prabhat (Indian Male)" },
  { id: "bn-IN-BashkarNeural", label: "Bashkar (বাংলা)" },
  { id: "bn-IN-TanishaaNeural", label: "Tanishaa (বাংলা)" },
] as const;

let voiceAudioCtx: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeRequestId = 0;
const ttsBufferCache = new Map<string, AudioBuffer>();

function getVoiceAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!voiceAudioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      voiceAudioCtx = new Ctx();
    }
  }
  if (voiceAudioCtx && voiceAudioCtx.state === "suspended") {
    voiceAudioCtx.resume().catch(() => {});
  }
  return voiceAudioCtx;
}

export function unlockCoachAudio(): void {
  const ctx = getVoiceAudioContext();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
}

export function stopCoachSpeech(): void {
  activeRequestId += 1;
  if (activeSource) {
    try {
      activeSource.stop();
    } catch {
      // ignore
    }
    activeSource = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeHtmlAudio = null;
  }
}

function playBuffer(ctx: AudioContext, buf: AudioBuffer, reqId: number) {
  if (reqId !== activeRequestId) return;
  try {
    const source = ctx.createBufferSource();
    source.buffer = buf;
    source.connect(ctx.destination);
    activeSource = source;
    source.start(0);
  } catch {
    // ignore
  }
}

export function speakCoachLine(
  rawText: string,
  language: "en" | "bn",
  enabled: boolean,
  voiceId?: string
): void {
  if (!enabled || typeof window === "undefined") return;

  const cleanText = formatChessTextForSpeech(rawText);
  if (!cleanText) return;

  stopCoachSpeech();
  const reqId = activeRequestId;
  const voiceParam = voiceId ? `&voice=${encodeURIComponent(voiceId)}` : "";
  const url = `/api/tts?text=${encodeURIComponent(cleanText)}&lang=${language}${voiceParam}`;
  const cacheKey = `${language}:${voiceId || "default"}:${cleanText}`;

  const ctx = getVoiceAudioContext();
  const cachedBuf = ttsBufferCache.get(cacheKey);
  if (ctx && cachedBuf) {
    if (ctx.state === "suspended") {
      ctx.resume().then(() => playBuffer(ctx, cachedBuf, reqId)).catch(() => {});
    } else {
      playBuffer(ctx, cachedBuf, reqId);
    }
    return;
  }

  fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
    .then(async (arr) => {
      if (reqId !== activeRequestId) return;
      if (ctx) {
        const decoded = await ctx.decodeAudioData(arr.slice(0));
        ttsBufferCache.set(cacheKey, decoded);
        if (ctx.state === "suspended") {
          await ctx.resume().catch(() => {});
        }
        playBuffer(ctx, decoded, reqId);
      } else {
        const blob = new Blob([arr], { type: "audio/mpeg" });
        const objUrl = URL.createObjectURL(blob);
        const audio = new Audio(objUrl);
        activeHtmlAudio = audio;
        audio.play().catch(() => {});
      }
    })
    .catch(() => {
      // Fallback to direct HTMLAudio if decode fails
      if (reqId !== activeRequestId) return;
      const audio = new Audio(url);
      activeHtmlAudio = audio;
      audio.play().catch(() => {});
    });
}
