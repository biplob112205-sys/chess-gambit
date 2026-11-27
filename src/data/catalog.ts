import { buildLineFromMoves } from "@/lib/chess-helpers";
import type {
  PdfPlaybook,
  PracticeDrill,
  VisualCourse,
} from "@/types/academy";

const staffordLine = buildLineFromMoves([
  "e4",
  "e5",
  "Nf3",
  "Nc6",
  "Bc4",
  "Nf6",
  "Ng5",
  "Nxe4",
]);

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

export const FREE_MINI_PDF: PdfPlaybook = {
  id: "free-mini-stafford-sheet",
  slug: "free-stafford-cheat-sheet",
  title: {
    en: "Free 4-Page Stafford Trap Cheat Sheet",
    bn: "ফ্রি ৪-পাতার স্ট্যাফোর্ড ট্র্যাপ শিট",
  },
  tagline: {
    en: "Quick visual PDF with key arrows & PGN.",
    bn: "মূল অ্যারো ডায়াগ্রামসহ ফ্রি স্টার্টার PDF।",
  },
  badge: "FREE",
  pageCount: 4,
  fileSizeLabel: "0.4 MB",
  priceInr: 0,
  originalPriceInr: 0,
  coverFen: staffordTrapLine.fens[11] || staffordLine.fens[0],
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
      en: "Ready-to-import PGN file",
      bn: "সহজে ইমপোর্টযোগ্য PGN ফাইল",
    },
  ],
  pdfDownloadUrl: "/downloads/free-stafford-cheat-sheet.pdf",
  pgnDownloadUrl: "/downloads/free-stafford-cheat-sheet.pgn",
  isFreeDemo: true,
};

