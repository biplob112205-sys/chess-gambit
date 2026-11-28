import { buildLineFromMoves } from "@/lib/chess-helpers";
import type {
  PdfPlaybook,
  PracticeDrill,
  VisualCourse,
} from "@/types/academy";

const staffordTrapLine = buildLineFromMoves([
  "e4",
  "e5",
  "Nf3",
  "Nf6",
  "Nxe5",
  "Nc6",
  "Nxc6",
  "dxc6",
  "d3",
  "Bc5",
  "Bg5",
  "Nxe4",
  "Bxd8",
  "Bxf2+",
  "Ke2",
  "Bg4#",
]);

const englundTrapLine = buildLineFromMoves([
  "d4",
  "e5",
  "dxe5",
  "Nc6",
  "Nf3",
  "Qe7",
  "Bf4",
  "Qb4+",
  "Bd2",
  "Qxb2",
  "Bc3",
  "Bb4",
  "Qd2",
  "Bxc3",
  "Qxc3",
  "Qc1#",
]);

const laskerTrapLine = buildLineFromMoves([
  "d4",
  "d5",
  "c4",
  "e5",
  "dxe5",
  "d4",
  "e3",
  "Bb4+",
  "Bd2",
  "dxe3",
  "Bxb4",
  "exf2+",
  "Ke2",
  "fxg1=N+",
]);

const londonLine = buildLineFromMoves([
  "d4",
  "d5",
  "Bf4",
  "Nf6",
  "e3",
  "e6",
  "Nf3",
  "c5",
  "c3",
  "Nc6",
  "Nbd2",
  "Bd6",
  "Bg3",
]);

const friedLiverLine = buildLineFromMoves([
  "e4",
  "e5",
  "Nf3",
  "Nc6",
  "Bc4",
  "Nf6",
  "Ng5",
  "d5",
  "exd5",
  "Nxd5",
  "Nxf7",
  "Kxf7",
  "Qf3+",
]);

export const FREE_MINI_PDF: PdfPlaybook = {
  id: "free-mini-stafford-sheet",
  slug: "free-stafford-cheat-sheet",
  title: {
    en: "Stafford 8-Move Trap (Free Sample)",
    bn: "স্ট্যাফোর্ড ৮-চালের ট্র্যাপ (ফ্রি স্যাম্পল)",
  },
  tagline: {
    en: "Visual move-by-move cheat sheet with arrows & free board practice.",
    bn: "অ্যারো ডায়াগ্রামসহ ফ্রি স্টার্টার PDF ও বোর্ড প্র্যাকটিস।",
  },
  badge: "FREE",
  category: "Opening",
  difficulty: "Beginner",
  pageCount: 4,
  fileSizeLabel: "0.4 MB",
  priceInr: 0,
  originalPriceInr: 0,
  coverFen: staffordTrapLine.fens[11],
  coverOrientation: "black",
  coverArrows: [
    { from: "f6", to: "e4", intent: "best" },
    { from: "c5", to: "f2", intent: "threat" },
  ],
  whatsInside: [
    {
      en: "8-move Stafford trap diagram & explanation",
      bn: "৮-চালের স্ট্যাফোর্ড ট্র্যাপ ডায়াগ্রাম",
    },
    {
      en: "Mainline & opponent mistake refutations",
      bn: "প্রতিপক্ষের ভুল চালের শাস্তি",
    },
    {
      en: "Free interactive board practice included",
      bn: "ফ্রি ইন্টারঅ্যাক্টিভ বোর্ড প্র্যাকটিস",
    },
  ],
  pdfDownloadUrl: "/downloads/free-stafford-cheat-sheet.pdf",
  pgnDownloadUrl: "/downloads/free-stafford-cheat-sheet.pgn",
  isFreeDemo: true,
  linkedDrillSlug: "stafford-8-move-mate",
  keyLineMoves: [
    "e4",
    "e5",
    "Nf3",
    "Nf6",
    "Nxe5",
    "Nc6",
    "Nxc6",
    "dxc6",
    "d3",
    "Bc5",
    "Bg5",
    "Nxe4",
    "Bxd8",
    "Bxf2+",
    "Ke2",
    "Bg4#",
  ],
  keyLineNotes: {
    6: {
      en: "Play Nc6! Baiting White to trade Knights on c6.",
      bn: "Nc6! খেলে সাদাকে c6-এ নাইট বদল করতে প্রলুব্ধ করুন।",
    },
    8: {
      en: "Recapture with dxc6 to open both your Bishop and Queen.",
      bn: "dxc6 দিয়ে ক্যাপচার করে বিশপ ও কুইনের রাস্তা খুলুন।",
    },
    12: {
      en: "6...Nxe4! Leave your Queen hanging on d8 as bait.",
      bn: "6...Nxe4! কুইন ফ্রি রেখে মারাত্মক ফাঁদ পাতুন।",
    },
    14: {
      en: "7...Bxf2+! White took the Queen and now faces forced mate.",
      bn: "7...Bxf2+! সাদা কুইন নিলেই এবার বাধ্যতামূলক চেক।",
    },
    16: {
      en: "8...Bg4#! Clean checkmate in just 8 moves.",
      bn: "8...Bg4#! মাত্র ৮ চালে নিখুঁত চেকমেট।",
    },
  },
  samplePages: [
    {
      title: { en: "Cover: 6...Nxe4! Bait", bn: "কভার: 6...Nxe4! ফাঁদ" },
      fen: staffordTrapLine.fens[11],
      orientation: "black",
      arrows: [{ from: "f6", to: "e4", intent: "best" }],
      note: {
        en: "Leave the Queen hanging — if White captures, checkmate follows.",
        bn: "কুইন ফ্রি রেখে f2-তে আক্রমণ তৈরি করুন।",
      },
    },
    {
      title: { en: "Page 2: 7...Bxf2+", bn: "পাতা ২: 7...Bxf2+" },
      fen: staffordTrapLine.fens[13],
      orientation: "black",
      arrows: [{ from: "c5", to: "f2", intent: "best" }],
      note: {
        en: "Force the King onto e2 with check.",
        bn: "চেক দিয়ে রাজাকে e2-তে আনুন।",
      },
    },
  ],
};

