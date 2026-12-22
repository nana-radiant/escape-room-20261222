// room.js — paints the whole archive in one frame on canvas: perspective
// walls and floor, the moonlit window, bookshelf, desk, portrait, stopped
// clock, cabinet, fuse box and the locked door. Also owns the hotspot map
// (where things are) so drawing and clicking always agree.

import { PORTRAIT_DIGITS } from './state.js';

export const W = 1280;
export const H = 680;

// Hit areas, most specific first. x, y, w, h in canvas coordinates.
export const HOTSPOTS = [
  { id: 'drawer',   label: 'Desk drawer — coded lock', x: 548, y: 512, w: 172, h: 80 },
  { id: 'lamp',     label: 'Desk lamp',                x: 648, y: 338, w: 96,  h: 122 },
  { id: 'door',     label: 'Archive door — keypad',    x: 932, y: 122, w: 150, h: 382 },
  { id: 'fusebox',  label: 'Fuse box',                 x: 1124, y: 138, w: 82, h: 112 },
  { id: 'cabinet',  label: 'Tall cabinet',             x: 1112, y: 310, w: 138, h: 252 },
  { id: 'clock',    label: 'Wall clock',               x: 796, y: 86,  w: 112, h: 112 },
  { id: 'painting', label: 'Tilted portrait',          x: 590, y: 98,  w: 184, h: 226 },
  { id: 'window',   label: 'Rainy window',             x: 380, y: 70,  w: 170, h: 312 },
  { id: 'books',    label: 'Bookshelf',                x: 190, y: 98,  w: 162, h: 404 },
  { id: 'calendar', label: 'Wall calendar',            x: 52,  y: 144, w: 94,  h: 124 },
  { id: 'globe',    label: 'Old globe',                x: 780, y: 392, w: 100, h: 158 },
  { id: 'plant',    label: 'Forgotten fern',           x: 18,  y: 462, w: 118, h: 198 },
  { id: 'desk',     label: 'Reading desk',             x: 324, y: 446, w: 412, h: 166 },
  { id: 'rug',      label: 'Worn rug',                 x: 452, y: 600, w: 376, h: 62 },
];

export function hotspotAt(x, y) {
  return HOTSPOTS.find(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) || null;
}

// Deterministic pseudo-random so the room looks identical every frame.
function rng(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function shakeOffset(state, id, now) {
  const t0 = state.shake[id];
  if (!t0) return 0;
  const dt = (now - t0) / 1000;
  if (dt > 0.45) return 0;
  return Math.sin(dt * 55) * 5 * (1 - dt / 0.45);
}

// ---------------------------------------------------------------- scenery

function paintShell(ctx) {
  // Back wall with faded damask stripes.
  const wall = ctx.createLinearGradient(0, 40, 0, 505);
  wall.addColorStop(0, '#2b3350');
  wall.addColorStop(1, '#1c233c');
  ctx.fillStyle = wall;
  ctx.fillRect(180, 40, 920, 465);
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 196; x < 1100; x += 46) ctx.fillRect(x, 40, 20, 465);
  // Side walls, darker toward the viewer.
  const left = ctx.createLinearGradient(0, 0, 180, 0);
  left.addColorStop(0, '#141a2e'); left.addColorStop(1, '#232c49');
  poly(ctx, [[0, 0], [180, 40], [180, 505], [0, 625]], left);
  const right = ctx.createLinearGradient(1280, 0, 1100, 0);
  right.addColorStop(0, '#12182a'); right.addColorStop(1, '#222b47');
  poly(ctx, [[1280, 0], [1100, 40], [1100, 505], [1280, 625]], right);
  // Ceiling.
  poly(ctx, [[0, 0], [1280, 0], [1100, 40], [180, 40]], '#10162a');
  ctx.strokeStyle = 'rgba(217,197,138,0.25)';
  ctx.beginPath(); ctx.moveTo(180, 40); ctx.lineTo(1100, 40); ctx.stroke();
  // Wainscot + skirting on the back wall.
  ctx.fillStyle = '#2a1f16';
  ctx.fillRect(180, 448, 920, 57);
  ctx.fillStyle = '#3a2b1d';
  ctx.fillRect(180, 448, 920, 6);
  for (let x = 205; x < 1080; x += 92) {
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.strokeRect(x, 462, 70, 34);
  }
  // Floorboards converging to the back wall.
  const floor = ctx.createLinearGradient(0, 505, 0, 680);
  floor.addColorStop(0, '#3b2a1a'); floor.addColorStop(1, '#241809');
  poly(ctx, [[0, 625], [180, 505], [1100, 505], [1280, 625], [1280, 680], [0, 680]], floor);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 12; i++) {
    const bx = 180 + i * (920 / 12);
    const fx = -160 + i * (1600 / 12);
    ctx.beginPath(); ctx.moveTo(bx, 505); ctx.lineTo(fx, 680); ctx.stroke();
  }
  for (const [y, a] of [[535, .35], [575, .4], [625, .45]]) {
    ctx.strokeStyle = `rgba(0,0,0,${a})`;
    ctx.beginPath();
    ctx.moveTo(180 - (y - 505) * 1.5, y);
    ctx.lineTo(1100 + (y - 505) * 1.5, y);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
}

