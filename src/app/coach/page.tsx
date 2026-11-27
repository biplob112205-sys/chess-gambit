"use client";

import React, { useState } from "react";
import { Chess } from "chess.js";
import { GraduationCap, RotateCcw, Undo2, Volume2, VolumeX } from "lucide-react";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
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
  const [coachMessage, setCoachMessage] = useState<{ en: string; bn: string }>({
    en: "Make your opening move! I will show Red/Green arrows if you miss a stronger plan.",
    bn: "আপনার প্রথম চাল দিন! ভালো চাল বা ভুল হলে আমি লাল-সবুজ অ্যারো দিয়ে দেখিয়ে দেব।",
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
            ? "Checkmate! You beat the Teacher!"
            : "Checkmate! Teacher won this round."
          : "Game Draw!"
      );
      playChessSound("end", boardSettings.soundTheme, boardSettings.soundEnabled);
      return;
    }

    const { bestMove } = findBestMove(currentChess.fen(), 2);
    if (!bestMove) return;

    setTimeout(() => {
      const reply = currentChess.move(bestMove);
      if (!reply) return;
      setFen(currentChess.fen());
      setLastMove({ from: reply.from, to: reply.to });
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
          currentChess.isCheckmate() ? "Checkmate! Teacher won." : "Draw!"
        );
      }
    }, 350);
  };

  const handlePlayerMove = (from: string, to: string) => {
    if (gameOverText) return false;
    const expectedTurn = playerColor === "white" ? "w" : "b";
    if (chess.turn() !== expectedTurn) return false;

    const evalBefore = findBestMove(chess.fen(), 2);
    const prevMove = chess.move({ from, to, promotion: "q" });
    if (!prevMove) {
      playChessSound("illegal", boardSettings.soundTheme, boardSettings.soundEnabled);
      return false;
    }

    const evalAfter = findBestMove(chess.fen(), 2);
    const swing =
      playerColor === "white"
        ? evalAfter.scoreCp - evalBefore.scoreCp
        : evalBefore.scoreCp - evalAfter.scoreCp;

    const newArrows: BoardArrowSpec[] = [];
    let msg: { en: string; bn: string };

    if (swing < -140 && evalBefore.bestMove) {
      newArrows.push({
        from,
        to,
        intent: "threat",
      });
      newArrows.push({
        from: evalBefore.bestMove.from,
        to: evalBefore.bestMove.to,
        intent: "best",
      });
      msg = {
        en: `Careful! ${prevMove.san} loses material. Better was ${evalBefore.bestMove.san} (Green arrow).`,
        bn: `সাবধান! ${prevMove.san} ভুল চাল ছিল। সেরা চাল ছিল ${evalBefore.bestMove.san} (সবুজ অ্যারো)।`,
      };
    } else {
      newArrows.push({ from, to, intent: "best" });
      msg = {
        en: `Solid move (${prevMove.san})! Keep controlling the center and watch tactics.`,
        bn: `ভালো চাল (${prevMove.san})! কেন্দ্রের দখল ধরে রাখুন।`,
      };
    }

    setArrows(newArrows);
    setCoachMessage(msg);
    speakCoachLine(msg[language], language, Boolean(boardSettings.voiceEnabled));
    setFen(chess.fen());
    setLastMove({ from, to });

    playChessSound(
      prevMove.san.includes("+")
        ? "check"
        : prevMove.captured
          ? "capture"
          : "move",
      boardSettings.soundTheme,
      boardSettings.soundEnabled
    );

    playTeacherTurn(chess);
    return true;
  };

  const startNewGame = (side: "white" | "black") => {
    chess.reset();
    setPlayerColor(side);
    setGameOverText(null);
    setArrows([]);
    setLastMove(undefined);
    setFen(chess.fen());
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
    setGameOverText(null);
    setLastMove(undefined);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#181715] sm:text-2xl">
            {language === "bn" ? "টিচারের সাথে খেলুন" : "Play With Teacher"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              updateBoardSettings({ voiceEnabled: !boardSettings.voiceEnabled })
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs font-bold text-[#181715]"
          >
            {boardSettings.voiceEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#0F766E]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#706B61]" />
            )}
            Voice
          </button>
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs font-bold text-[#181715]"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => startNewGame(playerColor)}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs font-bold text-[#181715]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="chess-panel rounded-2xl p-3 sm:p-4 lg:col-span-6">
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

        <div className="chess-panel space-y-4 rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-[#0F766E]">
              {language === "bn" ? "টিচার ফিডব্যাক" : "Teacher Feedback"}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => startNewGame("white")}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  playerColor === "white"
                    ? "bg-[#181715] text-white"
                    : "border border-[#E5E2DA] bg-white"
                }`}
              >
                White
              </button>
              <button
                type="button"
                onClick={() => startNewGame("black")}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  playerColor === "black"
                    ? "bg-[#181715] text-white"
                    : "border border-[#E5E2DA] bg-white"
                }`}
              >
                Black
              </button>
            </div>
          </div>

          <p className="rounded-xl border border-[#E5E2DA] bg-[#FAF8F3] p-4 text-sm leading-relaxed text-[#181715]">
            {gameOverText || coachMessage[language]}
          </p>

          <div className="flex items-center gap-4 text-[11px] font-semibold text-[#706B61]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0F766E]" />
              Best Move
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
              Mistake / Blunder
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
