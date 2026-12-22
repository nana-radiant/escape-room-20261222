// ui.js — DOM overlays around the painted room: inventory bar with drawn
// item icons, toast messages, examine close-ups, the keypad, and the title
// and ending panels. Game rules live in main.js; this file only presents.

import { ITEMS, formatTime, ratingFor } from './state.js';

// Hand-drawn item icons (inline SVG, no emoji, no image files).
const ICONS = {
  brassKey: `<svg viewBox="0 0 48 48"><circle cx="15" cy="24" r="9" fill="none" stroke="#ffd970" stroke-width="5"/>
    <path d="M23 24 H42 M35 24 v8 M42 24 v10" stroke="#ffd970" stroke-width="5" stroke-linecap="round" fill="none"/>
    <circle cx="15" cy="24" r="2.6" fill="#8a6d2f"/></svg>`,
  tornNote: `<svg viewBox="0 0 48 48"><path d="M12 6 h18 l8 8 v28 H12 Z" fill="#efe3c2"/>
    <path d="M30 6 v8 h8" fill="#d8c491"/>
    <path d="M17 22 h16 M17 29 h13 M17 36 h9" stroke="#7a6a44" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M12 42 l6-5 5 5 6-5 5 5" fill="none" stroke="#b39b5e" stroke-width="2"/></svg>`,
  fuse: `<svg viewBox="0 0 48 48"><rect x="6" y="18" width="8" height="12" rx="2" fill="#c9a84c"/>
    <rect x="34" y="18" width="8" height="12" rx="2" fill="#c9a84c"/>
    <rect x="14" y="16" width="20" height="16" rx="7" fill="rgba(190,225,255,0.75)" stroke="#9fc4e8" stroke-width="1.6"/>
    <path d="M15 24 h18" stroke="#ff9a3c" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M20 20 l3 8 M28 20 l-3 8" stroke="#ffd970" stroke-width="1.6"/></svg>`,
  archivistNote: `<svg viewBox="0 0 48 48"><rect x="11" y="5" width="26" height="38" rx="2" fill="#f0e6ff"/>
    <path d="M16 15 h16 M16 22 h16 M16 29 h10" stroke="#7a4fd0" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="31" cy="36" r="5" fill="#8a2a3a"/><path d="M28.5 36 h5" stroke="#e8a8b0" stroke-width="1.6"/></svg>`,
};

const SHORT_NAMES = { brassKey: 'Brass key', tornNote: 'Torn note', fuse: 'Glass fuse', archivistNote: "Mara's note" };
const $ = id => document.getElementById(id);
let toastTimer = null;

export function showToast(text, ms = 4200) {
  const toast = $('toast');
  toast.textContent = text;
  toast.hidden = false;
  toast.classList.remove('show');
  void toast.offsetWidth; // restart the rise animation
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, ms);
}

export function hideToast() { $('toast').hidden = true; }

export function renderInventory(state, onSelect, popItem = null) {
  const bar = $('inventory');
  bar.innerHTML = '';
  const slots = Math.max(5, state.inventory.length);
  for (let i = 0; i < slots; i++) {
    const id = state.inventory[i];
    const slot = document.createElement('div');
    slot.className = 'slot' + (id ? '' : ' empty')
      + (id && state.selected === id ? ' selected' : '')
      + (id && id === popItem ? ' pop' : '');
    if (id) {
      slot.innerHTML = `${ICONS[id]}<div class="slotName">${SHORT_NAMES[id]}</div>`;
      slot.title = `${ITEMS[id].name} — click to select, double-click to examine (key ${i + 1})`;
      slot.addEventListener('click', () => onSelect(id, false));
      slot.addEventListener('dblclick', () => onSelect(id, true));
    }
    bar.appendChild(slot);
  }
}

export function renderStats(state) {
  const end = state.finishedAt || Date.now();
  $('timer').textContent = state.startedAt ? formatTime(end - state.startedAt) : '00:00';
  $('clicks').textContent = `${state.clicks} clicks`;
}

export function setObjective(text) { $('objective').textContent = text; }
export function pulseHint(on) { $('hintBtn').classList.toggle('pulse', on); }

// ---- modal close-ups ------------------------------------------------------

let modalCleanup = null;

export function closeModal() {
  $('modalWrap').hidden = true;
  $('modal').innerHTML = '';
  if (modalCleanup) { modalCleanup(); modalCleanup = null; }
}

export function modalOpen() { return !$('modalWrap').hidden; }

