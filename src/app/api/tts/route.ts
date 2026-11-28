import crypto from "crypto";
import { execFile } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { promisify } from "util";
import { NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitHit,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const execFileAsync = promisify(execFile);

const TTS_CACHE_DIR = path.join(process.cwd(), ".next", "cache", "academy-tts");
const FALLBACK_CACHE_DIR = path.join(os.tmpdir(), "chess-gambit-tts");

function getCacheDir(): string {
  try {
    fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
    return TTS_CACHE_DIR;
  } catch {
    fs.mkdirSync(FALLBACK_CACHE_DIR, { recursive: true });
    return FALLBACK_CACHE_DIR;
  }
}

function formatChessTextForSpeech(raw: string): string {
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

const NEURAL_VOICES = {
  en: "en-US-AvaNeural",
  bn: "bn-IN-BashkarNeural",
} as const;

const ALLOWED_VOICES = new Set<string>([
  "en-US-AvaNeural",
  "en-US-EmmaNeural",
  "en-US-BrianNeural",
  "en-IN-NeerjaExpressiveNeural",
  "en-IN-PrabhatNeural",
  "en-US-AndrewNeural",
  "bn-IN-BashkarNeural",
  "bn-IN-TanishaaNeural",
]);

async function synthesizeAndServe(
  rawText: string,
  langParam: string,
  requestedVoice?: string
) {
  const language = langParam === "bn" ? "bn" : "en";
  const cleanText = formatChessTextForSpeech(rawText.slice(0, 500));

  if (!cleanText) {
    return NextResponse.json({ error: "Text is required." }, { status: 400 });
  }

  const voice =
    requestedVoice && ALLOWED_VOICES.has(requestedVoice)
      ? requestedVoice
      : NEURAL_VOICES[language];
  const hash = crypto
    .createHash("sha256")
    .update(`${voice}:${cleanText}`)
    .digest("hex")
    .slice(0, 24);

  const cacheDir = getCacheDir();
  const outPath = path.join(cacheDir, `${hash}.mp3`);

  if (!fs.existsSync(outPath)) {
    const pyScript = `
import asyncio, sys, edge_tts
async def main():
    comm = edge_tts.Communicate(sys.argv[1], sys.argv[2])
    await comm.save(sys.argv[3])
asyncio.run(main())
`;
    await execFileAsync(
      "python3",
      ["-c", pyScript, cleanText, voice, outPath],
      { timeout: 15000 }
    );
  }

  const mp3 = fs.readFileSync(outPath);
  return new NextResponse(new Uint8Array(mp3), {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const rlKey = `tts:${ip}`;
  const rl = checkRateLimit(rlKey, 80, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }
  recordRateLimitHit(rlKey, 80, 5 * 60 * 1000);

  try {
    const url = new URL(req.url);
    const text = url.searchParams.get("text") || "";
    const lang = url.searchParams.get("lang") || "en";
    const voice = url.searchParams.get("voice") || undefined;
    return await synthesizeAndServe(text, lang, voice);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "TTS generation failed." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin blocked." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rlKey = `tts:${ip}`;
  const rl = checkRateLimit(rlKey, 80, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }
  recordRateLimitHit(rlKey, 80, 5 * 60 * 1000);

  try {
    const body = (await req.json()) as {
      text?: string;
      language?: string;
      voice?: string;
    };
    return await synthesizeAndServe(
      String(body.text || ""),
      String(body.language || "en"),
      body.voice ? String(body.voice) : undefined
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "TTS generation failed." },
      { status: 500 }
    );
  }
}