export const PDF_PLAYBOOKS: PdfPlaybook[] = [
  {
    id: "pdf-stafford-traps",
    slug: "stafford-gambit-traps",
    title: {
      en: "Stafford Gambit 8-Move Playbook",
      bn: "স্ট্যাফোর্ড গ্যাম্বিট ৮-চালের প্লেবুক",
    },
    tagline: {
      en: "Every deadly trap after 1.e4 e5 2.Nf3 Nf6.",
      bn: "1.e4 e5 2.Nf3 Nf6-এর পর সব ভয়ঙ্কর ট্র্যাপ।",
    },
    badge: "BESTSELLER",
    pageCount: 12,
    fileSizeLabel: "1.4 MB",
    priceInr: 99,
    originalPriceInr: 299,
    coverFen: staffordTrapLine.fens[15],
    coverOrientation: "black",
    coverArrows: [
      { from: "c8", to: "g4", intent: "best" },
      { from: "c5", to: "f2", intent: "control" },
    ],
    whatsInside: [
      {
        en: "12 illustrated pages with Red/Green arrow maps",
        bn: "১২ পাতার লাল-সবুজ অ্যারো ম্যাপ গাইড",
      },
      {
        en: "Punishing 5.Bg5, 5.Be2, and 5.h3 sidelines",
        bn: "5.Bg5, 5.Be2 ও 5.h3-এর কাউন্টার ট্র্যাপ",
      },
      {
        en: "Full annotated PGN for Lichess & Chess.com",
        bn: "Lichess ও Chess.com-এর জন্য সম্পূর্ণ PGN",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-stafford-traps&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-stafford-traps&type=pgn",
    samplePages: [
      {
        title: {
          en: "Page 1: The Queen Sacrifice Bait",
          bn: "পাতা ১: কুইন স্যাক্রিফাইস ফাঁদ",
        },
        fen: staffordTrapLine.fens[12],
        orientation: "black",
        arrows: [
          { from: "g5", to: "d8", intent: "threat" },
          { from: "c5", to: "f2", intent: "best" },
        ],
        note: {
          en: "White thinks the Queen is free, walking into Bxf2+ and Bg4#.",
          bn: "সাদা কুইন ফ্রি ভেবে নিলেই Bxf2+ ও Bg4#-এ চেকমেট!",
        },
      },
    ],
  },
  {
    id: "pdf-lasker-albin",
    slug: "lasker-trap-guide",
    title: {
      en: "Albin & Lasker Trap Guide",
      bn: "অ্যালবিন ও ল্যাস্কার ট্র্যাপ গাইড",
    },
    tagline: {
      en: "Shock 1.d4 players with underpromotion checkmates.",
      bn: "1.d4 খেলোয়াড়দের অবাক করা নাইট আন্ডারপ্রমোশন ট্র্যাপ।",
    },
    badge: "POPULAR",
    pageCount: 10,
    fileSizeLabel: "1.2 MB",
    priceInr: 99,
    originalPriceInr: 249,
    coverFen: laskerTrapLine.fens[13],
    coverOrientation: "black",
    coverArrows: [
      { from: "f2", to: "g1", intent: "best" },
      { from: "b4", to: "e1", intent: "control" },
    ],
    whatsInside: [
      {
        en: "10 pages covering the Lasker Knight underpromotion",
        bn: "১০ পাতায় ল্যাস্কার নাইট আন্ডারপ্রমোশন কৌশল",
      },
      {
        en: "Englund Gambit 8...Qc1# bonus chapter",
        bn: "বোনাস: ইংলান্ড গ্যাম্বিট 8...Qc1# চ্যাপ্টার",
      },
      {
        en: "Complete PGN study pack included",
        bn: "সম্পূর্ণ PGN স্টাডি ফাইল অন্তর্ভুক্ত",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-lasker-albin&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-lasker-albin&type=pgn",
    samplePages: [
      {
        title: {
          en: "Page 1: The Knight Underpromotion",
          bn: "পাতা ১: নাইট আন্ডারপ্রমোশন চাল",
        },
        fen: laskerTrapLine.fens[12],
        orientation: "black",
        arrows: [{ from: "f2", to: "g1", intent: "best" }],
        note: {
          en: "Promoting to a Knight (fxg1=N+!) forks the King and wins the Rook.",
          bn: "কুইনের বদলে নাইট বানিয়ে (fxg1=N+!) রাজাকে চেক ও রুক জিতুন।",
        },
      },
    ],
  },
  {
    id: "pdf-1200-blueprint",
    slug: "beginner-to-1200-blueprint",
    title: {
      en: "Beginner to 1200 Opening Blueprint",
      bn: "বিগিনার থেকে ১২০০ রেটিং ব্লুপ্রিন্ট",
    },
    tagline: {
      en: "Simple opening systems & tactical patterns for rapid rating jumps.",
      bn: "দ্রুত রেটিং বাড়ানোর জন্য সহজ ওপেনিং ও ট্যাকটিকস গাইড।",
    },
    badge: "COMPLETE",
    pageCount: 16,
    fileSizeLabel: "1.8 MB",
    priceInr: 149,
    originalPriceInr: 399,
    coverFen: englundTrapLine.fens[15],
    coverOrientation: "black",
    coverArrows: [
      { from: "b2", to: "c1", intent: "best" },
      { from: "c1", to: "e1", intent: "threat" },
    ],
    whatsInside: [
      {
        en: "16 pages of opening rules & blunder checks",
        bn: "১৬ পাতায় ওপেনিং নিয়ম ও ব্লান্ডার চেক",
      },
      {
        en: "3-Step Thinking System before every move",
        bn: "প্রতি চালের আগে ৩-ধাপের থিংকিং সিস্টেম",
      },
      {
        en: "Master PGN repertoire for White & Black",
        bn: "সাদা ও কালো উভয়ের জন্য PGN ফাইল",
      },
    ],
    pdfDownloadUrl: "/api/download?item=pdf-1200-blueprint&type=pdf",
    pgnDownloadUrl: "/api/download?item=pdf-1200-blueprint&type=pgn",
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
          en: "After 1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6, recapture with dxc6! This opens both your Bishop and Queen lines immediately.",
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
            en: "Brilliant! If White takes your Queen (Bxd8), checkmate follows in 2 moves!",
            bn: "দারুণ! সাদা কুইন নিলে মাত্র ২ চালে চেকমেট হবে!",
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
        arrows: [
          { from: "c5", to: "f2", intent: "best" },
          { from: "c8", to: "g4", intent: "threat" },
        ],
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
          en: "8...Bg4# is checkmate! The King has zero escape squares.",
          bn: "8...Bg4# এবং খেলা শেষ — সাদা রাজার যাওয়ার কোনো ঘর নেই!",
        },
      },
    ],
  },
  {
    id: "course-lasker-albin",
    slug: "lasker-countergambit-mastery",
    title: {
      en: "Albin Countergambit & Lasker Trap",
      bn: "অ্যালবিন কাউন্টারগ্যাম্বিট ও ল্যাস্কার ট্র্যাপ",
    },
    tagline: {
      en: "Punish 1.d4 c4 with sharp tactical traps.",
      bn: "1.d4 c4-এর বিরুদ্ধে ধারালো ট্যাকটিকাল ট্র্যাপ।",
    },
    badge: "PRO COURSE",
    level: { en: "800 – 1400", bn: "৮০০ – ১৪০০" },
    lessonCount: 4,
    drillCount: 1,
    priceInr: 199,
    originalPriceInr: 499,
    primaryLessonSlug: "lasker-countergambit-mastery",
    steps: [
      {
        id: "lk-1",
        title: {
          en: "Counter-Attacking d4",
          bn: "d4-এর বিরুদ্ধে কাউন্টার অ্যাটাক",
        },
        fen: laskerTrapLine.fens[5],
        orientation: "black",
        arrows: [{ from: "d5", to: "d4", intent: "best" }],
        explanation: {
          en: "Push d4 to cramp White's Queenside and set up tactical pins.",
          bn: "d4 এগিয়ে দিয়ে সাদার কুইনসাইড জ্যাম করে দিন।",
        },
      },
      {
        id: "lk-2",
        title: {
          en: "The Pin on e3",
          bn: "e3 ও বিশপ পিন",
        },
        fen: laskerTrapLine.fens[9],
        orientation: "black",
        arrows: [{ from: "b4", to: "e1", intent: "threat" }],
        explanation: {
          en: "After Bb4+ Bd2 dxe3!, White cannot safely capture your Bishop.",
          bn: "Bb4+ Bd2 dxe3!-এর পর সাদা আপনার বিশপ নিলে বিপদে পড়বে।",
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
    startFen: staffordTrapLine.fens[10],
    moves: [
      {
        playerFrom: "f6",
        playerTo: "e4",
        opponentReplySan: "Bxd8",
        explanation: {
          en: "Sacrifice the Queen to open the f2 diagonal!",
          bn: "f2 ডায়াগোনাল খুলতে কুইন স্যাক্রিফাইস করুন!",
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