// Generic examine panel. `bodyHtml` is authored in main.js (no user input).
export function showExamine(title, bodyHtml) {
  const modal = $('modal');
  modal.innerHTML = `<h2>${title}</h2>${bodyHtml}
    <div class="row"><button type="button" id="modalClose">Step back (Esc)</button></div>`;
  $('modalWrap').hidden = false;
  $('modalClose').addEventListener('click', closeModal);
  $('modalClose').focus();
}

// Keypad close-up. Calls onSubmit(code) -> true if accepted; the panel
// shakes and clears itself on a wrong code, glows green on the right one.
export function showKeypad({ title, intro, length, onSubmit, onKey, initial = '' }) {
  const modal = $('modal');
  let entered = initial.slice(0, length);
  modal.innerHTML = `
    <h2>${title}</h2><p>${intro}</p>
    <div class="keypadDisplay" id="kpDisplay"></div>
    <div class="keyGrid" id="kpGrid"></div>
    <div class="row"><button type="button" id="modalClose">Step back (Esc)</button></div>`;
  $('modalWrap').hidden = false;
  const display = $('kpDisplay');
  const grid = $('kpGrid');

  function render(cls = '') {
    display.className = 'keypadDisplay' + (cls ? ' ' + cls : '');
    display.textContent = entered.padEnd(length, '·');
  }
  function press(key) {
    if (key === 'C') {
      entered = '';
      onKey('clear');
      render();
      return;
    }
    if (entered.length >= length) return;
    entered += key;
    onKey(key);
    render();
    if (entered.length === length) {
      const code = entered;
      setTimeout(() => {
        if (onSubmit(code)) {
          render('good');
          setTimeout(closeModal, 650);
        } else {
          render('bad');
          setTimeout(() => { entered = ''; render(); }, 620);
        }
      }, 180);
    }
  }
  for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = key;
    btn.addEventListener('click', () => {
      if (key === '⌫') { entered = entered.slice(0, -1); onKey('clear'); render(); }
      else press(key);
    });
    grid.appendChild(btn);
  }
  $('modalClose').addEventListener('click', closeModal);

  const onKeyDown = e => {
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') { entered = entered.slice(0, -1); render(); }
    else if (e.key === 'Escape') closeModal();
  };
  window.addEventListener('keydown', onKeyDown);
  modalCleanup = () => window.removeEventListener('keydown', onKeyDown);
  render();
}

// ---- title / ending -------------------------------------------------------

export function showTitle(onStart) {
  const overlay = $('overlay');
  overlay.innerHTML = `
    <div class="panel">
      <div class="kicker">A SINGLE-ROOM ESCAPE</div>
      <h1>The Night Archivist</h1>
      <p>Mara, the night archivist, vanished on the 21st — and tonight the
      archive door has locked <em>you</em> in with her secrets. Rain on the
      glass, a clock that stopped, a portrait that only confesses under
      violet light. Three locks. One room. Everything you need is already here.</p>
      <p class="how">Click objects to examine them · select an inventory item, then click
      where to use it · keys 1–5 select items · H for a hint · Esc steps back</p>
      <button type="button" class="cta" id="startBtn">Begin the night</button>
    </div>`;
  overlay.hidden = false;
  $('startBtn').addEventListener('click', () => { overlay.hidden = true; onStart(); });
  $('startBtn').focus();
}

export function showEnding(state, onAgain) {
  const overlay = $('overlay');
  const time = formatTime(state.finishedAt - state.startedAt);
  overlay.innerHTML = `
    <div class="panel">
      <div class="kicker">THE DOOR SWINGS OPEN</div>
      <h1>You escaped</h1>
      <p>Dawn, rain-washed stone, and behind you the portrait keeps its
      counsel. Somewhere out there, Mara is smiling: the archive only ever
      locks in people who stop reading the room.</p>
      <div class="resultGrid">
        <div><b>${time}</b><span>TIME</span></div>
        <div><b>${state.clicks}</b><span>CLICKS</span></div>
        <div><b>${state.hintsUsed}</b><span>HINTS</span></div>
        <div><b>${ratingFor(state)}</b><span>RATING</span></div>
      </div>
      <button type="button" class="cta" id="againBtn">Play again</button>
    </div>`;
  overlay.hidden = false;
  $('againBtn').addEventListener('click', () => { overlay.hidden = true; onAgain(); });
  $('againBtn').focus();
}

export function hideOverlay() { $('overlay').hidden = true; }
