"use client";

import React, { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Chess } from "chess.js";
import {
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  GitBranch,
  Lightbulb,
  LockOpen,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { CheckoutModal } from "@/components/checkout/CheckoutModal";
import { EditorialBoard } from "@/components/chess/EditorialBoard";
import { triggerPostMatchRatingPrompt } from "@/components/layout/SiteRatingWidget";
import { getDrillBySlug, PDF_PLAYBOOKS } from "@/data/catalog";
import {
  getGambitTreeBySlug,
  type GambitBranchOption,
} from "@/data/gambit-trees";
import {
  evaluateContinuationMove,
  getCoachContinuationAdvice,
  type ContinuationAdvice,
} from "@/lib/chess-helpers";
import { playChessSound } from "@/lib/sound-engine";
import { useAcademyStore, useAuth } from "@/lib/store";
import {
  COACH_VOICE_PRESETS,
  speakCoachLine,
  stopCoachSpeech,
} from "@/lib/voice-coach";

const TRIAL_DURATION_SEC = 120; // 2-minute free trial on paid drills

export default function DrillPlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const drill = getDrillBySlug(slug);
  const tree = getGambitTreeBySlug(slug);
  if (!drill || !tree) notFound();

  const { user } = useAuth();
  const { language, recordDrillAttempt, boardSettings, showToast, isUnlocked } =
    useAcademyStore();

  const linkedPaidPdf = PDF_PLAYBOOKS.find((p) => p.linkedDrillSlug === slug);
  const isFreeDemo = slug === "stafford-8-move-mate" || !linkedPaidPdf;
  const hasFullAccess =
    isFreeDemo || (linkedPaidPdf ? isUnlocked(linkedPaidPdf.id) : true);

  const [trialSecondsLeft, setTrialSecondsLeft] = useState(TRIAL_DURATION_SEC);
  const trialExpired = !hasFullAccess && trialSecondsLeft <= 0;

  const [fen, setFen] = useState(tree.startFen);
  const [boardOrientation, setBoardOrientation] = useState<"white" | "black">(
    tree.orientation
  );
  const [nodeId, setNodeId] = useState(tree.initialNodeId);
  const [moveCount, setMoveCount] = useState(1);
  const [isBotThinking, setIsBotThinking] = useState(
    Boolean(tree.openingOpponentSan)
  );
  const [solved, setSolved] = useState(false);
  const [drillStage, setDrillStage] = useState<"gambit" | "conversion">("gambit");
  const [conversionAdvice, setConversionAdvice] =
    useState<ContinuationAdvice | null>(null);
  const [fenHistory, setFenHistory] = useState<string[]>([]);
  const [lastBlunderWarning, setLastBlunderWarning] = useState<string | null>(
    null
  );
  const [mistakeMade, setMistakeMade] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [showHintArrow, setShowHintArrow] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState<string>("en-US-AvaNeural");
  const [lastMove, setLastMove] = useState<{ from: string; to: string }>();
  const [lastOpponentBranch, setLastOpponentBranch] =
    useState<GambitBranchOption | null>(null);
  const [branchRunSeed, setBranchRunSeed] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const pendingTimerRef = useRef<number | null>(null);
  const playerSide = tree.orientation;
  const currentNode = tree.nodes[nodeId];

  const speakText = useCallback(
    (text: string) => {
      speakCoachLine(text, language, voiceEnabled, selectedVoice);
    },
    [voiceEnabled, language, selectedVoice]
  );

  // Auto-play opening opponent move (e.g. 1. e4 / 1. d4) when player is Black
  useEffect(() => {
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }

    if (!tree.openingOpponentSan) {
      return;
    }

    pendingTimerRef.current = window.setTimeout(() => {
      const c = new Chess(tree.startFen);
      const reply = c.move(tree.openingOpponentSan!);
      if (reply) {
        setFen(c.fen());
        setLastMove({ from: reply.from, to: reply.to });
        playChessSound(
          "opponent",
          boardSettings.soundTheme,
          boardSettings.soundEnabled
        );
      }
      setIsBotThinking(false);
    }, 650);

    return () => {
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = null;
      }
    };
  }, [
    tree.startFen,
    tree.openingOpponentSan,
    branchRunSeed,
    boardSettings.soundTheme,
    boardSettings.soundEnabled,
  ]);

  useEffect(() => {
    return () => {
      stopCoachSpeech();
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (hasFullAccess || trialSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setTrialSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasFullAccess, trialSecondsLeft]);

  // Compute exact SAN for the current expected move (Phase 1)
  const expectedMoveInfo = (() => {
    if (drillStage !== "gambit" || !currentNode || isBotThinking) return null;
    try {
      const c = new Chess(fen);
      const m = c.move({
        from: currentNode.playerFrom,
        to: currentNode.playerTo,
        promotion: currentNode.promotion || "q",
      });
      return m
        ? {
            san: m.san,
            from: currentNode.playerFrom,
            to: currentNode.playerTo,
          }
        : null;
    } catch {
      return null;
    }
  })();

  const finishWithVictory = useCallback(
    (msgEn: string, msgBn: string) => {
      setSolved(true);
      recordDrillAttempt(drill.slug, !mistakeMade);
      triggerPostMatchRatingPrompt();
      window.setTimeout(() => {
        playChessSound(
          "end",
          boardSettings.soundTheme,
          boardSettings.soundEnabled
        );
      }, 250);
      const doneMsg = language === "bn" ? msgBn : msgEn;
      speakText(doneMsg);
      showToast({
        type: "success",
        title: language === "bn" ? "ম্যাচ জয় সম্পন্ন!" : "Gambit Mastered!",
        message: doneMsg,
      });
    },
    [
      boardSettings.soundEnabled,
      boardSettings.soundTheme,
      drill.slug,
      language,
      mistakeMade,
      recordDrillAttempt,
      showToast,
      speakText,
    ]
  );

  const executeConversionBotReply = useCallback(
    (chessAfterPlayer: Chess, announceTransition = false) => {
      if (chessAfterPlayer.isGameOver()) {
        if (chessAfterPlayer.isCheckmate()) {
          finishWithVictory(
            "Checkmate! You mastered this gambit from Move 1 to Victory!",
            "চেকমেট! শুরু থেকে শেষ পর্যন্ত গ্যাম্বিটটি দারুণভাবে জিতেছেন!"
          );
        } else {
          finishWithVictory(
            "Game ended in a draw after your gambit.",
            "গ্যাম্বিটের পর খেলাটি ড্র হয়েছে।"
          );
        }
        return;
      }

      setIsBotThinking(true);
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
      }
      pendingTimerRef.current = window.setTimeout(() => {
        const botAdvice = getCoachContinuationAdvice(chessAfterPlayer.fen());
        if (botAdvice.bestMove) {
          const reply = chessAfterPlayer.move(botAdvice.bestMove);
          if (reply) {
            setFen(chessAfterPlayer.fen());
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
          }
        }

        if (chessAfterPlayer.isGameOver()) {
          setIsBotThinking(false);
          finishWithVictory(
            "Game Over! Great conversion from the gambit.",
            "গেম শেষ! গ্যাম্বিট থেকে দারুণভাবে ম্যাচ শেষ করেছেন।"
          );
          return;
        }

        const nextAdvice = getCoachContinuationAdvice(chessAfterPlayer.fen());
        setConversionAdvice(nextAdvice);
        setMoveCount((c) => c + 1);
        setIsBotThinking(false);

        if (announceTransition) {
          const intro =
            language === "bn"
              ? `গ্যাম্বিট সেটআপ সম্পন্ন! এবার ম্যাচ জিতুন: ${nextAdvice.prompt.bn}`
              : `Gambit setup complete! Now finish the game: ${nextAdvice.prompt.en}`;
          speakText(intro);
        } else {
          speakText(nextAdvice.prompt[language]);
        }
      }, 750);
    },
    [
      boardSettings.soundEnabled,
      boardSettings.soundTheme,
      finishWithVictory,
      language,
      speakText,
    ]
  );

  const executeOpponentBranch = (
    chessAfterPlayer: Chess,
    branch: GambitBranchOption
  ) => {
    setIsBotThinking(true);
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
    }
    pendingTimerRef.current = window.setTimeout(() => {
      const reply = chessAfterPlayer.move(branch.opponentSan);
      if (reply) {
        setFen(chessAfterPlayer.fen());
        setLastMove({ from: reply.from, to: reply.to });
        setLastOpponentBranch(branch);
        playChessSound(
          reply.san.includes("+")
            ? "check"
            : reply.captured
              ? "capture"
              : "opponent",
          boardSettings.soundTheme,
          boardSettings.soundEnabled
        );
      }
      const nextNode = tree.nodes[branch.nextNodeId];
      setNodeId(branch.nextNodeId);
      setMoveCount((c) => c + 1);
      setIsBotThinking(false);
      if (nextNode) {
        speakText(nextNode.prompt[language]);
      }
    }, 950);
  };

  const handleMove = (from: string, to: string) => {
    if (solved || trialExpired || isBotThinking) return false;

    // PHASE 2: Guided Win Conversion until Checkmate
    if (drillStage === "conversion") {
      const fenBefore = fen;
      const chess = new Chess(fenBefore);
      let m = null;
      try {
        m = chess.move({ from, to, promotion: "q" });
      } catch {
        return false;
      }
      if (!m) return false;

      const fenAfter = chess.fen();
      setFenHistory((prev) => [...prev, fenBefore]);
      setFen(fenAfter);
      setLastMove({ from, to });
      setShowHintArrow(false);
      setLastBlunderWarning(null);

      playChessSound(
        m.san.includes("#") || m.san.includes("+")
          ? "check"
          : m.captured
            ? "capture"
            : "move",
        boardSettings.soundTheme,
        boardSettings.soundEnabled
      );

      if (chess.isCheckmate()) {
        finishWithVictory(
          "Checkmate! You mastered this gambit from Move 1 to Victory!",
          "চেকমেট! শুরু থেকে শেষ পর্যন্ত গ্যাম্বিটটি দারুণভাবে জিতেছেন!"
        );
        return true;
      }

      // Defer minimax evaluation until after the browser paints the moved piece
      const beforeFen = fenBefore;
      const afterFen = fenAfter;
      const prevAdvice = conversionAdvice;
      window.setTimeout(() => {
        const evalCheck = evaluateContinuationMove(
          beforeFen,
          afterFen,
          playerSide
        );
        if (evalCheck.isBlunder && prevAdvice?.bestMove) {
          const warn =
            language === "bn"
              ? `সতর্কতা: এই চালে সুবিধা কমে গেছে! কোচের সেরা চাল ছিল ${prevAdvice.bestMove.san} — চাইলে Undo করতে পারেন।`
              : `Careful: that drops your advantage! Coach preferred ${prevAdvice.bestMove.san} — you can Undo or keep playing.`;
          setLastBlunderWarning(warn);
          showToast({
            type: "error",
            title: language === "bn" ? "কোচের সতর্কতা" : "Coach Warning",
            message: warn,
          });
        }
      }, 60);

      executeConversionBotReply(chess, false);
      return true;
    }

    // PHASE 1: Step-by-Step Gambit Setup & Trap
    if (!currentNode) return false;

    if (from === currentNode.playerFrom && to === currentNode.playerTo) {
      const chess = new Chess(fen);
      const m = chess.move({
        from,
        to,
        promotion: currentNode.promotion || "q",
      });
      if (!m) return false;

      setLastMove({ from, to });
      setWrongAttempts(0);
      setShowHintArrow(false);

      playChessSound(
        m.san.includes("#") || m.san.includes("+")
          ? "check"
          : m.captured
            ? "capture"
            : "move",
        boardSettings.soundTheme,
        boardSettings.soundEnabled
      );

      const branches = currentNode.opponentBranches;
      if (branches && branches.length > 0) {
        setFen(chess.fen());
        // Rotate opponent reply across valid gambit lines on each run so every variation is practiced
        const chosen =
          branches[(branchRunSeed + moveCount) % branches.length] || branches[0];
        executeOpponentBranch(chess, chosen);
      } else if (chess.isCheckmate()) {
        setFen(chess.fen());
        finishWithVictory(
          "Checkmate! You mastered this gambit from Move 1 to Victory!",
          "চেকমেট! শুরু থেকে শেষ পর্যন্ত গ্যাম্বিটটি দারুণভাবে জিতেছেন!"
        );
      } else {
        setFen(chess.fen());
        setDrillStage("conversion");
        setLastOpponentBranch(null);
        setFenHistory([]);
        showToast({
          type: "success",
          title:
            language === "bn"
              ? "ধাপ ১ সম্পন্ন: গ্যাম্বিট তৈরি!"
              : "Phase 1 Complete: Gambit Ready!",
          message:
            language === "bn"
              ? "এবার ম্যাচটি জিতে গেম শেষ করুন!"
              : "Now continue from here and finish the game!",
        });
        executeConversionBotReply(chess, true);
      }
      return true;
    }

    const nextWrong = wrongAttempts + 1;
    setMistakeMade(true);
    setWrongAttempts(nextWrong);
    playChessSound("illegal", boardSettings.soundTheme, boardSettings.soundEnabled);

    if (nextWrong >= 2) {
      setShowHintArrow(true);
      const hintLine = expectedMoveInfo
        ? `${expectedMoveInfo.from} to ${expectedMoveInfo.to} (${expectedMoveInfo.san}). ${currentNode.explanation[language]}`
        : currentNode.explanation[language];
      speakText(hintLine);
      showToast({
        type: "error",
        title:
          language === "bn"
            ? `অ্যারো দেখুন: ${currentNode.playerFrom} → ${currentNode.playerTo}`
            : `Follow Arrow: ${currentNode.playerFrom} → ${currentNode.playerTo}`,
        message: currentNode.explanation[language],
      });
    } else {
      const nudge =
        language === "bn"
          ? "ভুল চাল! আবার চেষ্টা করুন বা Show Arrow চাপুন।"
          : "Wrong move! Try again — one more miss will show the arrow.";
      speakText(nudge);
      showToast({
        type: "error",
        title: language === "bn" ? "ভুল চাল!" : "Wrong Move",
        message: nudge,
      });
    }
    return false;
  };

  const resetDrill = () => {
    if (trialExpired) return;
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    setFen(tree.startFen);
    setNodeId(tree.initialNodeId);
    setMoveCount(1);
    setSolved(false);
    setDrillStage("gambit");
    setConversionAdvice(null);
    setFenHistory([]);
    setLastBlunderWarning(null);
    setMistakeMade(false);
    setWrongAttempts(0);
    setShowHintArrow(false);
    setLastMove(undefined);
    setLastOpponentBranch(null);
    setIsBotThinking(Boolean(tree.openingOpponentSan));
    setBranchRunSeed((s) => s + 1);
  };

  const undoConversionMove = () => {
    if (drillStage !== "conversion" || fenHistory.length === 0 || isBotThinking) {
      return;
    }
    const previousFen = fenHistory[fenHistory.length - 1];
    setFenHistory((prev) => prev.slice(0, -1));
    setFen(previousFen);
    setLastBlunderWarning(null);
    setShowHintArrow(false);
    setConversionAdvice(getCoachContinuationAdvice(previousFen));
  };

  const triggerHint = () => {
    if (solved || trialExpired || isBotThinking) return;
    if (drillStage === "conversion") {
      if (!conversionAdvice?.bestMove) return;
      setShowHintArrow(true);
      const bm = conversionAdvice.bestMove;
      speakText(
        `Play ${bm.from} to ${bm.to}. ${conversionAdvice.explanation[language]}`
      );
      return;
    }
    if (!currentNode) return;
    setShowHintArrow(true);
    const hintLine = expectedMoveInfo
      ? `Play ${expectedMoveInfo.from} to ${expectedMoveInfo.to}. ${currentNode.explanation[language]}`
      : currentNode.explanation[language];
    speakText(hintLine);
  };

  const mins = String(Math.floor(trialSecondsLeft / 60)).padStart(2, "0");
  const secs = String(trialSecondsLeft % 60).padStart(2, "0");

  const activeArrows =
    solved || !showHintArrow || isBotThinking
      ? []
      : drillStage === "conversion"
        ? conversionAdvice?.bestMove
          ? [
              {
                from: conversionAdvice.bestMove.from,
                to: conversionAdvice.bestMove.to,
                intent: "best" as const,
              },
            ]
          : []
        : currentNode
          ? [
              {
                from: currentNode.playerFrom,
                to: currentNode.playerTo,
                intent: "best" as const,
              },
            ]
          : [];

  const phaseLabel =
    drillStage === "conversion"
      ? language === "bn"
        ? "ধাপ ২: ম্যাচ জিতুন"
        : "PHASE 2: FINISH & WIN"
      : currentNode?.phase === "start"
        ? language === "bn"
          ? "কীভাবে শুরু করবেন"
          : "HOW TO START"
        : currentNode?.phase === "setup"
          ? language === "bn"
            ? "সেটআপ তৈরি"
            : "BUILD SETUP"
          : currentNode?.phase === "sideline"
            ? language === "bn"
              ? "যদি অপোনেন্ট অন্য চাল দেয়"
              : "WHAT IF SIDELINE"
            : language === "bn"
              ? "মেইন ট্র্যাপ"
              : "MAIN TRAP";

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-3 py-4 sm:px-6 sm:py-8">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#9CA3AF]">
        <Link
          href="/practice"
          className="inline-flex items-center gap-1 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Drills
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {!hasFullAccess && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono-code text-xs font-bold ${
                trialExpired
                  ? "bg-[#7F1D1D]/40 text-[#FCA5A5]"
                  : "bg-[#F59E0B]/20 text-[#FBBF24]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {trialExpired ? "Trial Ended" : `Trial ${mins}:${secs}`}
            </span>
          )}

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
              voiceEnabled
                ? "border-[#22A84E]/40 bg-[#22A84E]/15 text-[#4ADE80]"
                : "border-[#32363F] bg-[#25282E] text-[#9CA3AF]"
            }`}
            title="Toggle Voice Coach"
          >
            {voiceEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            Voice
          </button>

          {voiceEnabled && (
            <select
              aria-label="Voice Model"
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="h-7 rounded-lg border border-[#32363F] bg-[#25282E] px-2 text-[11px] font-semibold text-white"
            >
              {COACH_VOICE_PRESETS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() =>
              setBoardOrientation((o) => (o === "white" ? "black" : "white"))
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#32363F] bg-[#25282E] px-2.5 py-1.5 text-white hover:bg-[#2F333C]"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#4ADE80]" />
            Flip Board
          </button>

          <button
            type="button"
            disabled={trialExpired}
            onClick={resetDrill}
            className="inline-flex items-center gap-1 rounded-lg border border-[#32363F] bg-[#25282E] px-3 py-1.5 text-white disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Board + Fixed-Height Step Banner (Zero vertical jump on mobile) */}
        <div className="min-w-0 space-y-3 lg:col-span-7">
          <div className="flex h-[124px] flex-col justify-center overflow-hidden rounded-xl border border-[#22A84E]/40 bg-[#25282E] p-3.5 sm:h-[116px] sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#22A84E]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#4ADE80]">
                  {phaseLabel}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9CA3AF]">
                  Move {moveCount}
                </span>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
                  playerSide === "black"
                    ? "border border-[#32363F] bg-[#111317] text-white"
                    : "bg-white text-[#0F172A]"
                }`}
              >
                <span>{playerSide === "black" ? "♚" : "♔"}</span>
                {language === "bn"
                  ? `আপনি খেলছেন: ${playerSide === "black" ? "কালো" : "সাদা"}`
                  : `You play: ${playerSide.toUpperCase()}`}
              </span>
            </div>

            <p className="mt-1.5 line-clamp-3 text-sm font-extrabold leading-snug text-white sm:text-base">
              {trialExpired
                ? language === "bn"
                  ? "২ মিনিটের ফ্রি ট্রায়াল শেষ! আনলিমিটেড প্র্যাকটিস করতে কিনুন।"
                  : "2-minute free trial ended! Unlock Premium to keep practicing."
                : isBotThinking
                  ? language === "bn"
                    ? "অপোনেন্ট চাল দিচ্ছে..."
                    : "Opponent is playing..."
                  : solved
                    ? language === "bn"
                      ? "দারুণ! শুরু থেকে শেষ পর্যন্ত ম্যাচ জিতেছেন।"
                      : "Victory! Gambit mastered from Move 1 to Finish!"
                    : drillStage === "conversion"
                      ? conversionAdvice?.prompt[language] ||
                        (language === "bn"
                          ? "এবার সুবিধা কাজে লাগিয়ে চেকমেট করুন!"
                          : "Convert your advantage and deliver checkmate!")
                      : currentNode?.prompt[language]}
            </p>
          </div>

          <div className="relative">
            <div
              className={
                trialExpired ? "pointer-events-none opacity-40 blur-[1px]" : ""
              }
            >
              <EditorialBoard
                id={`drill-${drill.slug}`}
                fen={fen}
                orientation={boardOrientation}
                lastMove={lastMove}
                arrows={activeArrows}
                interactive={!solved && !trialExpired && !isBotThinking}
                onMove={handleMove}
              />
            </div>

            {trialExpired && linkedPaidPdf && (
              <div className="absolute inset-0 flex items-center justify-center p-4">
                <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[#32363F] bg-[#25282E] p-5 text-center shadow-xl">
                  <LockOpen className="mx-auto h-7 w-7 text-[#4ADE80]" />
                  <h2 className="font-display text-lg font-extrabold text-white">
                    {language === "bn"
                      ? "ফ্রি ট্রায়াল সময় শেষ"
                      : "Free Trial Ended"}
                  </h2>
                  <p className="text-xs text-[#9CA3AF]">
                    {language === "bn"
                      ? `আনলিমিটেড ড্রিল ও PDF গাইড পেতে ₹${linkedPaidPdf.priceInr} দিয়ে আনলক করুন।`
                      : `Unlock ${linkedPaidPdf.title.en} + unlimited board drills for ₹${linkedPaidPdf.priceInr}.`}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      user ? setCheckoutOpen(true) : setAuthOpen(true)
                    }
                    className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold"
                  >
                    <span>Unlock ₹{linkedPaidPdf.priceInr}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Coach Panel, What-If Variations & Arrow Hint */}
        <div className="chess-panel space-y-4 rounded-xl p-5 lg:col-span-5">
          <div>
            <h1 className="font-display text-xl font-extrabold text-white">
              {drill.title[language]}
            </h1>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              {language === "bn"
                ? "ধাপ ১: শুরু থেকে গ্যাম্বিট সেটআপ · ধাপ ২: ম্যাচ কন্টিনিউ করে জয়"
                : "Step 1: Setup Gambit from Move 1 · Step 2: Continue & Win the Game"}
            </p>

            {/* 2-Phase Mastery Indicator */}
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-extrabold">
              <div
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                  drillStage === "gambit" && !solved
                    ? "border-[#22A84E]/60 bg-[#22A84E]/15 text-[#4ADE80]"
                    : "border-[#22A84E]/40 bg-[#1F2228] text-[#4ADE80]"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {language === "bn" ? "১. গ্যাম্বিট সেটআপ" : "1. Gambit Setup"}
                </span>
              </div>
              <div
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                  solved
                    ? "border-[#22A84E]/60 bg-[#22A84E]/15 text-[#4ADE80]"
                    : drillStage === "conversion"
                      ? "border-[#38BDF8]/60 bg-[#38BDF8]/15 text-[#38BDF8]"
                      : "border-[#32363F] bg-[#1F2228] text-[#9CA3AF]"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {language === "bn" ? "২. ম্যাচ ফিনিশ" : "2. Finish & Win"}
                </span>
              </div>
            </div>
          </div>

          {lastOpponentBranch && !solved && (
            <div className="flex items-center gap-2 rounded-xl border border-[#32363F] bg-[#1F2228] px-3 py-2 text-xs font-bold text-[#CBD5E1]">
              <GitBranch className="h-4 w-4 shrink-0 text-[#38BDF8]" />
              <span>{lastOpponentBranch.label[language]}</span>
            </div>
          )}

          {trialExpired && linkedPaidPdf ? (
            <button
              type="button"
              onClick={() => (user ? setCheckoutOpen(true) : setAuthOpen(true))}
              className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold"
            >
              <LockOpen className="h-4 w-4 text-[#FEF08A]" />
              <span>Unlock Full Access — ₹{linkedPaidPdf.priceInr}</span>
            </button>
          ) : solved ? (
            <div className="space-y-3 rounded-xl border border-[#22A84E]/40 bg-[#22A84E]/15 p-4">
              <p className="flex items-center gap-2 text-sm font-extrabold text-[#4ADE80]">
                <CheckCircle2 className="h-4 w-4" />
                {language === "bn"
                  ? "অসাধারণ! লাইন সম্পন্ন হয়েছে।"
                  : "Gambit Line Completed!"}
              </p>
              <button
                type="button"
                onClick={resetDrill}
                className="btn-chess-primary flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-extrabold"
              >
                <Shuffle className="h-4 w-4" />
                {language === "bn"
                  ? "আরেকটি ভ্যারিয়েশন প্র্যাকটিস করুন"
                  : "Play Another Variation"}
              </button>
              {!hasFullAccess && linkedPaidPdf && (
                <button
                  type="button"
                  onClick={() =>
                    user ? setCheckoutOpen(true) : setAuthOpen(true)
                  }
                  className="btn-chess-dark flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold text-[#4ADE80]"
                >
                  Unlock PDF + Unlimited — ₹{linkedPaidPdf.priceInr}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {drillStage === "conversion" ? (
                <div className="space-y-3 rounded-xl border border-[#38BDF8]/40 bg-[#1F2228] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase text-[#38BDF8]">
                      {language === "bn"
                        ? "ম্যাচ কন্টিনিউ গাইড"
                        : "Live Win Conversion Guide"}
                    </span>
                    {showHintArrow && conversionAdvice?.bestMove && (
                      <span className="rounded-md bg-[#111317] px-2 py-0.5 font-mono-code text-xs font-bold text-[#4ADE80]">
                        {conversionAdvice.bestMove.from} →{" "}
                        {conversionAdvice.bestMove.to} (
                        {conversionAdvice.bestMove.san})
                      </span>
                    )}
                  </div>

                  {lastBlunderWarning && (
                    <p className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-2.5 text-xs font-semibold text-[#FBBF24]">
                      {lastBlunderWarning}
                    </p>
                  )}

                  <p className="text-xs font-medium leading-relaxed text-[#CBD5E1]">
                    {conversionAdvice?.explanation[language] ||
                      (language === "bn"
                        ? "আপনার গ্যাম্বিট সেটআপ সম্পন্ন! এবার কোচের পরামর্শ মেনে প্রতিপক্ষের রাজাকে চেকমেট করুন।"
                        : "Your gambit setup is complete! Keep attacking and convert your advantage to checkmate.")}
                  </p>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={triggerHint}
                      className="btn-chess-dark inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-[#4ADE80]"
                    >
                      <Lightbulb className="h-4 w-4" />
                      {language === "bn" ? "সেরা চাল দেখুন" : "Show Winning Move"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        conversionAdvice &&
                        speakText(conversionAdvice.prompt[language])
                      }
                      className="btn-chess-dark inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-[#38BDF8]"
                    >
                      <Volume2 className="h-4 w-4" />
                      {language === "bn" ? "কোচের ভয়েস" : "Speak Advice"}
                    </button>
                  </div>

                  {fenHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={undoConversionMove}
                      disabled={isBotThinking}
                      className="btn-chess-dark flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-[#CBD5E1] disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {language === "bn" ? "আগের চালে ফিরে যান (Undo)" : "Undo Last Move"}
                    </button>
                  )}
                </div>
              ) : showHintArrow && currentNode ? (
                <div className="space-y-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#FBBF24]">
                      <Lightbulb className="h-4 w-4" />
                      {language === "bn" ? "সঠিক চাল ও কারণ" : "Arrow Hint & Why"}
                    </span>
                    <span className="rounded-md bg-[#111317] px-2 py-0.5 font-mono-code text-xs font-bold text-white">
                      {expectedMoveInfo
                        ? `${expectedMoveInfo.from} → ${expectedMoveInfo.to} (${expectedMoveInfo.san})`
                        : `${currentNode.playerFrom} → ${currentNode.playerTo}`}
                    </span>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-white">
                    {currentNode.explanation[language]}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        `${currentNode.playerFrom} to ${currentNode.playerTo}. ${currentNode.explanation[language] || ""}`
                      )
                    }
                    className="btn-chess-dark inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#FBBF24]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {language === "bn" ? "ভয়েসে শুনুন" : "Speak Explanation"}
                  </button>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-[#32363F] bg-[#1F2228] p-4">
                  {currentNode && (
                    <div className="rounded-lg border border-[#22A84E]/30 bg-[#22A84E]/10 p-3">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#4ADE80]">
                        {language === "bn" ? "কেন এই চাল?" : "Why This Setup Move?"}
                      </p>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-[#E2E8F0]">
                        {currentNode.explanation[language]}
                      </p>
                    </div>
                  )}
                  <p className="text-xs font-semibold text-[#CBD5E1]">
                    {wrongAttempts === 1
                      ? language === "bn"
                        ? "১টি ভুল চাল হয়েছে। আর ১ বার ভুল করলে অ্যারো দিয়ে দেখিয়ে দেওয়া হবে।"
                        : "1 wrong move. One more miss will reveal the exact arrow and explanation."
                      : language === "bn"
                        ? "বোর্ডে সঠিক ঘুঁটিটি ড্র্যাগ বা ট্যাপ করে চাল দিন অথবা হিন্ট দেখুন।"
                        : "Drag or tap the right piece on the board, or click below for an arrow hint."}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={triggerHint}
                      className="btn-chess-dark inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-[#4ADE80]"
                    >
                      <Lightbulb className="h-4 w-4" />
                      {language === "bn" ? "অ্যারো ও কারণ" : "Show Arrow & Why"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        currentNode && speakText(currentNode.prompt[language])
                      }
                      className="btn-chess-dark inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-[#38BDF8]"
                    >
                      <Volume2 className="h-4 w-4" />
                      {language === "bn" ? "কোচের ভয়েস" : "Speak Step"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {linkedPaidPdf && (
        <>
          <AuthGateModal
            open={authOpen}
            onClose={() => setAuthOpen(false)}
            onAuthenticated={() => setCheckoutOpen(true)}
          />
          <CheckoutModal
            open={checkoutOpen}
            onClose={() => setCheckoutOpen(false)}
            item={{
              id: linkedPaidPdf.id,
              type: "pdf",
              slug: linkedPaidPdf.slug,
              title: linkedPaidPdf.title[language],
              priceInr: linkedPaidPdf.priceInr,
            }}
          />
        </>
      )}
    </div>
  );
}
