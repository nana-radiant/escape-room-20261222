// state.js — the whole game state in one place, plus the item catalogue and
// the three codes. Every clue the player reads is derived from these values,
// so the room, the close-ups and the locks can never disagree.

export const CODES = {
  drawer: '742',   // the stopped wall clock: 7:42
  door: '6813',    // portrait digits read in the order III, I, IV, II
};

// Digits hidden in the portrait, revealed by the violet lamp.
// The archivist's note gives the reading order: III, I, IV, II -> 6 8 1 3.
export const PORTRAIT_DIGITS = [
  { numeral: 'I', digit: '8' },
  { numeral: 'II', digit: '3' },
  { numeral: 'III', digit: '6' },
  { numeral: 'IV', digit: '1' },
];
export const PORTRAIT_ORDER = ['III', 'I', 'IV', 'II'];

export const ITEMS = {
  brassKey: {
    name: 'Brass key',
    blurb: 'A heavy brass key, still warm from the drawer. Its bow is stamped with a moth.',
  },
  tornNote: {
    name: 'Torn note',
    blurb: 'Half a page, torn in a hurry.',
  },
  fuse: {
    name: 'Glass fuse',
    blurb: 'A chunky glass fuse. The filament inside is intact.',
  },
  archivistNote: {
    name: "Archivist's note",
    blurb: 'Mara’s careful hand, in violet ink.',
  },
};

export function createState() {
  return {
    startedAt: null,        // ms timestamp when play begins
    finishedAt: null,
    clicks: 0,
    hintsUsed: 0,
    hintLevel: 0,           // escalates within the current stage
    lastProgressAt: Date.now(),
    inventory: [],          // item ids, in pickup order
    selected: null,         // selected item id or null
    drawerOpen: false,
    drawerLooted: false,
    cabinetOpen: false,
    cabinetLooted: false,
    fuseInstalled: false,
    powerOn: false,
    portraitSeen: false,    // examined the glowing portrait
    doorOpen: false,
    escaped: false,
    examined: new Set(),    // hotspot ids examined at least once
    shake: {},              // hotspot id -> shake start time (locked feedback)
    anim: {},               // hotspot id -> 0..1 opening animation progress
    hover: null,            // hotspot id under the cursor
    message: '',
  };
}

// Which puzzle stage the player is on; drives objective text and hints.
export function stageOf(s) {
  if (s.escaped) return 'escaped';
  if (!s.drawerOpen) return 'drawer';
  if (!s.cabinetOpen) return 'cabinet';
  if (!s.powerOn) return 'power';
  if (!s.portraitSeen) return 'portrait';
  return 'door';
}

export const OBJECTIVES = {
  drawer: 'Something in this room remembers a three-digit code.',
  cabinet: 'The brass key must fit something. The cabinet, perhaps.',
  power: 'The fuse box by the door is dead. It wants its fuse back.',
  portrait: 'The lamp burns violet now. What does the portrait confess?',
  door: 'You have the order and the digits. The door keypad is waiting.',
  escaped: 'Out. Into the rain, and the morning.',
};

// Escalating hints per stage: a nudge, a pointer, then the answer.
export const HINTS = {
  drawer: [
    'The desk drawer wants three digits. Something in the room stopped keeping time.',
    'Look at the wall clock. It stopped the night Mara vanished — the hands never moved again.',
    'The clock reads 7:42. Try 7-4-2 on the drawer keypad.',
  ],
  cabinet: [
    'Select the brass key in your inventory, then click the tall cabinet on the right.',
    'Keys answer locks. Brass key, cabinet door — in that order.',
    'Click the brass key below to select it, then click the cabinet.',
  ],
  power: [
    'The cabinet kept what the dark needs. The fuse box hangs on the right wall, by the door.',
    'Select the glass fuse, then click the fuse box.',
    'Fuse selected, click the grey fuse box beside the door. The lamp will wake.',
  ],
  portrait: [
    'Mara’s note says the portrait confesses under violet light. Examine the painting now.',
    'Click the tilted portrait. Four digits glow in its corners, each with a roman numeral.',
    'Examine the portrait and write down which digit belongs to I, II, III and IV.',
  ],
  door: [
    'Mara’s note gives a reading order for the portrait digits: III, I, IV, II.',
    'Match each numeral in that order to the digit you saw glowing beside it.',
    'III is 6, I is 8, IV is 1, II is 3 — the door code is 6-8-1-3.',
  ],
  escaped: ['You are already out. Breathe.'],
};

export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const sec = String(total % 60).padStart(2, '0');
  return `${m}:${sec}`;
}

export function ratingFor(s) {
  const mins = (s.finishedAt - s.startedAt) / 60000;
  if (s.hintsUsed === 0 && mins < 6) return 'Master Archivist';
  if (s.hintsUsed <= 2 && mins < 12) return 'Night Archivist';
  if (s.hintsUsed <= 5) return 'Careful Reader';
  return 'Out, Eventually';
}
