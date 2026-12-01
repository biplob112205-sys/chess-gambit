import type { BilingualText } from "@/types/academy";

export interface GambitBranchOption {
  opponentSan: string;
  label: BilingualText;
  nextNodeId: string;
}

export interface GambitNode {
  id: string;
  phase: "start" | "setup" | "trap" | "sideline";
  prompt: BilingualText;
  playerFrom: string;
  playerTo: string;
  promotion?: "q" | "n";
  explanation: BilingualText;
  opponentBranches?: GambitBranchOption[];
}

export interface GambitTreeDrill {
  slug: string;
  orientation: "white" | "black";
  startFen: string;
  openingOpponentSan?: string;
  openingSpeech?: BilingualText;
  initialNodeId: string;
  nodes: Record<string, GambitNode>;
}

const INITIAL_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const GAMBIT_TREES: Record<string, GambitTreeDrill> = {
  "stafford-8-move-mate": {
    slug: "stafford-8-move-mate",
    orientation: "black",
    startFen: INITIAL_FEN,
    openingOpponentSan: "e4",
    openingSpeech: {
      en: "How to start: White opens with e4. Answer with e5 to set up the Stafford Gambit!",
      bn: "কীভাবে শুরু করবেন: সাদা e4 খেলেছে। স্ট্যাফোর্ড গ্যাম্বিট শুরু করতে e5 চালুন!",
    },
    initialNodeId: "s1",
    nodes: {
      s1: {
        id: "s1",
        phase: "start",
        prompt: {
          en: "How to start: White played 1. e4. Play 1... e5 to fight for the center!",
          bn: "শুরু করুন: সাদা 1. e4 খেলেছে। জবাবে 1... e5 চালুন!",
        },
        playerFrom: "e7",
        playerTo: "e5",
        explanation: {
          en: "1... e5 mirrors White and prepares Nf6 on the next move.",
          bn: "1... e5 দিয়ে কেন্দ্র দখল করুন, পরের চালে Nf6 আসছে।",
        },
        opponentBranches: [
          {
            opponentSan: "Nf3",
            label: { en: "White plays 2. Nf3", bn: "সাদা 2. Nf3 খেললে" },
            nextNodeId: "s2",
          },
        ],
      },
      s2: {
        id: "s2",
        phase: "start",
        prompt: {
          en: "White played 2. Nf3. Attack the e4 pawn with 2... Nf6!",
          bn: "সাদা 2. Nf3 খেলেছে। এখন 2... Nf6 দিয়ে e4 পনে আক্রমণ করুন!",
        },
        playerFrom: "g8",
        playerTo: "f6",
        explanation: {
          en: "2... Nf6 invites White into the Petrov / Stafford Gambit.",
          bn: "2... Nf6 খেলে সাদাকে স্ট্যাফোর্ড গ্যাম্বিটের ফাঁদে ডাকুন।",
        },
        opponentBranches: [
          {
            opponentSan: "Nxe5",
            label: { en: "White takes 3. Nxe5", bn: "সাদা 3. Nxe5 খেলে" },
            nextNodeId: "s3",
          },
        ],
      },
      s3: {
        id: "s3",
        phase: "setup",
        prompt: {
          en: "Play the Stafford Gambit! 3... Nc6 offers a free pawn for rapid development.",
          bn: "স্ট্যাফোর্ড গ্যাম্বিট! দ্রুত ডেভেলপমেন্টের জন্য 3... Nc6 চালুন।",
        },
        playerFrom: "b8",
        playerTo: "c6",
        explanation: {
          en: "3... Nc6 is the signature Stafford move — never take back on e4 immediately!",
          bn: "3... Nc6 হলো স্ট্যাফোর্ডের মূল চাল — আগে e4 পন নেবেন না!",
        },
        opponentBranches: [
          {
            opponentSan: "Nxc6",
            label: { en: "White trades 4. Nxc6", bn: "সাদা 4. Nxc6 খেললে" },
            nextNodeId: "s4",
          },
        ],
      },
      s4: {
        id: "s4",
        phase: "setup",
        prompt: {
          en: "Recapture with the d-pawn (4... dxc6) to open the Bishop and Queen lines!",
          bn: "d-পন দিয়ে 4... dxc6 কাটুন, যাতে বিশপ ও কুইনের রাস্তা খুলে যায়!",
        },
        playerFrom: "d7",
        playerTo: "c6",
        explanation: {
          en: "dxc6 opens both your light-squared Bishop and Queen immediately.",
          bn: "dxc6 আপনার বিশপ ও কুইনের ডায়াগোনাল একসাথে খুলে দেয়।",
        },
        opponentBranches: [
          {
            opponentSan: "d3",
            label: { en: "Main Trap: 5. d3", bn: "মেইন ট্র্যাপ: 5. d3" },
            nextNodeId: "s5_d3",
          },
          {
            opponentSan: "Nc3",
            label: { en: "What if 5. Nc3?", bn: "যদি 5. Nc3 খেলে?" },
            nextNodeId: "s5_nc3",
          },
        ],
      },
      s5_d3: {
        id: "s5_d3",
        phase: "setup",
        prompt: {
          en: "Target f2! Develop your Bishop to c5 (5... Bc5).",
          bn: "f2-কে টার্গেট করুন! বিশপকে c5-এ (5... Bc5) আনুন।",
        },
        playerFrom: "f8",
        playerTo: "c5",
        explanation: {
          en: "Bc5 aims directly at White's weakest square: f2.",
          bn: "Bc5 সরাসরি সাদার সবচেয়ে দুর্বল ঘর f2-তে চোখ রাখে।",
        },
        opponentBranches: [
          {
            opponentSan: "Bg5",
            label: { en: "Main Trap: 6. Bg5 (Pin!)", bn: "মেইন ট্র্যাপ: 6. Bg5" },
            nextNodeId: "s6_trap",
          },
          {
            opponentSan: "Be2",
            label: { en: "What if 6. Be2?", bn: "যদি 6. Be2 খেলে?" },
            nextNodeId: "s6_be2",
          },
        ],
      },
      s5_nc3: {
        id: "s5_nc3",
        phase: "sideline",
        prompt: {
          en: "What if White plays 5. Nc3? Still play 5... Bc5 targeting f2!",
          bn: "যদি সাদা 5. Nc3 খেলে? তবুও f2 টার্গেট করে 5... Bc5 চালুন!",
        },
        playerFrom: "f8",
        playerTo: "c5",
        explanation: {
          en: "Against Nc3, Bc5 keeps maximum pressure on f2 and prepares Ng4.",
          bn: "Nc3-এর বিপক্ষেও Bc5 খেলে f2-তে চাপ বজায় রাখুন।",
        },
        opponentBranches: [
          {
            opponentSan: "Bc4",
            label: { en: "White plays 6. Bc4", bn: "সাদা 6. Bc4 খেললে" },
            nextNodeId: "s6_ng4",
          },
        ],
      },
      s6_ng4: {
        id: "s6_ng4",
        phase: "sideline",
        prompt: {
          en: "White played 6. Bc4. Jump in with 6... Ng4 attacking f2!",
          bn: "সাদা 6. Bc4 খেলেছে। 6... Ng4 দিয়ে f2-তে ডাবল অ্যাটাক করুন!",
        },
        playerFrom: "f6",
        playerTo: "g4",
        explanation: {
          en: "Ng4 + Bc5 threatens Nxf2 and Qh4, putting massive pressure on f2!",
          bn: "Ng4 ও Bc5 মিলে f2-তে ভয়ঙ্কর চাপ তৈরি করে!",
        },
        opponentBranches: [
          {
            opponentSan: "O-O",
            label: { en: "White castles 7. O-O", bn: "সাদা ক্যাসল 7. O-O করলে" },
            nextNodeId: "s7_qh4",
          },
        ],
      },
      s7_qh4: {
        id: "s7_qh4",
        phase: "sideline",
        prompt: {
          en: "Bring the Queen into the attack! Play 7... Qh4 threatening Qxh2#!",
          bn: "কুইনকে আক্রমণে আনুন! 7... Qh4 খেলে Qxh2# চেকমেটের হুমকি দিন!",
        },
        playerFrom: "d8",
        playerTo: "h4",
        explanation: {
          en: "Qh4 threatens Qxh2# and Qxf2+ at the same time — White is in huge trouble!",
          bn: "Qh4 একসাথে Qxh2# এবং Qxf2+ হুমকি দেয়!",
        },
        opponentBranches: [
          {
            opponentSan: "h3",
            label: { en: "White defends 8. h3", bn: "সাদা 8. h3 খেললে" },
            nextNodeId: "s8_qg3",
          },
        ],
      },
      s8_qg3: {
        id: "s8_qg3",
        phase: "trap",
        prompt: {
          en: "Deliver the killer blow: 8... Qg3! Threatening Qh2# and Nxf2!",
          bn: "ফিনিশিং চাল: 8... Qg3! এখন Qh2# ও Nxf2 থামানো অসম্ভব!",
        },
        playerFrom: "h4",
        playerTo: "g3",
        explanation: {
          en: "8... Qg3! Because the f2 pawn is pinned by Bc5, White cannot take the Queen and loses!",
          bn: "8... Qg3! f2 পন Bc5 দ্বারা পিন করা থাকায় সাদা কুইন কাটতে পারে না এবং হেরে যায়!",
        },
      },
      s6_be2: {
        id: "s6_be2",
        phase: "sideline",
        prompt: {
          en: "What if White plays 6. Be2? Launch 6... h5 to stop Bg4 trades!",
          bn: "যদি সাদা 6. Be2 খেলে? 6... h5 খেলে আক্রমণের প্রস্তুতি নিন!",
        },
        playerFrom: "h7",
        playerTo: "h5",
        explanation: {
          en: "6... h5 prepares Ng4 and keeps your attack alive on the kingside.",
          bn: "6... h5 আপনার কিংসাইড আক্রমণকে সচল রাখে।",
        },
        opponentBranches: [
          {
            opponentSan: "O-O",
            label: { en: "White castles 7. O-O", bn: "সাদা 7. O-O করলে" },
            nextNodeId: "s7_be2_ng4",
          },
        ],
      },
      s7_be2_ng4: {
        id: "s7_be2_ng4",
        phase: "sideline",
        prompt: {
          en: "Jump in with 7... Ng4, attacking f2 and eyeing Qh4!",
          bn: "7... Ng4 খেলে f2-তে চাপ দিন!",
        },
        playerFrom: "f6",
        playerTo: "g4",
        explanation: {
          en: "If White takes Bxg4, hxg4 opens the h-file straight toward White's King!",
          bn: "সাদা Bxg4 খেললে hxg4 দিয়ে h-ফাইল খুলে চেকমেটের রাস্তা তৈরি হয়!",
        },
        opponentBranches: [
          {
            opponentSan: "Bxg4",
            label: { en: "White takes 8. Bxg4", bn: "সাদা 8. Bxg4 নিলে" },
            nextNodeId: "s8_be2_hxg4",
          },
        ],
      },
      s8_be2_hxg4: {
        id: "s8_be2_hxg4",
        phase: "trap",
        prompt: {
          en: "Recapture 8... hxg4! The h-file is wide open for your Queen & Rook!",
          bn: "8... hxg4 কাটুন! কুইন ও রুকের জন্য h-ফাইল পুরো খুলে গেছে!",
        },
        playerFrom: "h5",
        playerTo: "g4",
        explanation: {
          en: "Black's Queen comes to h4/h2 with an unstoppable checkmate attack on the open h-file!",
          bn: "খোলা h-ফাইলে Qh4 ও Rook-এর আক্রমণে সাদার রাজা আর বাঁচবে না!",
        },
      },
      s6_trap: {
        id: "s6_trap",
        phase: "trap",
        prompt: {
          en: "White fell for it with 6. Bg5! Play 6... Nxe4 — sacrifice the Queen!",
          bn: "সাদা 6. Bg5 খেলে ফাঁদে পড়েছে! 6... Nxe4 চালুন — কুইন স্যাক্রিফাইস!",
        },
        playerFrom: "f6",
        playerTo: "e4",
        explanation: {
          en: "Play Nxe4 (f6 → e4), sacrificing the Queen on d8 to open the f2 diagonal!",
          bn: "নাইট f6 → e4 (Nxe4) চালুন! d8-এ কুইন স্যাক্রিফাইস করে f2 ডায়াগোনাল খুলে দিন।",
        },
        opponentBranches: [
          {
            opponentSan: "Bxd8",
            label: { en: "White takes Queen 7. Bxd8", bn: "সাদা কুইন নিলে 7. Bxd8" },
            nextNodeId: "s7_trap",
          },
        ],
      },
      s7_trap: {
        id: "s7_trap",
        phase: "trap",
        prompt: {
          en: "Check on f2 (7... Bxf2+) to drag the White King to e2!",
          bn: "f2-তে চেক দিন (7... Bxf2+) যাতে সাদা রাজা e2-তে আসতে বাধ্য হয়!",
        },
        playerFrom: "c5",
        playerTo: "f2",
        explanation: {
          en: "Bxf2+ forces Ke2 — the only legal move!",
          bn: "Bxf2+ দিলে সাদা রাজাকে বাধ্য হয়ে e2-তে যেতে হবে!",
        },
        opponentBranches: [
          {
            opponentSan: "Ke2",
            label: { en: "White is forced 8. Ke2", bn: "বাধ্যতামূলক চাল 8. Ke2" },
            nextNodeId: "s8_mate",
          },
        ],
      },
      s8_mate: {
        id: "s8_mate",
        phase: "trap",
        prompt: {
          en: "Deliver Checkmate! Play 8... Bg4#!",
          bn: "চেকমেট করুন! 8... Bg4# চালুন!",
        },
        playerFrom: "c8",
        playerTo: "g4",
        explanation: {
          en: "Bg4# is a famous 8-move checkmate in the Stafford Gambit!",
          bn: "Bg4# হলো স্ট্যাফোর্ড গ্যাম্বিটের বিখ্যাত ৮-চালের চেকমেট!",
        },
      },
    },
  },

  "lasker-underpromotion-trap": {
    slug: "lasker-underpromotion-trap",
    orientation: "black",
    startFen: INITIAL_FEN,
    openingOpponentSan: "d4",
    openingSpeech: {
      en: "How to start: White opens with d4. Play d5 to build the Albin Countergambit!",
      bn: "কীভাবে শুরু করবেন: সাদা d4 খেলেছে। ল্যাস্কার ট্র্যাপের জন্য d5 চালুন!",
    },
    initialNodeId: "l1",
    nodes: {
      l1: {
        id: "l1",
        phase: "start",
        prompt: {
          en: "How to start: Answer 1. d4 with 1... d5!",
          bn: "শুরু করুন: 1. d4-এর জবাবে 1... d5 চালুন!",
        },
        playerFrom: "d7",
        playerTo: "d5",
        explanation: {
          en: "1... d5 claims the center and sets up the Albin Countergambit.",
          bn: "1... d5 কেন্দ্র দখল করে আলবিন কাউন্টারগ্যাম্বিট তৈরি করে।",
        },
        opponentBranches: [
          {
            opponentSan: "c4",
            label: { en: "White plays 2. c4", bn: "সাদা 2. c4 খেললে" },
            nextNodeId: "l2",
          },
        ],
      },
      l2: {
        id: "l2",
        phase: "start",
        prompt: {
          en: "Strike back immediately! Play 2... e5 (Albin Countergambit)!",
          bn: "সরাসরি পাল্টা আঘাত! 2... e5 (আলবিন কাউন্টারগ্যাম্বিট) চালুন!",
        },
        playerFrom: "e7",
        playerTo: "e5",
        explanation: {
          en: "2... e5 sacrifices a pawn to seize space and set the Lasker Trap.",
          bn: "2... e5 পন স্যাক্রিফাইস করে জায়গা নেয় ও ল্যাস্কার ট্র্যাপ শুরু করে।",
        },
        opponentBranches: [
          {
            opponentSan: "dxe5",
            label: { en: "White takes 3. dxe5", bn: "সাদা 3. dxe5 খেলে" },
            nextNodeId: "l3",
          },
        ],
      },
      l3: {
        id: "l3",
        phase: "setup",
        prompt: {
          en: "Push 3... d4 to cramp White's queenside and lock in the wedge!",
          bn: "3... d4 পুশ করে সাদার জায়গা আটকে দিন!",
        },
        playerFrom: "d5",
        playerTo: "d4",
        explanation: {
          en: "The d4 pawn cramps White's Knight and prepares the e3 trap.",
          bn: "d4 পন সাদার নাইটকে আটকে দেয় এবং e3 ট্র্যাপের পথ খুলে দেয়।",
        },
        opponentBranches: [
          {
            opponentSan: "e3",
            label: { en: "Main Trap: 4. e3", bn: "মেইন ট্র্যাপ: 4. e3" },
            nextNodeId: "l4_e3",
          },
          {
            opponentSan: "Nf3",
            label: { en: "What if 4. Nf3?", bn: "যদি 4. Nf3 খেলে?" },
            nextNodeId: "l4_nf3",
          },
        ],
      },
      l4_nf3: {
        id: "l4_nf3",
        phase: "sideline",
        prompt: {
          en: "What if White plays 4. Nf3? Defend d4 with 4... Nc6!",
          bn: "যদি সাদা 4. Nf3 খেলে? 4... Nc6 দিয়ে d4 পন রক্ষা করুন!",
        },
        playerFrom: "b8",
        playerTo: "c6",
        explanation: {
          en: "Nc6 protects d4 and prepares Bg4 to win back the e5 pawn.",
          bn: "Nc6 আপনার d4 পনকে রক্ষা করে এবং Bg4-এর জন্য তৈরি হয়।",
        },
        opponentBranches: [
          {
            opponentSan: "g3",
            label: { en: "White plays 5. g3", bn: "সাদা 5. g3 খেললে" },
            nextNodeId: "l5_bg4",
          },
        ],
      },
      l5_bg4: {
        id: "l5_bg4",
        phase: "sideline",
        prompt: {
          en: "Pin the f3 Knight with 5... Bg4 and attack e5!",
          bn: "5... Bg4 খেলে নাইটকে পিন করে e5 পন আক্রমণ করুন!",
        },
        playerFrom: "c8",
        playerTo: "g4",
        explanation: {
          en: "Bg4 pins Nf3 to the Queen, letting Black win back e5 with a great game!",
          bn: "Bg4 নাইটকে কুইনের সাথে পিন করে এবং কালো সহজেই e5 পন ফিরে পায়!",
        },
      },
      l4_e3: {
        id: "l4_e3",
        phase: "trap",
        prompt: {
          en: "White played 4. e3! Pin the King with 4... Bb4+!",
          bn: "সাদা 4. e3 খেলেছে! 4... Bb4+ দিয়ে রাজাকে চেক ও পিন করুন!",
        },
        playerFrom: "f8",
        playerTo: "b4",
        explanation: {
          en: "Bb4+ sets up the famous Lasker Trap if White blocks with Bd2.",
          bn: "Bb4+ দিলে সাদা Bd2 দিয়ে ব্লক করলেই ল্যাস্কার ট্র্যাপ শুরু হবে!",
        },
        opponentBranches: [
          {
            opponentSan: "Bd2",
            label: { en: "White blocks 5. Bd2", bn: "সাদা 5. Bd2 খেললে" },
            nextNodeId: "l5_trap",
          },
        ],
      },
      l5_trap: {
        id: "l5_trap",
        phase: "trap",
        prompt: {
          en: "Don't trade Bishops! Play 5... dxe3!",
          bn: "বিশপ এক্সচেঞ্জ করবেন না! 5... dxe3 চালুন!",
        },
        playerFrom: "d4",
        playerTo: "e3",
        explanation: {
          en: "5... dxe3 leaves the b4 Bishop hanging as bait!",
          bn: "5... dxe3 দিয়ে b4 বিশপকে টোপ হিসেবে ছেড়ে দিন!",
        },
        opponentBranches: [
          {
            opponentSan: "Bxb4",
            label: { en: "White takes 6. Bxb4", bn: "সাদা 6. Bxb4 নিলে" },
            nextNodeId: "l6_trap",
          },
        ],
      },
      l6_trap: {
        id: "l6_trap",
        phase: "trap",
        prompt: {
          en: "Play 6... exf2+ to drag the White King to e2!",
          bn: "6... exf2+ চেক দিয়ে সাদা রাজাকে e2-তে আনুন!",
        },
        playerFrom: "e3",
        playerTo: "f2",
        explanation: {
          en: "If White plays Kxf2, Black wins the Queen on d1 with Qxd1!",
          bn: "সাদা Kxf2 খেললে Qxd1 দিয়ে কুইন ফ্রি! তাই সে Ke2 খেলতে বাধ্য।",
        },
        opponentBranches: [
          {
            opponentSan: "Ke2",
            label: { en: "White plays 7. Ke2", bn: "সাদা 7. Ke2 খেললে" },
            nextNodeId: "l7_promo",
          },
        ],
      },
      l7_promo: {
        id: "l7_promo",
        phase: "trap",
        prompt: {
          en: "Underpromote to a Knight! Play 7... fxg1=N+!",
          bn: "নাইট আন্ডারপ্রমোশন! 7... fxg1=N+ চালুন!",
        },
        playerFrom: "f2",
        playerTo: "g1",
        promotion: "n",
        explanation: {
          en: "fxg1=N+! Underpromoting to a Knight checks the King and wins White's Queen next!",
          bn: "fxg1=N+! নাইট প্রমোশন করে চেক দিলে পরের চালেই সাদার কুইন আপনার!",
        },
      },
    },
  },

  "englund-queen-trap": {
    slug: "englund-queen-trap",
    orientation: "black",
    startFen: INITIAL_FEN,
    openingOpponentSan: "d4",
    openingSpeech: {
      en: "How to start: White opens with d4. Play e5 to launch the Englund Gambit!",
      bn: "কীভাবে শুরু করবেন: সাদা d4 খেলেছে। ইংলান্ড গ্যাম্বিট শুরু করতে e5 চালুন!",
    },
    initialNodeId: "e1",
    nodes: {
      e1: {
        id: "e1",
        phase: "start",
        prompt: {
          en: "How to start: Answer 1. d4 with the sharp 1... e5!",
          bn: "শুরু করুন: 1. d4-এর জবাবে 1... e5 চালুন!",
        },
        playerFrom: "e7",
        playerTo: "e5",
        explanation: {
          en: "1... e5 is the Englund Gambit — shocking d4 players from move 1!",
          bn: "1... e5 হলো ইংলান্ড গ্যাম্বিট — প্রথম চাল থেকেই আক্রমণ!",
        },
        opponentBranches: [
          {
            opponentSan: "dxe5",
            label: { en: "White takes 2. dxe5", bn: "সাদা 2. dxe5 খেলে" },
            nextNodeId: "e2",
          },
        ],
      },
      e2: {
        id: "e2",
        phase: "setup",
        prompt: {
          en: "Attack e5 with 2... Nc6!",
          bn: "2... Nc6 দিয়ে e5 পনে আক্রমণ করুন!",
        },
        playerFrom: "b8",
        playerTo: "c6",
        explanation: {
          en: "Nc6 develops with tempo against the e5 pawn.",
          bn: "Nc6 টেম্পো নিয়ে e5 পনকে আক্রমণ করে।",
        },
        opponentBranches: [
          {
            opponentSan: "Nf3",
            label: { en: "White defends 3. Nf3", bn: "সাদা 3. Nf3 খেললে" },
            nextNodeId: "e3",
          },
        ],
      },
      e3: {
        id: "e3",
        phase: "setup",
        prompt: {
          en: "Play 3... Qe7 to double-attack e5 and set the b4+ trap!",
          bn: "3... Qe7 খেলে e5-এ ডাবল অ্যাটাক ও b4+ ট্র্যাপ তৈরি করুন!",
        },
        playerFrom: "d8",
        playerTo: "e7",
        explanation: {
          en: "Qe7 prepares Qb4+ once White plays Bf4.",
          bn: "সাদা Bf4 খেললেই Qe7 থেকে Qb4+ আসবে!",
        },
        opponentBranches: [
          {
            opponentSan: "Bf4",
            label: { en: "White plays 4. Bf4", bn: "সাদা 4. Bf4 খেললে" },
            nextNodeId: "e4",
          },
        ],
      },
      e4: {
        id: "e4",
        phase: "trap",
        prompt: {
          en: "Fork the King and b2 pawn with 4... Qb4+!",
          bn: "4... Qb4+ চেক দিয়ে রাজা ও b2 পনে ফর্ক করুন!",
        },
        playerFrom: "e7",
        playerTo: "b4",
        explanation: {
          en: "Qb4+ attacks the King, Bf4, and b2 all at once!",
          bn: "Qb4+ একসাথে রাজা, Bf4 বিশপ ও b2 পনকে আক্রমণ করে!",
        },
        opponentBranches: [
          {
            opponentSan: "Bd2",
            label: { en: "Main Trap: 5. Bd2", bn: "মেইন ট্র্যাপ: 5. Bd2" },
            nextNodeId: "e5_bd2",
          },
          {
            opponentSan: "Qd2",
            label: { en: "What if 5. Qd2?", bn: "যদি 5. Qd2 খেলে?" },
            nextNodeId: "e5_qd2",
          },
        ],
      },
      e5_bd2: {
        id: "e5_bd2",
        phase: "trap",
        prompt: {
          en: "Capture the free b2 pawn with 5... Qxb2!",
          bn: "5... Qxb2 খেলে ফ্রি পন ও রুক-কর্নার টার্গেট করুন!",
        },
        playerFrom: "b4",
        playerTo: "b2",
        explanation: {
          en: "Qxb2 threatens the a1 Rook and lures White into 6. Bc3.",
          bn: "Qxb2 a1 রুকে চাপ দেয় এবং সাদাকে 6. Bc3 খেলতে প্রলুব্ধ করে।",
        },
        opponentBranches: [
          {
            opponentSan: "Bc3",
            label: { en: "White plays 6. Bc3", bn: "সাদা 6. Bc3 খেললে" },
            nextNodeId: "e6_pin",
          },
        ],
      },
      e5_qd2: {
        id: "e5_qd2",
        phase: "sideline",
        prompt: {
          en: "What if White plays 5. Qd2? Still grab 5... Qxb2!",
          bn: "যদি সাদা 5. Qd2 খেলে? তবুও 5... Qxb2 নিন!",
        },
        playerFrom: "b4",
        playerTo: "b2",
        explanation: {
          en: "If White plays Qc3, Bb4 pins and wins White's Queen!",
          bn: "সাদা Qc3 খেললে Bb4 দিয়ে কুইন পিন করে জিতে নেবেন!",
        },
        opponentBranches: [
          {
            opponentSan: "Qc3",
            label: { en: "White plays 6. Qc3", bn: "সাদা 6. Qc3 খেললে" },
            nextNodeId: "e6_pin",
          },
        ],
      },
      e6_pin: {
        id: "e6_pin",
        phase: "trap",
        prompt: {
          en: "Pin the Bishop/Queen to the King with 6... Bb4!",
          bn: "6... Bb4 খেলে বিশপ বা কুইনকে রাজার সাথে পিন করে জিতে নিন!",
        },
        playerFrom: "f8",
        playerTo: "b4",
        explanation: {
          en: "Bb4 wins material on the spot — the classic Englund Gambit Trap!",
          bn: "Bb4 সাথে সাথে ম্যাটেরিয়াল জিতিয়ে দেয় — ইংলান্ড গ্যাম্বিটের ক্লাসিক ট্র্যাপ!",
        },
      },
    },
  },

  "fried-liver-attack": {
    slug: "fried-liver-attack",
    orientation: "white",
    startFen: INITIAL_FEN,
    openingSpeech: {
      en: "How to start: You play White! Open with e4 to launch the Fried Liver Attack!",
      bn: "কীভাবে শুরু করবেন: আপনি সাদা! ফ্রাইড লিভার অ্যাটাক শুরু করতে e4 চালুন!",
    },
    initialNodeId: "f1",
    nodes: {
      f1: {
        id: "f1",
        phase: "start",
        prompt: {
          en: "How to start: Open with 1. e4!",
          bn: "শুরু করুন: প্রথম চাল 1. e4 দিন!",
        },
        playerFrom: "e2",
        playerTo: "e4",
        explanation: {
          en: "1. e4 opens lines for your Queen and f1 Bishop.",
          bn: "1. e4 আপনার কুইন ও বিশপের রাস্তা খুলে দেয়।",
        },
        opponentBranches: [
          {
            opponentSan: "e5",
            label: { en: "Black plays 1... e5", bn: "কালো 1... e5 খেললে" },
            nextNodeId: "f2",
          },
        ],
      },
      f2: {
        id: "f2",
        phase: "start",
        prompt: {
          en: "Develop 2. Nf3 attacking the e5 pawn!",
          bn: "2. Nf3 খেলে e5 পনে আক্রমণ করুন!",
        },
        playerFrom: "g1",
        playerTo: "f3",
        explanation: {
          en: "Nf3 develops naturally with tempo.",
          bn: "Nf3 টেম্পোসহ নাইট ডেভেলপ করে।",
        },
        opponentBranches: [
          {
            opponentSan: "Nc6",
            label: { en: "Black defends 2... Nc6", bn: "কালো 2... Nc6 খেললে" },
            nextNodeId: "f3",
          },
        ],
      },
      f3: {
        id: "f3",
        phase: "setup",
        prompt: {
          en: "Aim at f7 with 3. Bc4 (Italian Game)!",
          bn: "3. Bc4 খেলে কালোর দুর্বল ঘর f7-কে টার্গেট করুন!",
        },
        playerFrom: "f1",
        playerTo: "c4",
        explanation: {
          en: "Bc4 points straight at f7, setting up Ng5.",
          bn: "Bc4 সরাসরি f7-এ লক্ষ্য রাখে, এরপর Ng5 আসবে।",
        },
        opponentBranches: [
          {
            opponentSan: "Nf6",
            label: { en: "Black plays 3... Nf6", bn: "কালো 3... Nf6 খেললে" },
            nextNodeId: "f4",
          },
        ],
      },
      f4: {
        id: "f4",
        phase: "setup",
        prompt: {
          en: "Jump in with 4. Ng5 to double-attack f7!",
          bn: "4. Ng5 খেলে f7-এ ডাবল অ্যাটাক করুন!",
        },
        playerFrom: "f3",
        playerTo: "g5",
        explanation: {
          en: "Ng5 + Bc4 threatens Nxf7 forking Queen and Rook!",
          bn: "Ng5 ও Bc4 মিলে f7-এ ফর্ক থ্রেট তৈরি করে!",
        },
        opponentBranches: [
          {
            opponentSan: "d5",
            label: { en: "Main Line: 4... d5", bn: "মেইন লাইন: 4... d5" },
            nextNodeId: "f5_d5",
          },
          {
            opponentSan: "Bc5",
            label: { en: "What if 4... Bc5?", bn: "যদি 4... Bc5 খেলে?" },
            nextNodeId: "f5_traxler",
          },
        ],
      },
      f5_traxler: {
        id: "f5_traxler",
        phase: "sideline",
        prompt: {
          en: "What if Black plays 4... Bc5 (Traxler)? Take 5. Bxf7+ with check!",
          bn: "যদি কালো 4... Bc5 খেলে? 5. Bxf7+ চেক দিয়ে ক্যাসলিং নষ্ট করুন!",
        },
        playerFrom: "c4",
        playerTo: "f7",
        explanation: {
          en: "5. Bxf7+ wins a pawn and forces Ke7 — safer than Nxf7 against the Traxler!",
          bn: "5. Bxf7+ চেক দিয়ে পন জেতে ও কালোর রাজাকে নিরাপদ হতে দেয় না!",
        },
        opponentBranches: [
          {
            opponentSan: "Ke7",
            label: { en: "Black moves 5... Ke7", bn: "কালো 5... Ke7 খেললে" },
            nextNodeId: "f6_bb3",
          },
        ],
      },
      f6_bb3: {
        id: "f6_bb3",
        phase: "trap",
        prompt: {
          en: "Retreat safely with 6. Bb3! You are up a clean pawn and Black lost castling!",
          bn: "নিরাপদে 6. Bb3-এ ফিরে আসুন! আপনি ১ পন এগিয়ে ও কালোর ক্যাসলিং নষ্ট!",
        },
        playerFrom: "f7",
        playerTo: "b3",
        explanation: {
          en: "6. Bb3 keeps your Bishop safe while Black's King is stuck on e7!",
          bn: "6. Bb3 বিশপকে নিরাপদ রাখে এবং কালোর রাজা e7-এ আটকে থাকে!",
        },
      },
      f5_d5: {
        id: "f5_d5",
        phase: "setup",
        prompt: {
          en: "Capture 5. exd5!",
          bn: "5. exd5 দিয়ে পনটি নিন!",
        },
        playerFrom: "e4",
        playerTo: "d5",
        explanation: {
          en: "If Black recaptures with Nxd5, the Fried Liver sacrifice is ready!",
          bn: "কালো Nxd5 দিয়ে কাটলেই ফ্রাইড লিভার স্যাক্রিফাইস রেডি!",
        },
        opponentBranches: [
          {
            opponentSan: "Nxd5",
            label: { en: "Black takes 5... Nxd5", bn: "কালো 5... Nxd5 খেললে" },
            nextNodeId: "f6_liver",
          },
        ],
      },
      f6_liver: {
        id: "f6_liver",
        phase: "trap",
        prompt: {
          en: "Sacrifice the Knight on f7 (6. Nxf7) — The Fried Liver Attack!",
          bn: "f7-এ নাইট স্যাক্রিফাইস করুন (6. Nxf7) — ফ্রাইড লিভার অ্যাটাক!",
        },
        playerFrom: "g5",
        playerTo: "f7",
        explanation: {
          en: "Nxf7 forks Queen and Rook, forcing the Black King out into the center!",
          bn: "Nxf7 কুইন ও রুক ফর্ক করে, কালো রাজাকে মাঝবোর্ডে বের হতে বাধ্য করে!",
        },
        opponentBranches: [
          {
            opponentSan: "Kxf7",
            label: { en: "Black takes 6... Kxf7", bn: "কালো 6... Kxf7 নিলে" },
            nextNodeId: "f7_qf3",
          },
        ],
      },
      f7_qf3: {
        id: "f7_qf3",
        phase: "trap",
        prompt: {
          en: "Play 7. Qf3+ to pin the d5 Knight and attack the exposed King!",
          bn: "7. Qf3+ দিয়ে কালো রাজাকে চেক ও d5 নাইটকে পিন করুন!",
        },
        playerFrom: "d1",
        playerTo: "f3",
        explanation: {
          en: "Qf3+ attacks both the King and the pinned d5 Knight — White is completely winning!",
          bn: "Qf3+ রাজা এবং d5 নাইট উভয়কে আক্রমণ করে — সাদা পরিষ্কার জয়ী অবস্থায়!",
        },
      },
    },
  },

  "lucena-bridge-drill": {
    slug: "lucena-bridge-drill",
    orientation: "white",
    startFen: "3K4/3P1k2/8/8/8/8/1r6/3R4 w - - 0 1",
    openingSpeech: {
      en: "Lucena Position: First cut off the Black King and push your pawn, then build the bridge!",
      bn: "লুসেনা পজিশন: প্রথমে ব্রিজ তৈরি করে জয়ের পথ পাকা করুন!",
    },
    initialNodeId: "lu1",
    nodes: {
      lu1: {
        id: "lu1",
        phase: "setup",
        prompt: {
          en: "Step 1: Play 1. Rd4! Put your Rook on the 4th rank to build the bridge.",
          bn: "ধাপ ১: 1. Rd4 চালুন! ব্রিজ বানাতে রুককে ৪র্থ র‍্যাঙ্কে রাখুন।",
        },
        playerFrom: "d1",
        playerTo: "d4",
        explanation: {
          en: "Putting the Rook on the 4th rank prepares to shield your King from vertical checks.",
          bn: "৪র্থ র‍্যাঙ্কে রুক রাখলে পরে চেক আটকাতে ব্রিজ দেওয়া যাবে।",
        },
        opponentBranches: [
          {
            opponentSan: "Rb1",
            label: { en: "Black waits 1... Rb1", bn: "কালো 1... Rb1 খেললে" },
            nextNodeId: "lu2",
          },
          {
            opponentSan: "Kf6",
            label: { en: "What if 1... Kf6?", bn: "যদি 1... Kf6 খেলে?" },
            nextNodeId: "lu2_ke7",
          },
        ],
      },
      lu2_ke7: {
        id: "lu2_ke7",
        phase: "sideline",
        prompt: {
          en: "What if Black plays 1... Kf6? Step out with 2. Kc7!",
          bn: "যদি কালো 1... Kf6 খেলে? 2. Kc7 দিয়ে রাজাকে বের করে আনুন!",
        },
        playerFrom: "d8",
        playerTo: "c7",
        explanation: {
          en: "Kc7 clears the d8 promotion square and prepares d8=Q.",
          bn: "Kc7 খেলায় d8 ঘরটি খালি হয় এবং কুইন প্রমোশন নিশ্চিত হয়।",
        },
      },
      lu2: {
        id: "lu2",
        phase: "trap",
        prompt: {
          en: "Step 2: Step out with 2. Kc7 to clear the d8 square!",
          bn: "ধাপ ২: 2. Kc7 খেলে d8 ঘর খালি করুন!",
        },
        playerFrom: "d8",
        playerTo: "c7",
        explanation: {
          en: "Kc7 steps out from in front of the d7 pawn while keeping control.",
          bn: "Kc7 পনের সামনে থেকে সরে গিয়ে প্রমোশনের পথ খোলে।",
        },
        opponentBranches: [
          {
            opponentSan: "Rc1+",
            label: { en: "Black checks 2... Rc1+", bn: "কালো 2... Rc1+ দিলে" },
            nextNodeId: "lu3",
          },
        ],
      },
      lu3: {
        id: "lu3",
        phase: "trap",
        prompt: {
          en: "Step 3: Move 3. Kd6 — stay close to the d7 pawn!",
          bn: "ধাপ ৩: 3. Kd6 চালুন — পনের পাশেই থাকুন!",
        },
        playerFrom: "c7",
        playerTo: "d6",
        explanation: {
          en: "Kd6 stays connected to the pawn while inviting one last check.",
          bn: "Kd6 পনকে সাপোর্ট দিয়ে ধরে রাখে।",
        },
        opponentBranches: [
          {
            opponentSan: "Rd1+",
            label: { en: "Black checks 3... Rd1+", bn: "কালো 3... Rd1+ দিলে" },
            nextNodeId: "lu4",
          },
        ],
      },
      lu4: {
        id: "lu4",
        phase: "trap",
        prompt: {
          en: "Step 4: Move 4. Kc5!",
          bn: "ধাপ ৪: 4. Kc5 চালুন!",
        },
        playerFrom: "d6",
        playerTo: "c5",
        explanation: {
          en: "Kc5 sets up the final shield on the c-file.",
          bn: "Kc5-এর পর পরের চালেই ব্রিজ সম্পূর্ণ হবে।",
        },
        opponentBranches: [
          {
            opponentSan: "Rc1+",
            label: { en: "Black checks 4... Rc1+", bn: "কালো 4... Rc1+ দিলে" },
            nextNodeId: "lu5",
          },
        ],
      },
      lu5: {
        id: "lu5",
        phase: "trap",
        prompt: {
          en: "Final Step: Build the Bridge with 5. Rc4! Checks are over!",
          bn: "শেষ ধাপ: 5. Rc4 দিয়ে ব্রিজ তৈরি করুন! আর কোনো চেক নেই!",
        },
        playerFrom: "d4",
        playerTo: "c4",
        explanation: {
          en: "Rc4 blocks the check and secures d8=Q on the next move!",
          bn: "Rc4 চেক আটকে দেয় এবং পরের চালেই d8=Q নিশ্চিত করে!",
        },
      },
    },
  },
};

export function getGambitTreeBySlug(slug: string): GambitTreeDrill | undefined {
  return GAMBIT_TREES[slug];
}