export const PDF_PLAYBOOKS: PdfPlaybook[] = [
  {
    id: "pdf-lasker-albin",
    slug: "lasker-trap-guide",
    title: {
      en: "Albin Countergambit: Lasker Trap",
      bn: "অ্যালবিন কাউন্টারগ্যাম্বিট: ল্যাস্কার ট্র্যাপ",
    },
    tagline: {
      en: "Shock 1.d4 players with the famous Knight underpromotion.",
      bn: "1.d4 খেলোয়াড়দের অবাক করা নাইট আন্ডারপ্রমোশন ট্র্যাপ।",
    },
    badge: "Bestseller",
    category: "Opening",
    difficulty: "Beginner",
    pageCount: 14,
    fileSizeLabel: "1.2 MB",
    priceInr: 49,
    originalPriceInr: 199,
    coverFen: laskerTrapLine.fens[13],
    coverOrientation: "black",
    coverArrows: [
      { from: "f2", to: "g1", intent: "best" },
      { from: "b4", to: "e1", intent: "threat" },
    ],
    whatsInside: [
      {
        en: "Mainline Traps & 7...fxg1=N+! Underpromotion",
        bn: "মেইনলাইন ট্র্যাপ ও 7...fxg1=N+! আন্ডারপ্রমোশন",
      },
      {
        en: "Opponent Refutations if White declines",
        bn: "সাদা ট্র্যাপ এড়িয়ে গেলে কাউন্টার প্ল্যান",
      },
      {
        en: "Includes Interactive Board Practice + PGN",
        bn: "ওয়েবসাইটে ইন্টারঅ্যাক্টিভ বোর্ড প্র্যাকটিস ও PGN",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-lasker-albin&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-lasker-albin&type=pgn",
    linkedDrillSlug: "lasker-underpromotion-trap",
    keyLineMoves: [
      "d4",
      "d5",
      "c4",
      "e5",
      "dxe5",
      "d4",
      "e3",
      "Bb4+",
      "Bd2",
      "dxe3",
      "Bxb4",
      "exf2+",
      "Ke2",
      "fxg1=N+",
    ],
    keyLineNotes: {
      4: {
        en: "2...e5! Strike immediately in the center with the Albin Countergambit.",
        bn: "2...e5! অ্যালবিন কাউন্টারগ্যাম্বিট দিয়ে কেন্দ্রে পাল্টা আক্রমণ।",
      },
      6: {
        en: "3...d4! Cramp White's Queenside and block c3.",
        bn: "3...d4! সাদার কুইনসাইড জ্যাম করে দিন।",
      },
      10: {
        en: "5...dxe3! Ignore the Bishop on b4 — the e3 pawn is lethal.",
        bn: "5...dxe3! b4-এর বিশপ ভুলে e3-তে চাপ বাড়ান।",
      },
      12: {
        en: "6...exf2+! Force the King to e2.",
        bn: "6...exf2+! চেক দিয়ে রাজাকে e2-তে বাধ্য করুন।",
      },
      14: {
        en: "7...fxg1=N+! Promote to a Knight with check and win White's Queen!",
        bn: "7...fxg1=N+! নাইট প্রমোশন করে চেক ও সাদার কুইন জিতে নিন!",
      },
    },
    samplePages: [
      {
        title: {
          en: "Sample 1: 4...Bb4+ Pin",
          bn: "স্যাম্পল ১: 4...Bb4+ পিন",
        },
        fen: laskerTrapLine.fens[8],
        orientation: "black",
        arrows: [{ from: "b4", to: "e1", intent: "best" }],
        note: {
          en: "Pin the Bishop and set up the deadly e3 pawn push.",
          bn: "বিশপ পিন করে e3-তে চাপ তৈরি করুন।",
        },
      },
      {
        title: {
          en: "Sample 2: fxg1=N+! Fork",
          bn: "স্যাম্পল ২: fxg1=N+! ফর্ক",
        },
        fen: laskerTrapLine.fens[13],
        orientation: "black",
        arrows: [{ from: "f2", to: "g1", intent: "best" }],
        note: {
          en: "Promote to a Knight with check to win the White Queen or Rook.",
          bn: "নাইট বানিয়ে চেক দিয়ে বড় গুটি জিতুন।",
        },
      },
    ],
  },
  {
    id: "pdf-stafford-traps",
    slug: "stafford-gambit-traps",
    title: {
      en: "Stafford Gambit: 8-Move Traps",
      bn: "স্ট্যাফোর্ড গ্যাম্বিট: ৮-চালের ট্র্যাপ",
    },
    tagline: {
      en: "Every deadly trap after 1.e4 e5 2.Nf3 Nf6.",
      bn: "1.e4 e5 2.Nf3 Nf6-এর পর সব ভয়ঙ্কর ট্র্যাপ।",
    },
    badge: "Pro",
    category: "Opening",
    difficulty: "Beginner",
    pageCount: 12,
    fileSizeLabel: "1.4 MB",
    priceInr: 49,
    originalPriceInr: 199,
    coverFen: staffordTrapLine.fens[15],
    coverOrientation: "black",
    coverArrows: [
      { from: "c8", to: "g4", intent: "best" },
      { from: "c5", to: "f2", intent: "control" },
    ],
    whatsInside: [
      {
        en: "12 visual move-by-move arrow pages",
        bn: "১২ পাতার ভিজ্যুয়াল অ্যারো গাইড",
      },
      {
        en: "Punishing 5.Bg5, 5.Be2, and 5.h3 sidelines",
        bn: "5.Bg5, 5.Be2 ও 5.h3-এর কাউন্টার ট্র্যাপ",
      },
      {
        en: "Includes Interactive Board Practice + PGN",
        bn: "ওয়েবসাইটে ইন্টারঅ্যাক্টিভ বোর্ড প্র্যাকটিস ও PGN",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-stafford-traps&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-stafford-traps&type=pgn",
    linkedDrillSlug: "stafford-8-move-mate",
    keyLineMoves: FREE_MINI_PDF.keyLineMoves,
    keyLineNotes: FREE_MINI_PDF.keyLineNotes,
    samplePages: FREE_MINI_PDF.samplePages,
  },
  {
    id: "pdf-london-blueprint",
    slug: "london-system-blueprint",
    title: {
      en: "London System Blueprint",
      bn: "লন্ডন সিস্টেম ব্লুপ্রিন্ট",
    },
    tagline: {
      en: "Rock-solid White setup against anything Black plays.",
      bn: "সাদা গুটিতে যেকোনো ডিফেন্সের বিরুদ্ধে নিখুঁত সেটআপ।",
    },
    badge: "Popular",
    category: "Defense",
    difficulty: "Beginner",
    pageCount: 14,
    fileSizeLabel: "1.3 MB",
    priceInr: 49,
    originalPriceInr: 199,
    coverFen: londonLine.fens[12],
    coverOrientation: "white",
    coverArrows: [
      { from: "f3", to: "e5", intent: "best" },
      { from: "f1", to: "d3", intent: "control" },
    ],
    whatsInside: [
      {
        en: "Universal pyramid pawn structure",
        bn: "ইউনিভার্সাল পিরামিড পন স্ট্রাকচার",
      },
      {
        en: "Greek Gift sacrifice ideas on h7",
        bn: "h7-এ গ্রিক গিফট স্যাক্রিফাইস প্ল্যান",
      },
      {
        en: "Includes Interactive Board Practice + PGN",
        bn: "ওয়েবসাইটে ইন্টারঅ্যাক্টিভ বোর্ড প্র্যাকটিস ও PGN",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-london-blueprint&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-london-blueprint&type=pgn",
    linkedDrillSlug: "englund-queen-trap",
    keyLineMoves: [
      "d4",
      "d5",
      "Bf4",
      "Nf6",
      "e3",
      "e6",
      "Nf3",
      "c5",
      "c3",
      "Nc6",
      "Nbd2",
      "Bd6",
      "Bg3",
    ],
    keyLineNotes: {
      3: {
        en: "2.Bf4! Develop the dark-squared Bishop outside the pawn chain.",
        bn: "2.Bf4! পন চেইনের বাইরে বিশপ ডেভেলপ করুন।",
      },
      9: {
        en: "5.c3! Build the unbreakable London pyramid.",
        bn: "5.c3! শক্তিশালী লন্ডন পিরামিড তৈরি করুন।",
      },
      13: {
        en: "7.Bg3! If Black trades on g3, hxg3 opens the h-file for your Rook!",
        bn: "7.Bg3! কালো বিশপ বদল করলে h-ফাইল আপনার রুকের জন্য খুলে যাবে।",
      },
    },
  },
  {
    id: "pdf-endgame-rook",
    slug: "endgame-rook-mastery",
    title: {
      en: "Endgame Rook Mastery",
      bn: "এন্ডগেম রুক মাস্টারি",
    },
    tagline: {
      en: "Lucena, Philidor & winning Rook endgames easily.",
      bn: "লুসেনা, ফিলিডোর ও রুক এন্ডগেম জেতার সহজ সূত্র।",
    },
    badge: "Essential",
    category: "Endgame",
    difficulty: "Intermediate",
    pageCount: 16,
    fileSizeLabel: "1.5 MB",
    priceInr: 49,
    originalPriceInr: 199,
    coverFen: "4K3/4P1R1/8/8/8/8/4r3/5k2 w - - 0 1",
    coverOrientation: "white",
    coverArrows: [
      { from: "g7", to: "g4", intent: "best" },
      { from: "e8", to: "d8", intent: "control" },
    ],
    whatsInside: [
      {
        en: "Lucena Bridge technique step-by-step",
        bn: "লুসেনা ব্রিজ টেকনিক ধাপে ধাপে",
      },
      {
        en: "Philidor 3rd-rank defense to hold draws",
        bn: "ফিলিডোর ডিফেন্সে ড্র করার কৌশল",
      },
      {
        en: "Includes Interactive Board Practice + PGN",
        bn: "ওয়েবসাইটে ইন্টারঅ্যাক্টিভ বোর্ড প্র্যাকটিস ও PGN",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-endgame-rook&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-endgame-rook&type=pgn",
    linkedDrillSlug: "lucena-bridge-drill",
    keyLineStartFen: "4K3/4P1R1/8/8/8/8/4r3/5k2 w - - 0 1",
    keyLineMoves: ["Rg4", "Re1", "Kd7", "Rd1+", "Ke6", "Re1+", "Kd6", "Rd1+", "Rd4"],
    keyLineNotes: {
      1: {
        en: "1.Rg4! Build the Lucena Bridge on the 4th rank first!",
        bn: "1.Rg4! ৪র্থ সারিতে রুক রেখে ব্রিজ তৈরি করুন!",
      },
      9: {
        en: "5.Rd4! Block the Rook check and promote the e7 pawn cleanly.",
        bn: "5.Rd4! চেক আটকে দিয়ে e7 পনকে কুইন বানান।",
      },
    },
  },
  {
    id: "pdf-1200-blueprint",
    slug: "beginner-to-1200-blueprint",
    title: {
      en: "3-Step Thinking & Calculation",
      bn: "৩-ধাপের থিংকিং ও ক্যালকুলেশন",
    },
    tagline: {
      en: "Stop blundering and spot tactics in 5 seconds.",
      bn: "ব্লান্ডার বন্ধ করে ৫ সেকেন্ডে ট্যাকটিকস খুঁজে বের করুন।",
    },
    badge: "Bestseller",
    category: "How to Think",
    difficulty: "Beginner",
    pageCount: 16,
    fileSizeLabel: "1.6 MB",
    priceInr: 49,
    originalPriceInr: 199,
    coverFen: englundTrapLine.fens[15],
    coverOrientation: "black",
    coverArrows: [
      { from: "b2", to: "c1", intent: "best" },
      { from: "c1", to: "e1", intent: "threat" },
    ],
    whatsInside: [
      {
        en: "Checks, Captures, Threats checklist",
        bn: "চেক, ক্যাপচার ও থ্রেট চেকলিস্ট",
      },
      {
        en: "Middlegame piece improvement rules",
        bn: "মিডলগেমে গুটি উন্নত করার নিয়ম",
      },
      {
        en: "Includes Interactive Board Practice + PGN",
        bn: "ওয়েবসাইটে ইন্টারঅ্যাক্টিভ বোর্ড প্র্যাকটিস ও PGN",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-1200-blueprint&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-1200-blueprint&type=pgn",
    linkedDrillSlug: "englund-queen-trap",
    keyLineMoves: [
      "d4",
      "e5",
      "dxe5",
      "Nc6",
      "Nf3",
      "Qe7",
      "Bf4",
      "Qb4+",
      "Bd2",
      "Qxb2",
      "Bc3",
      "Bb4",
      "Qd2",
      "Bxc3",
      "Qxc3",
      "Qc1#",
    ],
    keyLineNotes: {
      8: {
        en: "4...Qb4+! Checks, Captures, Threats: double attack on King and b2!",
        bn: "4...Qb4+! চেক ও b2 পনে একসাথে আক্রমণ।",
      },
      12: {
        en: "6...Bb4! Pin the defending Bishop to the King.",
        bn: "6...Bb4! ডিফেন্ডিং বিশপকে রাজার সাথে পিন করুন।",
      },
      16: {
        en: "8...Qc1#! Back-rank checkmate.",
        bn: "8...Qc1#! ব্যাক-র‍্যাংক চেকমেট।",
      },
    },
  },
  {
    id: "pdf-middlegame-tactics",
    slug: "middlegame-attacking-patterns",
    title: {
      en: "Middlegame Attacking Patterns",
      bn: "মিডলগেম অ্যাটাকিং প্যাটার্ন",
    },
    tagline: {
      en: "Pins, forks, discovered attacks & kingside storms.",
      bn: "পিন, ফর্ক, ডিসকভার্ড অ্যাটাক ও কিংসাইড আক্রমণ।",
    },
    badge: "Pro",
    category: "Middlegame",
    difficulty: "Intermediate",
    pageCount: 14,
    fileSizeLabel: "1.4 MB",
    priceInr: 49,
    originalPriceInr: 199,
    coverFen: friedLiverLine.fens[12],
    coverOrientation: "white",
    coverArrows: [
      { from: "d1", to: "f3", intent: "best" },
      { from: "c4", to: "d5", intent: "threat" },
    ],
    whatsInside: [
      {
        en: "14 visual attacking pattern diagrams",
        bn: "১৪টি ভিজ্যুয়াল অ্যাটাকিং ডায়াগ্রাম",
      },
      {
        en: "Fried Liver & f7 sacrifice tactics",
        bn: "ফ্রাইড লিভার ও f7 স্যাক্রিফাইস ট্যাকটিকস",
      },
      {
        en: "Includes Interactive Board Practice + PGN",
        bn: "ওয়েবসাইটে ইন্টারঅ্যাক্টিভ বোর্ড প্র্যাকটিস ও PGN",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-middlegame-tactics&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-middlegame-tactics&type=pgn",
    linkedDrillSlug: "fried-liver-attack",
    keyLineMoves: [
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bc4",
      "Nf6",
      "Ng5",
      "d5",
      "exd5",
      "Nxd5",
      "Nxf7",
      "Kxf7",
      "Qf3+",
    ],
    keyLineNotes: {
      7: {
        en: "4.Ng5! Immediately attack the weak f7 square.",
        bn: "4.Ng5! দুর্বল f7 ঘরে সরাসরি আক্রমণ।",
      },
      11: {
        en: "6.Nxf7! Fried Liver Knight sacrifice exposing the Black King.",
        bn: "6.Nxf7! কালো রাজাকে বের করে আনতে নাইট স্যাক্রিফাইস।",
      },
      13: {
        en: "7.Qf3+! Double attack on King and pinned Knight on d5.",
        bn: "7.Qf3+! রাজা ও d5 নাইটে ডাবল অ্যাটাক।",
      },
    },
  },
];

export const VISUAL_COURSES: VisualCourse[] = [
  {
    id: "demo-stafford-thinking",
    slug: "stafford-gambit-thinking",
    title: {
      en: "Stafford Gambit & 3-Step Thinking",
      bn: "স্ট্যাফোর্ড গ্যাম্বিট ও ৩-ধাপের থিংকিং",
    },
    tagline: {
      en: "Free interactive lesson with arrow cues.",
      bn: "অ্যারো গাইডসহ ফ্রি ইন্টারঅ্যাক্টিভ লেসন।",
    },
    badge: "FREE DEMO",
    level: { en: "All Levels", bn: "সবার জন্য" },
    lessonCount: 4,
    drillCount: 2,
    priceInr: 0,
    originalPriceInr: 0,
    primaryLessonSlug: "stafford-gambit-thinking",
    isFreeDemo: true,
    steps: [
      {
        id: "st-1",
        title: {
          en: "Step 1: Offering the e5 Pawn",
          bn: "ধাপ ১: e5 পন ছেড়ে দিয়ে ফাঁদ শুরু",
        },
        fen: staffordTrapLine.fens[6],
        orientation: "black",
        arrows: [
          { from: "d7", to: "c6", intent: "best" },
          { from: "c8", to: "g4", intent: "control" },
        ],
        explanation: {
          en: "After 4.Nxc6, recapture with dxc6! This opens both your Bishop and Queen lines immediately.",
          bn: "4.Nxc6-এর পর dxc6 দিয়ে ক্যাপচার করুন! এতে আপনার বিশপ ও কুইন দুইয়েরই রাস্তা খুলে যায়।",
        },
      },
      {
        id: "st-2",
        title: {
          en: "Step 2: Aiming at f2",
          bn: "ধাপ ২: f2 স্কয়ারে টার্গেট",
        },
        fen: staffordTrapLine.fens[10],
        orientation: "black",
        arrows: [
          { from: "c5", to: "f2", intent: "threat" },
          { from: "f6", to: "e4", intent: "best" },
        ],
        explanation: {
          en: "White plays 6.Bg5 pinning your Knight. Now spring the trap by playing Nxe4!",
          bn: "সাদা 6.Bg5 খেলে পিন করলে এখনই আপনার ট্র্যাপ চাল Nxe4 খেলুন!",
        },
        interactivePrompt: {
          question: {
            en: "Your turn! Play the winning sacrifice Nxe4.",
            bn: "আপনার চাল! f6 থেকে e4-এ নাইট দিয়ে ক্যাপচার করুন।",
          },
          expectedFrom: "f6",
          expectedTo: "e4",
          hint: {
            en: "Move your Knight from f6 to e4.",
            bn: "f6-এর নাইটটি e4 স্কয়ারে নিন।",
          },
          successMessage: {
            en: "Brilliant! Checkmate follows in 2 moves!",
            bn: "দারুণ! মাত্র ২ চালে চেকমেট হবে!",
          },
        },
      },
      {
        id: "st-3",
        title: {
          en: "Step 3: The f2 Check",
          bn: "ধাপ ৩: f2-তে বিশপ চেক",
        },
        fen: staffordTrapLine.fens[13],
        orientation: "black",
        arrows: [{ from: "c5", to: "f2", intent: "best" }],
        explanation: {
          en: "White fell for 7.Bxd8?? Now play Bxf2+ forcing Ke2.",
          bn: "সাদা কুইন নিয়ে ফাঁদে পা দিয়েছে! এখন Bxf2+ চেক দিয়ে রাজাকে e2-তে আনুন।",
        },
      },
      {
        id: "st-4",
        title: {
          en: "Step 4: Deliver Checkmate!",
          bn: "ধাপ ৪: চেকমেট ফিনিশ!",
        },
        fen: staffordTrapLine.fens[15],
        orientation: "black",
        arrows: [{ from: "c8", to: "g4", intent: "best" }],
        explanation: {
          en: "8...Bg4# is checkmate!",
          bn: "8...Bg4# এবং খেলা শেষ!",
        },
      },
    ],
  },
];

export const PRACTICE_DRILLS: PracticeDrill[] = [
  {
    id: "drill-stafford-mate",
    slug: "stafford-8-move-mate",
    title: {
      en: "Stafford 8-Move Checkmate",
      bn: "স্ট্যাফোর্ড ৮-চালের চেকমেট",
    },
    category: "Stafford Gambit",
    difficulty: "Beginner",
    orientation: "black",
    startFen: staffordTrapLine.fens[11],
    moves: [
      {
        playerFrom: "f6",
        playerTo: "e4",
        opponentReplySan: "Bxd8",
        explanation: {
          en: "Play Nxe4 (f6 → e4), sacrificing the Queen on d8 to open the deadly f2 diagonal!",
          bn: "নাইট f6 → e4 (Nxe4) চালুন! d8-এ কুইন স্যাক্রিফাইস করে f2 ডায়াগোনাল খুলে দিন।",
        },
        arrows: [{ from: "f6", to: "e4", intent: "best" }],
      },
      {
        playerFrom: "c5",
        playerTo: "f2",
        opponentReplySan: "Ke2",
        explanation: {
          en: "Check on f2 forces the King to e2.",
          bn: "f2-তে চেক দিয়ে রাজাকে e2-তে বাধ্য করুন।",
        },
        arrows: [{ from: "c5", to: "f2", intent: "best" }],
      },
      {
        playerFrom: "c8",
        playerTo: "g4",
        explanation: {
          en: "Checkmate! Bg4# finishes the game.",
          bn: "চেকমেট! Bg4# দিয়ে খেলা শেষ।",
        },
        arrows: [{ from: "c8", to: "g4", intent: "best" }],
      },
    ],
  },
  {
    id: "drill-lasker-trap",
    slug: "lasker-underpromotion-trap",
    title: {
      en: "Lasker Trap Knight Underpromotion",
      bn: "ল্যাস্কার ট্র্যাপ নাইট আন্ডারপ্রমোশন",
    },
    category: "Albin Countergambit",
    difficulty: "Club",
    orientation: "black",
    startFen: laskerTrapLine.fens[9],
    moves: [
      {
        playerFrom: "e3",
        playerTo: "f2",
        opponentReplySan: "Ke2",
        explanation: {
          en: "Play exf2+ to drag the White King to e2!",
          bn: "exf2+ চেক দিয়ে সাদা রাজাকে e2-তে আনুন!",
        },
        arrows: [{ from: "e3", to: "f2", intent: "best" }],
      },
      {
        playerFrom: "f2",
        playerTo: "g1",
        explanation: {
          en: "fxg1=N+! Underpromote to a Knight and win!",
          bn: "fxg1=N+! নাইট প্রমোশন করে জিতে নিন!",
        },
        arrows: [{ from: "f2", to: "g1", intent: "best" }],
      },
    ],
  },
  {
    id: "drill-englund-mate",
    slug: "englund-queen-trap",
    title: {
      en: "Englund Gambit Queen Checkmate",
      bn: "ইংলান্ড গ্যাম্বিট কুইন চেকমেট",
    },
    category: "Englund Gambit",
    difficulty: "Club",
    orientation: "black",
    startFen: englundTrapLine.fens[11],
    moves: [
      {
        playerFrom: "f8",
        playerTo: "b4",
        opponentReplySan: "Qd2",
        explanation: {
          en: "Pin the Bishop to the White King with Bb4!",
          bn: "Bb4 খেলে বিশপটিকে রাজার সাথে পিন করুন!",
        },
        arrows: [{ from: "f8", to: "b4", intent: "best" }],
      },
      {
        playerFrom: "b4",
        playerTo: "c3",
        opponentReplySan: "Qxc3",
        explanation: {
          en: "Eliminate the defender on c3!",
          bn: "c3-এর ডিফেন্ডারকে সরিয়ে দিন!",
        },
        arrows: [{ from: "b4", to: "c3", intent: "best" }],
      },
      {
        playerFrom: "b2",
        playerTo: "c1",
        explanation: {
          en: "Qc1# Back-rank checkmate!",
          bn: "Qc1# ব্যাক-র‍্যাংক চেকমেট!",
        },
        arrows: [{ from: "b2", to: "c1", intent: "best" }],
      },
    ],
  },
  {
    id: "drill-lucena-bridge",
    slug: "lucena-bridge-drill",
    title: {
      en: "Lucena Bridge Rook Endgame",
      bn: "লুসেনা ব্রিজ রুক এন্ডগেম",
    },
    category: "Endgame",
    difficulty: "Club",
    orientation: "white",
    startFen: "4K3/4P1R1/8/8/8/8/4r3/5k2 w - - 0 1",
    moves: [
      {
        playerFrom: "g7",
        playerTo: "g4",
        opponentReplySan: "Re1",
        explanation: {
          en: "Place your Rook on the 4th rank (Rg4) to prepare the bridge!",
          bn: "৪র্থ সারিতে Rg4 খেলে ব্রিজ প্রস্তুত করুন!",
        },
        arrows: [{ from: "g7", to: "g4", intent: "best" }],
      },
      {
        playerFrom: "e8",
        playerTo: "d7",
        explanation: {
          en: "Step the King out so the e7 pawn can promote!",
          bn: "রাজার রাস্তা খুলে দিয়ে e7 পনকে প্রমোট করুন!",
        },
        arrows: [{ from: "e8", to: "d7", intent: "best" }],
      },
    ],
  },
  {
    id: "drill-fried-liver",
    slug: "fried-liver-attack",
    title: {
      en: "Fried Liver f7 Sacrifice",
      bn: "ফ্রাইড লিভার f7 স্যাক্রিফাইস",
    },
    category: "Middlegame",
    difficulty: "Trap Master",
    orientation: "white",
    startFen: friedLiverLine.fens[10],
    moves: [
      {
        playerFrom: "g5",
        playerTo: "f7",
        opponentReplySan: "Kxf7",
        explanation: {
          en: "Sacrifice the Knight on f7 (Nxf7) to expose the King!",
          bn: "f7-এ নাইট স্যাক্রিফাইস (Nxf7) করে রাজাকে বের করুন!",
        },
        arrows: [{ from: "g5", to: "f7", intent: "best" }],
      },
      {
        playerFrom: "d1",
        playerTo: "f3",
        explanation: {
          en: "Qf3+! Fork the King and the d5 Knight!",
          bn: "Qf3+! রাজা ও d5 নাইটে ডাবল অ্যাটাক!",
        },
        arrows: [{ from: "d1", to: "f3", intent: "best" }],
      },
    ],
  },
];

export function getPdfBySlug(slug: string): PdfPlaybook | undefined {
  if (slug === FREE_MINI_PDF.slug) return FREE_MINI_PDF;
  return PDF_PLAYBOOKS.find((p) => p.slug === slug);
}

export function getCourseBySlug(slug: string): VisualCourse | undefined {
  return VISUAL_COURSES.find((c) => c.slug === slug);
}

export function getDrillBySlug(slug: string): PracticeDrill | undefined {
  return PRACTICE_DRILLS.find((d) => d.slug === slug);
}