function paintRug(ctx) {
  poly(ctx, [[470, 604], [812, 604], [880, 664], [402, 664]], '#4a2430');
  poly(ctx, [[488, 612], [794, 612], [848, 656], [434, 656]], '#5d2d3a');
  ctx.strokeStyle = 'rgba(217,197,138,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(506, 618); ctx.lineTo(776, 618); ctx.lineTo(820, 650); ctx.lineTo(462, 650);
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = 'rgba(217,197,138,0.5)';
  for (let i = 0; i < 5; i++) {
    const x = 540 + i * 52, y = 634;
    ctx.beginPath();
    ctx.moveTo(x, y - 8); ctx.lineTo(x + 11, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 11, y);
    ctx.closePath(); ctx.fill();
  }
  ctx.lineWidth = 1;
}

function paintWindow(ctx, now) {
  const x = 388, y = 78, w = 152, h = 298;
  // Moonlight shaft spilling across the floor.
  const shaft = ctx.createLinearGradient(x, y + h, x + 330, 660);
  shaft.addColorStop(0, 'rgba(168,196,255,0.20)');
  shaft.addColorStop(1, 'rgba(168,196,255,0)');
  poly(ctx, [[x + 8, y + h - 6], [x + w - 8, y + h - 6], [x + 360, 662], [x + 90, 662]], shaft);
  // Arched frame.
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + h); ctx.lineTo(x - 8, y + 60);
  ctx.quadraticCurveTo(x + w / 2, y - 42, x + w + 8, y + 60);
  ctx.lineTo(x + w + 8, y + h); ctx.closePath(); ctx.fill();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#16264d'); sky.addColorStop(0.6, '#1d3260'); sky.addColorStop(1, '#101c38');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 60);
  ctx.quadraticCurveTo(x + w / 2, y - 34, x + w, y + 60);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.clip();
  ctx.fillStyle = sky; ctx.fillRect(x, y - 40, w, h + 40);
  // Moon + halo.
  const halo = ctx.createRadialGradient(x + 104, y + 66, 4, x + 104, y + 66, 74);
  halo.addColorStop(0, 'rgba(240,246,255,0.85)');
  halo.addColorStop(0.35, 'rgba(190,212,255,0.28)');
  halo.addColorStop(1, 'rgba(190,212,255,0)');
  ctx.fillStyle = halo; ctx.fillRect(x, y - 20, w, 190);
  ctx.fillStyle = '#eef3ff';
  ctx.beginPath(); ctx.arc(x + 104, y + 66, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(170,190,225,0.5)';
  ctx.beginPath(); ctx.arc(x + 97, y + 60, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 111, y + 74, 3.4, 0, Math.PI * 2); ctx.fill();
  // Drifting cloud band.
  ctx.fillStyle = 'rgba(20,30,58,0.75)';
  const cx = x + ((now / 90) % 240) - 60;
  ctx.beginPath(); ctx.ellipse(cx, y + 88, 66, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Rooftops far below.
  ctx.fillStyle = '#0a1226';
  poly(ctx, [[x, y + h], [x, y + h - 46], [x + 38, y + h - 70], [x + 76, y + h - 46],
             [x + 108, y + h - 82], [x + w, y + h - 52], [x + w, y + h]], '#0a1226');
  ctx.fillStyle = 'rgba(255,205,110,0.9)';
  const rand = rng(77);
  for (let i = 0; i < 9; i++) ctx.fillRect(x + 8 + rand() * (w - 18), y + h - 58 + rand() * 42, 4, 6);
  // Rain streaks on the glass.
  ctx.strokeStyle = 'rgba(190,215,255,0.4)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 34; i++) {
    const rx = x + ((i * 53) % w);
    const ry = y + ((i * 97 + now / 3.2) % (h + 30)) - 10;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 15); ctx.stroke();
  }
  ctx.restore();
  // Mullions + sill + curtains.
  ctx.strokeStyle = '#241a10'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 8); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 150); ctx.lineTo(x + w, y + 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 238); ctx.lineTo(x + w, y + 238); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#33241a';
  ctx.fillRect(x - 14, y + h, w + 28, 11);
  for (const side of [0, 1]) {
    const cx0 = side ? x + w + 2 : x - 26;
    const grad = ctx.createLinearGradient(cx0, 0, cx0 + 26, 0);
    grad.addColorStop(0, '#3d1f2e'); grad.addColorStop(0.5, '#5c2f42'); grad.addColorStop(1, '#331a27');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx0, y - 6);
    ctx.quadraticCurveTo(cx0 + 24, y + 130, cx0 + 12, y + h + 26);
    ctx.lineTo(cx0 + (side ? 26 : 0), y + h + 26);
    ctx.lineTo(cx0 + (side ? 26 : 0), y - 6);
    ctx.closePath(); ctx.fill();
  }
}

