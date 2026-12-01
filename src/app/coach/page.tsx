"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import {
  ArrowLeft,
  GraduationCap,
  Lightbulb,
  RotateCcw,
  Swords,
  Undo2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { triggerPostMatchRatingPrompt } from "@/components/layout/SiteRatingWidget";
import { findBestMove } from "@/lib/chess-helpers";
import { playChessSound, speakCoachLine } from "@/lib/sound-engine";
import { useAcademyStore } from "@/lib/store";
import type { BoardArrowSpec } from "@/types/academy";

export default function CoachGamePage() {
  const { language, boardSettings, updateBoardSettings, recordCoachGame } =
    useAcademyStore();

  const [chess] = useState(() => new Chess());
  const [fen, setFen] = useState(chess.fen());
  const [playerColor, setPlayerColor] = useState<"white" | "black">("white");
  const [lastMove, setLastMove] = useState<{ from: string; to: string }>();
  const [arrows, setArrows] = useState<BoardArrowSpec[]>([]);
  const [moveLog, setMoveLog] = useState<string[]>([]);
  const [isBlunder, setIsBlunder] = useState(false);
  const [coachMessage, setCoachMessage] = useState<{ en: string; bn: string }>({
    en: "Make your first move! I will guide you live with Red & Green arrows.",
    bn: "আপনার প্রথম চাল দিন! ভুল করলে বা সেরা চাল থাকলে আমি লাল-সবুজ অ্যারো দিয়ে বুঝিয়ে দেব।",
  });
  const [gameOverText, setGameOverText] = useState<string | null>(null);

  const playTeacherTurn = (currentChess: Chess) => {
    if (currentChess.isGameOver()) {
      const won =
        currentChess.isCheckmate() &&
        ((playerColor === "white" && currentChess.turn() === "b") ||
          (playerColor === "black" && currentChess.turn() === "w"));
      recordCoachGame(won);
      setGameOverText(
        currentChess.isCheckmate()
          ? won
            ? "Checkmate! You beat the Chess Teacher!"
            : "Checkmate! Teacher won this round — click New to try again."
          : "Game Drawn!"
      );
      playChessSound("end", boardSettings.soundTheme, boardSettings.soundEnabled);
      triggerPostMatchRatingPrompt();
      return;
    }

    const { bestMove } = findBestMove(currentChess.fen(), 2);
    if (!bestMove) return;

    setTimeout(() => {
      const reply = currentChess.move(bestMove);
      if (!reply) return;
      setFen(currentChess.fen());
      setLastMove({ from: reply.from, to: reply.to });
      setMoveLog((prev) => [...prev, reply.san]);
      playChessSound(
        reply.san.includes("+")
          ? "check"
          : reply.captured
            ? "capture"
            : "opponent",
        boardSettings.soundTheme,
        boardSettings.soundEnabled
      );

      if (currentChess.isGameOver()) {
        recordCoachGame(false);
        setGameOverText(
          currentChess.isCheckmate()
            ? "Checkmate! Teacher won this round."
            : "Game Drawn!"
        );
        triggerPostMatchRatingPrompt();
      }
    }, 1000);
  };

  const handlePlayerMove = (from: string, to: string) => {
    if (gameOverText) return false;
    const expectedTurn = playerColor === "white" ? "w" : "b";
    if (chess.turn() !== expectedTurn) return false;

    const fenBefore = chess.fen();
    const prevMove = chess.move({ from, to, promotion: "q" });
    if (!prevMove) {
      playChessSound("illegal", boardSettings.soundTheme, boardSettings.soundEnabled);
      return false;
    }

    const fenAfter = chess.fen();
    setFen(fenAfter);
    setLastMove({ from, to });
    setMoveLog((prev) => [...prev, prevMove.san]);
    playChessSound(
      prevMove.san.includes("+")
        ? "check"
        : prevMove.captured
          ? "capture"
          : "move",
      boardSettings.soundTheme,
      boardSettings.soundEnabled
    );

    // Defer minimax evaluation until after the piece paints on the board (0ms lag)
    window.setTimeout(() => {
      const evalBefore = findBestMove(fenBefore, 2);
      const evalAfter = findBestMove(fenAfter, 2);
      const swing =
        playerColor === "white"
          ? evalAfter.scoreCp - evalBefore.scoreCp
          : evalBefore.scoreCp - evalAfter.scoreCp;

      const newArrows: BoardArrowSpec[] = [];
      let msg: { en: string; bn: string };

      if (swing < -140 && evalBefore.bestMove) {
        setIsBlunder(true);
        newArrows.push({ from, to, intent: "threat" });
        newArrows.push({
          from: evalBefore.bestMove.from,
          to: evalBefore.bestMove.to,
          intent: "best",
        });
        msg = {
          en: `Mistake! ${prevMove.san} drops material. Best move was ${evalBefore.bestMove.san} (Green arrow) — tap Undo to fix it!`,
          bn: `ভুল চাল! ${prevMove.san} খেলায় পয়েন্ট নষ্ট হচ্ছে। সেরা চাল ছিল ${evalBefore.bestMove.san} (সবুজ অ্যারো) — Undo চাপুন!`,
        };
      } else {
        setIsBlunder(false);
        newArrows.push({ from, to, intent: "best" });
        msg = {
          en: `Great move (${prevMove.san})! Good piece activity and board control.`,
          bn: `দারুণ চাল (${prevMove.san})! আপনার গুটি ভালো পজিশনে যাচ্ছে।`,
        };
      }

      setArrows(newArrows);
      setCoachMessage(msg);
      speakCoachLine(msg[language], language, Boolean(boardSettings.voiceEnabled));
      playTeacherTurn(chess);
    }, 30);

    return true;
  };

  const showHint = () => {
    if (gameOverText) return;
    const { bestMove } = findBestMove(chess.fen(), 2);
    if (!bestMove) return;
    setArrows([{ from: bestMove.from, to: bestMove.to, intent: "best" }]);
    setIsBlunder(false);
    setCoachMessage({
      en: `Teacher Hint: Consider playing ${bestMove.san} (shown by the Green arrow).`,
      bn: `টিচার হিন্ট: সবুজ অ্যারো অনুযায়ী ${bestMove.san} চালটি খেলে দেখতে পারেন।`,
    });
  };

  const startNewGame = (side: "white" | "black") => {
    chess.reset();
    setPlayerColor(side);
    setGameOverText(null);
    setArrows([]);
    setIsBlunder(false);
    setMoveLog([]);
    setLastMove(undefined);
    setFen(chess.fen());
    setCoachMessage({
      en: "New game started! Play your opening move.",
      bn: "নতুন খেলা শুরু! আপনার ওপেনিং চাল দিন।",
    });
    playChessSound("start", boardSettings.soundTheme, boardSettings.soundEnabled);
    if (side === "black") {
      playTeacherTurn(chess);
    }
  };

  const handleUndo = () => {
    chess.undo();
    chess.undo();
    setFen(chess.fen());
    setArrows([]);
    setIsBlunder(false);
    setGameOverText(null);
    setMoveLog((prev) => prev.slice(0, Math.max(0, prev.length - 2)));
    setLastMove(undefined);
  };

  return (
    <div className="mx-auto max-w-6xl px-3 py-3 sm:px-6 sm:py-6">
      {/* Top Compact Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-bold text-[#0F172A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Store
          </Link>
          <span className="font-display text-base font-bold text-[#0F172A] sm:text-xl">
            {language === "bn" ? "টিচারের সাথে খেলুন" : "Play With Teacher"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => startNewGame("white")}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
              playerColor === "white"
                ? "bg-[#22A84E] text-white"
                : "border border-[#32363F] bg-[#25282E] text-[#CBD5E1]"
            }`}
          >
            White
          </button>
          <button
            type="button"
            onClick={() => startNewGame("black")}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
              playerColor === "black"
                ? "bg-[#22A84E] text-white"
                : "border border-[#32363F] bg-[#25282E] text-[#CBD5E1]"
            }`}
          >
            Black
          </button>
        </div>
      </div>

      {/* Full-Viewport Chess.com-Style Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* Left/Top: Large Dominant Chessboard + Top Teacher Bar */}
        <div className="min-w-0 space-y-3 lg:col-span-7">
          {/* Teacher Commentary Banner RIGHT ABOVE BOARD (Fixed height prevents board jumping on mobile) */}
          <div
            className={`flex h-[96px] items-center gap-3 overflow-hidden rounded-xl border p-3.5 sm:h-[104px] sm:p-4 ${
              isBlunder
                ? "border-[#EF4444]/40 bg-[#7F1D1D]/25"
                : "border-[#22A84E]/40 bg-[#25282E]"
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${
                isBlunder ? "bg-[#DC2626]" : "bg-[#22A84E]"
              }`}
            >
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9CA3AF]">
                {language === "bn" ? "টিচার বলছেন" : "Chess Teacher"}
              </p>
              <p className="mt-0.5 line-clamp-2 text-sm font-extrabold leading-snug text-white sm:text-base">
                {gameOverText || coachMessage[language]}
              </p>
            </div>
          </div>

          {/* Full-Width Crisp Chessboard */}
          <div className="mx-auto w-full max-w-[560px] lg:max-w-none">
            <EditorialBoard
              id="coach-board"
              fen={fen}
              orientation={playerColor}
              lastMove={lastMove}
              arrows={arrows}
              interactive={!gameOverText}
              onMove={handlePlayerMove}
            />
          </div>

          {/* Bottom Controls Bar */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={showHint}
              className="btn-chess-dark flex h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold"
            >
              <Lightbulb className="h-4 w-4 text-[#F59E0B]" />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              className="btn-chess-dark flex h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold"
            >
              <Undo2 className="h-4 w-4" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={() =>
                updateBoardSettings({ voiceEnabled: !boardSettings.voiceEnabled })
              }
              className="btn-chess-dark flex h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold"
            >
              {boardSettings.voiceEnabled ? (
                <Volume2 className="h-4 w-4 text-[#4ADE80]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#9CA3AF]" />
              )}
              <span>Voice</span>
            </button>
            <button
              type="button"
              onClick={() => startNewGame(playerColor)}
              className="btn-chess-primary flex h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-bold"
            >
              <RotateCcw className="h-4 w-4" />
              <span>New</span>
            </button>
          </div>
        </div>

        {/* Right Panel: Move History, Legend & Free Demo Drill Link */}
        <div className="space-y-4 lg:col-span-5">
          <div className="chess-panel space-y-3 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-white">
                {language === "bn" ? "চাল তালিকা (Move List)" : "Move History"}
              </h2>
              <span className="font-mono-code text-xs font-bold text-[#9CA3AF]">
                {Math.ceil(moveLog.length / 2)} moves
              </span>
            </div>

            <div className="flex min-h-[96px] flex-wrap content-start gap-1.5 rounded-xl border border-[#32363F] bg-[#1F2228] p-3">
              {moveLog.length === 0 ? (
                <span className="text-xs text-[#9CA3AF]">
                  Moves will appear here as you play...
                </span>
              ) : (
                moveLog.map((san, idx) => (
                  <span
                    key={`${san}-${idx}`}
                    className="rounded-md bg-[#2A2E36] px-2 py-0.5 font-mono-code text-xs font-bold text-white"
                  >
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}.` : ""}
                    {san}
                  </span>
                ))
              )}
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#16A34A]" />
                Best Move
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#EF4444]" />
                Mistake
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#22A84E]/40 bg-[#22A84E]/10 p-4">
            <h3 className="font-display text-sm font-extrabold text-white">
              {language === "bn"
                ? "ফ্রি গ্যাম্বিট ড্রিল প্র্যাকটিস করুন"
                : "Practice Free Gambit Drills"}
            </h3>
            <p className="mt-1 text-xs text-[#CBD5E1]">
              {language === "bn"
                ? "স্ট্যাফোর্ড গ্যাম্বিট ট্র্যাপটি যতবার খুশি বোর্ডে প্র্যাকটিস করুন।"
                : "Drill the 8-move Stafford Gambit trap unlimited times for free."}
            </p>
            <Link
              href="/practice/stafford-8-move-mate"
              className="btn-chess-primary mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-extrabold"
            >
              <Swords className="h-4 w-4" />
              <span>Practice Stafford Trap (Free)</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
