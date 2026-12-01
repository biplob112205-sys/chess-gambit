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

let sharedAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = "auto";
  }
  return sharedAudio;
}

export function unlockCoachAudio(): void {
  if (audioUnlocked || typeof window === "undefined") return;
  const audio = getSharedAudio();
  if (!audio) return;
  audioUnlocked = true;
  // Unlock HTMLAudioElement inside a direct user tap so iOS/Android allows later playback
  const silentWav =
    "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
  try {
    audio.src = silentWav;
    audio.volume = 0;
    const p = audio.play();
    if (p) {
      p.then(() => {
        audio.pause();
        audio.volume = 1;
      }).catch(() => {
        audio.volume = 1;
      });
    }
  } catch {
    audio.volume = 1;
  }
}

export function stopCoachSpeech(): void {
  if (sharedAudio) {
    try {
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch {
      // Ignore audio stop errors
    }
  }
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

export function speakCoachLine(
  rawText: string,
  language: "en" | "bn",
  enabled: boolean,
  voiceId?: string
): void {
  if (!enabled || typeof window === "undefined") return;

  const cleanText = formatChessTextForSpeech(rawText);
  if (!cleanText) return;

  const audio = getSharedAudio();
  if (!audio) return;

  try {
    audio.pause();
    const voiceParam = voiceId ? `&voice=${encodeURIComponent(voiceId)}` : "";
    audio.src = `/api/tts?text=${encodeURIComponent(cleanText)}&lang=${language}${voiceParam}`;
    // Play synchronously inside user gesture so browser never blocks or falls back to robotic TTS
    audio.play().catch(() => {
      // Ignore autoplay restriction if triggered outside user interaction
    });
  } catch {
    // Ignore audio playback errors
  }
}