const BOOK_COLORS = ['#6e2f2a', '#2e4a5e', '#71582a', '#3c5a3a', '#5a3350', '#7a4632', '#31456e', '#66502e'];

function paintBookshelf(ctx) {
  const x = 196, y = 102, w = 150, h = 402;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 8, y + 10, w, h);
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#1d130a';
  ctx.fillRect(x + 9, y + 9, w - 18, h - 18);
  const rand = rng(1234);
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const shelfY = y + 16 + r * 76;
    let bx = x + 14;
    while (bx < x + w - 26) {
      if (rand() < 0.12) { bx += 12; continue; } // a gap where a book is missing
      const bw = 9 + rand() * 9;
      const bh = 46 + rand() * 16;
      ctx.fillStyle = BOOK_COLORS[Math.floor(rand() * BOOK_COLORS.length)];
      ctx.fillRect(bx, shelfY + 62 - bh, bw, bh);
      ctx.fillStyle = 'rgba(217,197,138,0.75)';
      ctx.fillRect(bx + 1, shelfY + 62 - bh + 6, bw - 2, 2);
      ctx.fillRect(bx + 1, shelfY + 62 - bh + 12, bw - 2, 1.4);
      bx += bw + 1.6;
    }
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(x + 8, shelfY + 62, w - 16, 7);
  }
  ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  ctx.lineWidth = 1;
  // Rolling ladder leaning on the shelf.
  ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + w - 6, y + 30); ctx.lineTo(x + w + 34, y + h + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w + 26, y + 30); ctx.lineTo(x + w + 64, y + h + 4); ctx.stroke();
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(x + w - 6 + 40 * t, y + 70 + (h - 60) * t);
    ctx.lineTo(x + w + 26 + 38 * t, y + 70 + (h - 60) * t);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
}

