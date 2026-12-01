"use client";

import React from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import { playChessSound } from "@/lib/sound-engine";
import { useAcademyStore } from "@/lib/store";

const BOARD_THEMES = [
  "metal",
  "walnut",
  "dark_wood",
  "burled_wood",
  "tournament",
  "green",
  "brown",
  "blue",
  "icy_sea",
  "stone",
];

const PIECE_SETS = [
  "neo_wood",
  "wood",
  "neo",
  "classic",
  "alpha",
  "club",
  "tournament",
  "modern",
  "vintage",
];

const SOUND_THEMES = ["beat", "nature", "newspaper", "space", "lolz", "silly"];

export function BoardSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { boardSettings, updateBoardSettings, language } = useAcademyStore();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E5E2DA] bg-[#FAF8F3] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E2DA] pb-3">
          <h2 className="font-display text-lg font-bold text-[#181715]">
            {language === "bn" ? "বোর্ড ও সাউন্ড সেটিংস" : "Board & Sound Settings"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#706B61] hover:bg-white hover:text-[#181715]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#706B61]">
              {language === "bn" ? "বোর্ড থিম" : "Board Theme"}
            </p>
            <div className="grid grid-cols-5 gap-2">
              {BOARD_THEMES.map((theme) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => updateBoardSettings({ boardTheme: theme })}
                  className={`overflow-hidden rounded-xl border-2 p-1 text-center transition-all ${
                    boardSettings.boardTheme === theme
                      ? "border-[#0F766E] bg-white"
                      : "border-transparent bg-white/70"
                  }`}
                >
                  <div
                    className="aspect-square w-full rounded-lg bg-cover bg-center"
                    style={{
                      backgroundImage: `url(/chess-assets/boards/${theme}.png)`,
                    }}
                  />
                  <span className="mt-1 block truncate text-[10px] font-semibold capitalize text-[#4A4741]">
                    {theme.replace("_", " ")}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#706B61]">
              {language === "bn" ? "গুটি সেট" : "Piece Set"}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {PIECE_SETS.map((set) => (
                <button
                  key={set}
                  type="button"
                  onClick={() => updateBoardSettings({ pieceSet: set })}
                  className={`flex flex-col items-center rounded-xl border-2 p-2 ${
                    boardSettings.pieceSet === set
                      ? "border-[#0F766E] bg-white"
                      : "border-transparent bg-white/70"
                  }`}
                >
                  <img
                    src={`/chess-assets/pieces/${set}/wn.png`}
                    alt={set}
                    className="h-8 w-8 object-contain"
                  />
                  <span className="mt-1 text-[10px] font-semibold capitalize text-[#4A4741]">
                    {set}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#706B61]">
              {language === "bn" ? "সাউন্ড প্যাক" : "Sound Pack"}
            </p>
            <div className="flex flex-wrap gap-2">
              {SOUND_THEMES.map((snd) => (
                <button
                  key={snd}
                  type="button"
                  onClick={() => {
                    updateBoardSettings({ soundTheme: snd, soundEnabled: true });
                    playChessSound("move", snd, true);
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold capitalize ${
                    boardSettings.soundTheme === snd
                      ? "border-[#0F766E] bg-[#0F766E] text-white"
                      : "border-[#E5E2DA] bg-white text-[#181715]"
                  }`}
                >
                  {snd}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#E5E2DA] bg-white px-4 py-3">
            <span className="flex items-center gap-2 text-xs font-bold text-[#181715]">
              {boardSettings.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#0F766E]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#706B61]" />
              )}
              {language === "bn" ? "মুভ সাউন্ড" : "Move Sounds"}
            </span>
            <button
              type="button"
              onClick={() =>
                updateBoardSettings({ soundEnabled: !boardSettings.soundEnabled })
              }
              className={`rounded-lg px-3 py-1 text-xs font-bold ${
                boardSettings.soundEnabled
                  ? "bg-[#0F766E] text-white"
                  : "bg-[#E5E2DA] text-[#4A4741]"
              }`}
            >
              {boardSettings.soundEnabled ? "ON" : "OFF"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