function paintCalendar(ctx) {
  ctx.save();
  ctx.translate(98, 206);
  ctx.transform(1, 0.1, -0.06, 1, 0, 0); // hanging on the side wall
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(-38, -54, 80, 116);
  ctx.fillStyle = '#e9dfc4';
  ctx.fillRect(-42, -58, 80, 116);
  ctx.fillStyle = '#6e2f2a';
  ctx.fillRect(-42, -58, 80, 24);
  ctx.fillStyle = '#f3e9c8';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DECEMBER', -2, -41);
  ctx.fillStyle = '#4a4232';
  ctx.font = '9px Georgia, serif';
  for (let i = 0; i < 31; i++) {
    const cx = -32 + (i % 7) * 11;
    const cy = -20 + Math.floor(i / 7) * 15;
    ctx.fillText(String(i + 1), cx, cy);
  }
  // The 21st, circled in red ink.
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(1, 10, 8, 7, -0.2, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.restore();
}

function paintPainting(ctx, state, now) {
  ctx.save();
  ctx.translate(682, 212);
  ctx.rotate(-0.035); // tilted, as if knocked
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-80, -102, 168, 216);
  const frame = ctx.createLinearGradient(-84, -106, 84, 106);
  frame.addColorStop(0, '#8a6d2f'); frame.addColorStop(0.5, '#c9a84c'); frame.addColorStop(1, '#6e5622');
  ctx.fillStyle = frame;
  ctx.fillRect(-84, -106, 168, 216);
  ctx.fillStyle = '#4a3a14';
  ctx.fillRect(-74, -96, 148, 196);
  // The portrait: Mara, in profile against a drowned green ground.
  const bg = ctx.createRadialGradient(0, -30, 10, 0, 0, 130);
  bg.addColorStop(0, '#33504a'); bg.addColorStop(1, '#16241f');
  ctx.fillStyle = bg;
  ctx.fillRect(-70, -92, 140, 188);
  ctx.fillStyle = 'rgba(238,243,255,0.85)'; // painted crescent moon
  ctx.beginPath(); ctx.arc(22, -74, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22382f';
  ctx.beginPath(); ctx.arc(27, -77, 8.5, 0, Math.PI * 2); ctx.fill();
  // Hair mass + bun.
  ctx.fillStyle = '#191008';
  ctx.beginPath(); ctx.ellipse(-6, -34, 34, 44, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-34, -66, 15, 0, Math.PI * 2); ctx.fill();
  // Face in profile, looking right toward the moon.
  ctx.fillStyle = '#d9b48f';
  ctx.beginPath();
  ctx.moveTo(4, -72);
  ctx.quadraticCurveTo(30, -66, 30, -40);
  ctx.lineTo(38, -26);            // nose
  ctx.quadraticCurveTo(30, -20, 31, -14);
  ctx.quadraticCurveTo(26, -6, 28, 2);   // lips / chin
  ctx.quadraticCurveTo(18, 14, 8, 16);
  ctx.lineTo(6, 34);              // throat
  ctx.lineTo(-14, 34);
  ctx.quadraticCurveTo(-20, -30, 4, -72);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a1a10'; // closed eye
  ctx.beginPath(); ctx.ellipse(20, -38, 3.4, 1.6, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,30,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(24, -10); ctx.quadraticCurveTo(28, -8, 31, -11); ctx.stroke();
  ctx.lineWidth = 1;
  // Dress + shoulders.
  const dress = ctx.createLinearGradient(0, 30, 0, 96);
  dress.addColorStop(0, '#4a2436'); dress.addColorStop(1, '#2a1420');
  ctx.fillStyle = dress;
  ctx.beginPath();
  ctx.moveTo(-52, 96);
  ctx.quadraticCurveTo(-46, 44, -12, 32);
  ctx.quadraticCurveTo(6, 44, 22, 32);
  ctx.quadraticCurveTo(52, 46, 56, 96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9c58a'; // moth brooch
  ctx.beginPath(); ctx.ellipse(2, 52, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12, 52, 7, 4, -0.5, 0, Math.PI * 2); ctx.fill();
  // Crackle.
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  const rand = rng(9);
  for (let i = 0; i < 14; i++) {
    const cx = -66 + rand() * 132, cy = -88 + rand() * 180;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 14 - rand() * 28, cy + 10 + rand() * 16); ctx.stroke();
  }
  // Violet light: the hidden digits confess.
  if (state.powerOn) {
    const flicker = 0.82 + 0.18 * Math.sin(now / 160);
    const spots = [[-52, -70], [52, -70], [-52, 66], [52, 66]];
    ctx.textAlign = 'center';
    PORTRAIT_DIGITS.forEach((d, i) => {
      const [dx, dy] = spots[i];
      ctx.save();
      ctx.shadowColor = 'rgba(190,120,255,0.95)';
      ctx.shadowBlur = 16 * flicker;
      ctx.fillStyle = `rgba(232,200,255,${flicker})`;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(d.numeral, dx, dy - 16);
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText(d.digit, dx, dy + 14);
      ctx.restore();
    });
  }
  ctx.restore();
}

function paintClock(ctx) {
  const cx = 852, cy = 142, r = 50;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(cx + 5, cy + 7, r + 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33241a';
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.fill();
  const face = ctx.createRadialGradient(cx - 12, cy - 14, 6, cx, cy, r);
  face.addColorStop(0, '#f2e8cd'); face.addColorStop(1, '#cdbb8e');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2f18';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(n, cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13));
  });
  // Stopped at 7:42 — the drawer's secret, in plain sight.
  const hourA = ((7 + 42 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (42 / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#241a10'; ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourA) * 26, cy + Math.sin(hourA) * 26); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minA) * 38, cy + Math.sin(minA) * 38); ctx.stroke();
  ctx.lineCap = 'butt'; ctx.lineWidth = 1;
  ctx.fillStyle = '#8a6d2f';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.textBaseline = 'alphabetic';
}

function paintDoor(ctx, state, now) {
  const x = 938, y = 128, w = 140, h = 376;
  const open = state.anim.door || 0;
  ctx.fillStyle = '#1c130b';
  ctx.fillRect(x - 10, y - 12, w + 20, h + 12);
  if (open > 0.02) {
    // Cold dawn light beyond the threshold.
    const dawn = ctx.createLinearGradient(x, y, x, y + h);
    dawn.addColorStop(0, '#ffe9b8'); dawn.addColorStop(0.55, '#cfe0ff'); dawn.addColorStop(1, '#8fa8d8');
    ctx.fillStyle = dawn;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(x + w * 0.62, y + 96, 30, 0, Math.PI * 2); ctx.fill();
    poly(ctx, [[x, y + h], [x + w, y + h], [x + w + 130, 664], [x - 40, 664]],
      'rgba(255,233,184,0.20)');
  } else {
    // A thread of light under the door.
    ctx.fillStyle = 'rgba(255,220,150,0.5)';
    ctx.fillRect(x + 4, y + h - 3, w - 8, 3);
  }
  // The slab swings toward the viewer-left as it opens.
  const swing = open * 0.92;
  const slabW = w * (1 - swing * 0.78);
  const slabX = x - swing * 26;
  const wood = ctx.createLinearGradient(slabX, 0, slabX + slabW, 0);
  wood.addColorStop(0, '#3d2a18'); wood.addColorStop(0.5, '#54391f'); wood.addColorStop(1, '#33220f');
  ctx.fillStyle = wood;
  ctx.fillRect(slabX, y, slabW, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
  for (const py of [y + 26, y + 150, y + 262]) {
    ctx.strokeRect(slabX + 16 * (1 - swing * 0.5), py, Math.max(8, slabW - 32), 96);
    ctx.strokeStyle = 'rgba(255,220,160,0.13)';
    ctx.strokeRect(slabX + 20 * (1 - swing * 0.5), py + 4, Math.max(6, slabW - 40), 88);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  }
  ctx.lineWidth = 1;
  // Handle + keypad panel with its status light.
  const hx = slabX + slabW - 20;
  ctx.fillStyle = '#c9a84c';
  ctx.beginPath(); ctx.arc(hx, y + 196, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(hx - 2, y + 196, 4, 26);
  if (open < 0.4) {
    ctx.fillStyle = '#101623';
    rr(ctx, x + w - 40, y + 118, 30, 58, 5); ctx.fill();
    ctx.strokeStyle = '#46598a'; ctx.stroke();
    const lit = state.doorOpen ? '#51ff8a' : (Math.sin(now / 420) > 0 ? '#ff5a4a' : '#8a2a20');
    ctx.fillStyle = lit;
    ctx.shadowColor = lit; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.arc(x + w - 25, y + 132, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
    ctx.fillText('····', x + w - 25, y + 154);
    ctx.fillStyle = '#33415f';
    for (let rI = 0; rI < 3; rI++) for (let cI = 0; cI < 3; cI++) {
      ctx.beginPath(); ctx.arc(x + w - 33 + cI * 8, y + 162 + rI * 6, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#d9c58a';
  ctx.font = '11px Georgia, serif'; ctx.textAlign = 'center';
  if (open < 0.4) ctx.fillText('A R C H I V E', x + w / 2 - 8, y + 20);
}

function paintFuseBox(ctx, state, now) {
  const x = 1128, y = 144, w = 74, h = 100;
  // Conduit running down the wall from the box.
  ctx.fillStyle = '#39445a';
  ctx.fillRect(x + 32, y + h, 9, 62);
  ctx.save();
  ctx.transform(1, 0.06, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 5, y + 6, w, h);
  const metal = ctx.createLinearGradient(x, y, x + w, y);
  metal.addColorStop(0, '#4c5566'); metal.addColorStop(0.5, '#6a7588'); metal.addColorStop(1, '#3c4454');
  ctx.fillStyle = metal;
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = '#232a38'; ctx.stroke();
  ctx.fillStyle = '#2c3444';
  rr(ctx, x + 9, y + 10, w - 18, 40, 4); ctx.fill();
  if (state.fuseInstalled) {
    // The glass fuse, seated and glowing faintly.
    ctx.fillStyle = 'rgba(190,225,255,0.85)';
    rr(ctx, x + 22, y + 24, 30, 12, 6); ctx.fill();
    ctx.fillStyle = '#c9a84c';
    ctx.fillRect(x + 17, y + 24, 6, 12);
    ctx.fillRect(x + 51, y + 24, 6, 12);
    ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 24, y + 30); ctx.lineTo(x + 50, y + 30); ctx.stroke();
    ctx.lineWidth = 1;
  } else {
    ctx.strokeStyle = '#141a28'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 18, y + 30); ctx.lineTo(x + 28, y + 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 46, y + 30); ctx.lineTo(x + 56, y + 30); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = '#ffb3ab';
    ctx.font = 'bold 9px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('FUSE MISSING', x + w / 2, y + 64);
  }
  // Warning triangle + status lamp.
  ctx.fillStyle = '#e8c33c';
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 84); ctx.lineTo(x + 27, y + 68); ctx.lineTo(x + 36, y + 84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241a10';
  ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('!', x + 27, y + 82);
  const lamp = state.powerOn ? '#51ff8a' : (Math.sin(now / 500) > 0.4 ? '#ff5a4a' : '#7c2a20');
  ctx.fillStyle = lamp;
  ctx.shadowColor = lamp; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(x + 54, y + 76, 5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

function paintCabinet(ctx, state) {
  const x = 1116, y = 316, w = 130, h = 246;
  const open = state.anim.cabinet || 0;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + 10, y + 14, w, h);
  const wood = ctx.createLinearGradient(x, 0, x + w, 0);
  wood.addColorStop(0, '#3a2817'); wood.addColorStop(0.55, '#4f371e'); wood.addColorStop(1, '#2e1f10');
  ctx.fillStyle = wood;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#5a4023';
  ctx.fillRect(x - 5, y - 10, w + 10, 14); // cornice
  // Interior, revealed as the left door swings.
  ctx.fillStyle = open > 0.1 ? '#241708' : '#140d06';
  ctx.fillRect(x + 8, y + 10, w - 16, h - 20);
  for (let i = 0; i < 3; i++) {
    const sy = y + 66 + i * 62;
    ctx.fillStyle = '#33220f';
    ctx.fillRect(x + 10, sy, w - 20, 6);
  }
  // Jars and boxes on the shelves.
  ctx.fillStyle = 'rgba(150,180,200,0.5)';
  rr(ctx, x + 88, y + 30, 20, 34, 5); ctx.fill();
  rr(ctx, x + 66, y + 38, 16, 26, 5); ctx.fill();
  ctx.fillStyle = '#5a4630';
  ctx.fillRect(x + 76, y + 96, 38, 30);
  ctx.fillRect(x + 84, y + 158, 30, 26);
  if (!state.cabinetLooted && open > 0.3) {
    // The fuse and note wait on the middle shelf, catching the light.
    ctx.save();
    ctx.shadowColor = 'rgba(255,217,112,0.9)'; ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(205,232,255,0.95)';
    rr(ctx, x + 24, y + 108, 34, 13, 6); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#efe3c2';
    ctx.save();
    ctx.translate(x + 38, y + 148); ctx.rotate(-0.14);
    ctx.fillRect(-16, -11, 32, 22);
    ctx.restore();
  }
  // Right door stays shut; left door swings open.
  ctx.fillStyle = wood;
  ctx.fillRect(x + w / 2, y + 6, w / 2 - 6, h - 12);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
  ctx.strokeRect(x + w / 2 + 9, y + 20, w / 2 - 24, h - 40);
  const doorW = (w / 2 - 6) * (1 - open * 0.86);
  ctx.fillStyle = wood;
  ctx.fillRect(x + 6, y + 6, Math.max(4, doorW), h - 12);
  if (open < 0.7) ctx.strokeRect(x + 15, y + 20, Math.max(4, doorW - 18), h - 40);
  ctx.lineWidth = 1;
  // Brass keyhole plate + knobs.
  ctx.fillStyle = '#c9a84c';
  ctx.beginPath(); ctx.arc(x + w / 2 - 12, y + h / 2, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w / 2 + 12, y + h / 2, 5, 0, Math.PI * 2); ctx.fill();
  if (!state.cabinetOpen) {
    ctx.fillStyle = '#241a10';
    ctx.beginPath(); ctx.arc(x + w / 2 - 12, y + h / 2 - 2, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + w / 2 - 13.4, y + h / 2, 2.8, 6);
  }
  // Feet.
  ctx.fillStyle = '#241809';
  ctx.fillRect(x + 8, y + h, 14, 12);
  ctx.fillRect(x + w - 22, y + h, 14, 12);
}

function paintGlobe(ctx) {
  const cx = 830, cy = 446, r = 44;
  ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(cx, cy + r + 6); ctx.lineTo(cx, 548); ctx.stroke();
  ctx.lineWidth = 1;
  poly(ctx, [[cx - 34, 556], [cx + 34, 556], [cx + 24, 544], [cx - 24, 544]], '#3a2a18');
  const sea = ctx.createRadialGradient(cx - 14, cy - 16, 8, cx, cy, r);
  sea.addColorStop(0, '#7d94a8'); sea.addColorStop(1, '#42586e');
  ctx.fillStyle = sea;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a8895a';
  const blobs = [[-20, -18, 17, 12], [8, -26, 20, 13], [16, 2, 15, 19], [-12, 16, 13, 10], [-30, 4, 10, 8]];
  for (const [bx, by, bw, bh] of blobs) {
    ctx.beginPath(); ctx.ellipse(cx + bx, cy + by, bw, bh, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(217,197,138,0.65)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy, r + 5, r + 5, 0.42, Math.PI * 0.55, Math.PI * 1.75); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (const t of [-0.55, 0, 0.55]) {
    ctx.beginPath(); ctx.ellipse(cx, cy + t * r, r * Math.cos(t * 1.1), 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function paintPlant(ctx) {
  const x = 76;
  poly(ctx, [[x - 34, 606], [x + 34, 606], [x + 26, 662], [x - 26, 662]], '#5a3a2a');
  ctx.fillStyle = '#6e4834';
  ctx.fillRect(x - 38, 594, 76, 14);
  const rand = rng(31);
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.9;
    const len = 70 + rand() * 78;
    const ex = x + Math.cos(a) * len;
    const ey = 598 + Math.sin(a) * len;
    ctx.strokeStyle = `rgba(${40 + rand() * 30},${95 + rand() * 45},${55 + rand() * 25},0.9)`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, 598);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.55, 598 + Math.sin(a) * len * 0.75 - 16, ex, ey + 14);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
}

function paintDesk(ctx, state, now) {
  const open = state.anim.drawer || 0;
  // Violet (or dead) lamp glow first, behind the desk dressing.
  if (state.powerOn) {
    const flicker = 0.9 + 0.1 * Math.sin(now / 130);
    const glow = ctx.createRadialGradient(688, 396, 8, 688, 396, 330);
    glow.addColorStop(0, `rgba(196,140,255,${0.34 * flicker})`);
    glow.addColorStop(0.5, 'rgba(150,90,240,0.14)');
    glow.addColorStop(1, 'rgba(150,90,240,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(340, 60, 700, 560);
  }
  // Pedestals + kneehole.
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(340, 486, 150, 126);
  ctx.fillRect(560, 486, 168, 126);
  ctx.fillStyle = '#1a1208';
  ctx.fillRect(490, 486, 70, 126);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
  ctx.strokeRect(354, 500, 122, 44);
  ctx.strokeRect(354, 556, 122, 44);
  ctx.lineWidth = 1;
  ctx.fillStyle = '#c9a84c';
  ctx.beginPath(); ctx.arc(415, 522, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(415, 578, 4.5, 0, Math.PI * 2); ctx.fill();
  // Desktop in perspective.
  const top = ctx.createLinearGradient(0, 448, 0, 492);
  top.addColorStop(0, '#5a4023'); top.addColorStop(1, '#3d2a16');
  poly(ctx, [[322, 490], [356, 448], [716, 448], [742, 490]], top);
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(322, 490, 420, 8);
  // Scattered papers, ink, stacked books, magnifier.
  ctx.save();
  ctx.translate(452, 466); ctx.rotate(-0.06);
  ctx.fillStyle = '#e9dfc4'; ctx.fillRect(-52, -13, 104, 26);
  ctx.strokeStyle = 'rgba(74,66,50,0.7)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-44, -6 + i * 7); ctx.lineTo(30 - i * 9, -6 + i * 7); ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(516, 474); ctx.rotate(0.1);
  ctx.fillStyle = '#dcc794'; ctx.fillRect(-34, -10, 68, 20);
  ctx.restore();
  ctx.fillStyle = '#141a28';
  rr(ctx, 556, 452, 17, 20, 3); ctx.fill();
  ctx.fillStyle = '#c9a84c';
  ctx.fillRect(559, 448, 11, 5);
  const stackCols = ['#6e2f2a', '#2e4a5e', '#71582a'];
  stackCols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(372 + i * 4, 462 - i * 11, 62 - i * 7, 11);
    ctx.fillStyle = 'rgba(217,197,138,0.8)';
    ctx.fillRect(374 + i * 4, 465 - i * 11, 58 - i * 7, 2);
  });
  ctx.strokeStyle = '#c9a84c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(610, 470, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(619, 479); ctx.lineTo(634, 490); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(190,225,255,0.22)';
  ctx.beginPath(); ctx.arc(610, 470, 11, 0, Math.PI * 2); ctx.fill();

  // The coded drawer: front slides down/out as it opens.
  const dx = 560, dy = 500 + open * 34, dw = 156, dh = 66;
  if (open > 0.03) {
    ctx.fillStyle = '#31200f';
    ctx.fillRect(dx, 500, dw, 40 + open * 30);
    ctx.fillStyle = 'rgba(122,42,58,0.55)';
    ctx.fillRect(dx + 8, 506, dw - 16, 26 + open * 26);
    poly(ctx, [[dx, dy], [dx + dw, dy], [dx + dw - 12, 506], [dx + 12, 506]], '#241809');
    if (!state.drawerLooted) {
      ctx.save();
      ctx.shadowColor = 'rgba(255,217,112,0.95)'; ctx.shadowBlur = 15;
      ctx.strokeStyle = '#ffd970'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(dx + 52, dy - 8, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx + 62, dy - 4); ctx.lineTo(dx + 96, dy - 4); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(dx + 86, dy - 4); ctx.lineTo(dx + 86, dy + 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx + 95, dy - 4); ctx.lineTo(dx + 95, dy + 8); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#efe3c2';
      ctx.save();
      ctx.translate(dx + 122, dy - 6); ctx.rotate(0.12);
      ctx.fillRect(-17, -11, 34, 22);
      ctx.restore();
    }
  }
  const drawerWood = ctx.createLinearGradient(0, dy, 0, dy + dh);
  drawerWood.addColorStop(0, '#4f371e'); drawerWood.addColorStop(1, '#33220f');
  ctx.fillStyle = drawerWood;
  ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
  ctx.strokeRect(dx + 9, dy + 9, dw - 18, dh - 18);
  ctx.lineWidth = 1;
  ctx.fillStyle = '#c9a84c';
  rr(ctx, dx + dw / 2 - 26, dy + dh / 2 - 4, 52, 8, 4); ctx.fill();
  // Mini keypad on the drawer front.
  ctx.fillStyle = '#101623';
  rr(ctx, dx + dw - 44, dy + 12, 34, 42, 4); ctx.fill();
  ctx.strokeStyle = '#46598a'; ctx.stroke();
  ctx.fillStyle = state.drawerOpen ? '#51ff8a' : '#ff5a4a';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 7;
  ctx.beginPath(); ctx.arc(dx + dw - 27, dy + 21, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
  ctx.fillText('···', dx + dw - 27, dy + 37);
  ctx.fillStyle = '#33415f';
  for (let rI = 0; rI < 2; rI++) for (let cI = 0; cI < 3; cI++) {
    ctx.beginPath(); ctx.arc(dx + dw - 36 + cI * 9, dy + 44 + rI * 6, 1.9, 0, Math.PI * 2); ctx.fill();
  }

  // Desk lamp: dead until the fuse returns, then violet.
  ctx.fillStyle = '#1c2438';
  ctx.beginPath(); ctx.ellipse(688, 452, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c3a5e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(688, 450); ctx.lineTo(676, 392); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(676, 392); ctx.lineTo(700, 362); ctx.stroke();
  ctx.lineCap = 'butt'; ctx.lineWidth = 1;
  ctx.fillStyle = '#c9a84c';
  ctx.beginPath(); ctx.arc(676, 392, 7, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(706, 360); ctx.rotate(0.5);
  const shade = ctx.createLinearGradient(-30, 0, 30, 0);
  shade.addColorStop(0, '#24365c'); shade.addColorStop(0.5, '#3d5a8a'); shade.addColorStop(1, '#1c2a48');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(-14, -22); ctx.lineTo(14, -22); ctx.lineTo(32, 18); ctx.lineTo(-32, 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = state.powerOn ? '#e6ccff' : '#5a6478';
  if (state.powerOn) { ctx.shadowColor = '#c48cff'; ctx.shadowBlur = 26; }
  ctx.beginPath(); ctx.ellipse(0, 18, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (state.powerOn) {
    const beam = ctx.createLinearGradient(706, 380, 682, 500);
    beam.addColorStop(0, 'rgba(205,160,255,0.30)');
    beam.addColorStop(1, 'rgba(205,160,255,0)');
    poly(ctx, [[682, 376], [732, 392], [760, 500], [600, 500]], beam);
  }
}

// Dust motes drifting in the moonlight.
const MOTES = Array.from({ length: 46 }, (_, i) => ({
  x: 380 + ((i * 173) % 560), y: 90 + ((i * 131) % 480),
  r: 0.8 + (i % 4) * 0.5, sp: 0.008 + (i % 5) * 0.004, ph: i * 1.7,
}));

function paintAtmosphere(ctx, state, now) {
  ctx.fillStyle = 'rgba(220,232,255,0.5)';
  for (const m of MOTES) {
    const x = m.x + Math.sin(now * m.sp / 10 + m.ph) * 14;
    const y = m.y + Math.cos(now * m.sp / 13 + m.ph) * 10;
    ctx.globalAlpha = 0.16 + 0.14 * Math.sin(now / 900 + m.ph);
    ctx.beginPath(); ctx.arc(x, y, m.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Vignette: the corners of the room fall away into dark.
  const v = ctx.createRadialGradient(640, 330, 330, 640, 340, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(2,4,10,0.62)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

// Small diamond markers invite a first look at each interactive thing.
function paintMarkers(ctx, state, now) {
  for (const h of HOTSPOTS) {
    if (state.examined.has(h.id)) continue;
    if (h.id === 'desk' || h.id === 'rug') continue;
    const x = h.x + h.w - 8, y = h.y + 10;
    const pulse = 0.45 + 0.35 * Math.sin(now / 380 + h.x);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = `rgba(255,217,112,${pulse})`;
    ctx.shadowColor = 'rgba(255,217,112,0.8)'; ctx.shadowBlur = 8;
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
}

function paintHover(ctx, state) {
  const h = HOTSPOTS.find(x => x.id === state.hover);
  if (!h) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,112,0.95)';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(255,217,112,0.75)';
  ctx.shadowBlur = 13;
  rr(ctx, h.x + 2, h.y + 2, h.w - 4, h.h - 4, 10);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,217,112,0.07)';
  ctx.fill();
  ctx.restore();
}

// Main entry: paint one frame for the given state at time `now`.
export function paintRoom(ctx, state, now) {
  ctx.clearRect(0, 0, W, H);
  paintShell(ctx);
  paintRug(ctx);
  paintWindow(ctx, now);
  paintBookshelf(ctx);
  paintCalendar(ctx);
  paintPainting(ctx, state, now);
  paintClock(ctx);
  paintDoor(ctx, state, now);
  paintFuseBox(ctx, state, now);
  paintCabinet(ctx, state);
  paintGlobe(ctx);
  paintPlant(ctx);

  // The desk (and its drawer) can rattle when locked.
  const dx = shakeOffset(state, 'drawer', now) + shakeOffset(state, 'desk', now);
  ctx.save(); ctx.translate(dx, 0);
  paintDesk(ctx, state, now);
  ctx.restore();

  paintAtmosphere(ctx, state, now);
  paintMarkers(ctx, state, now);
  paintHover(ctx, state);
}
