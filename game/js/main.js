// main.js — game rules and wiring: what each hotspot does, how items answer
// locks, the clue chain, hints, keyboard, and the animation loop.
// Painting is room.js, presentation ui.js, sound audio.js, state state.js.

import { createState, stageOf, OBJECTIVES, HINTS, CODES, PORTRAIT_DIGITS, ITEMS } from './state.js';
import { paintRoom, hotspotAt, HOTSPOTS, W, H } from './room.js';
import * as ui from './ui.js';
import { sfx, startAmbience, setMuted, isMuted } from './audio.js';
import { shotSetup } from './shots.js';

const canvas = document.getElementById('room');
const ctx = canvas.getContext('2d');
const tooltip = document.getElementById('tooltip');

let state = createState();
let playing = false;
let stallNudgedFor = null;

// ---------------------------------------------------------------- helpers

function progress() {
  state.lastProgressAt = Date.now();
  state.hintLevel = 0;
  stallNudgedFor = null;
  ui.pulseHint(false);
  ui.setObjective(OBJECTIVES[stageOf(state)]);
}

function give(itemId) {
  if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
  ui.renderInventory(state, onSelectItem, itemId);
}

function locked(id, message) {
  state.shake[id] = Date.now();
  sfx.locked();
  ui.showToast(message);
}

function examine(id) {
  state.examined.add(id);
  sfx.click();
  const show = (title, body) => ui.showExamine(title, body);
  switch (id) {
    case 'clock':
      show('The stopped clock', `
        <p>Brass hands, a painted moon, and silence. The clock stopped the
        night Mara vanished — the hands have not moved since.</p>
        <div class="big">7 : 42</div>
        <p class="clue">Seven forty-two. A time worth remembering.</p>`);
      break;
    case 'books': {
      const titles = ['On Locks', 'Violet Light', 'The Moth Index', 'Dust & Ink',
        'Stopped Clocks', 'Archive Rules', 'Rain Gardens', 'Keys of Brass'];
      const cols = ['#6e2f2a', '#5a3350', '#71582a', '#2e4a5e', '#7a4632', '#3c5a3a', '#31456e', '#66502e'];
      const spines = titles.map((t, i) =>
        `<div class="spine" style="background:${cols[i]};height:${118 + (i % 3) * 14}px">${t}</div>`).join('');
      show('The bookshelf', `
        <div class="spines">${spines}</div>
        <p>Catalogues, lock lore, a whole shelf of moths. A ribbon marks
        <em>Stopped Clocks</em>, and in Mara’s hand, on the flyleaf:
        “The room remembers what the clock saw.”</p>`);
      break;
    }
    case 'calendar': {
      let cells = '';
      for (let d = 1; d <= 31; d++) {
        cells += `<div class="${d === 21 ? 'circled' : ''}">${d}</div>`;
      }
      show('December', `
        <div class="calGrid">${cells}</div>
        <p>The 21st is circled twice in red ink. Beneath it, small and neat:
        “M. — last shift. Lock up after me.”</p>`);
      break;
    }
    case 'window':
      show('The rainy window', `
        <p>Rain stitches the glass; rooftops and one lit window swim far
        below. The latch is painted shut — Mara never trusted it either.</p>
        <p class="clue">No way out here. The door, then.</p>`);
      break;
    case 'painting':
      if (state.powerOn) {
        state.portraitSeen = true;
        progress();
        const rows = PORTRAIT_DIGITS
          .map(d => `<div class="big" style="font-size:24px">${d.numeral} &nbsp;=&nbsp; ${d.digit}</div>`)
          .join('');
        show('The portrait, confessing', `
          <p>Under the violet lamp, four digits burn in the corners of the
          canvas, each with its roman numeral:</p>${rows}
          <p class="clue">Mara’s note gives the order to read them in.</p>`);
      } else {
        show('The tilted portrait', `
          <p>Mara herself, in profile, watching a painted moon. The canvas
          hangs crooked. In each corner, faint scratches — as if something
          were written there in ink that daylight cannot see.</p>
          <p class="clue">“Do not trust the portrait by daylight.”</p>`);
      }
      break;
    case 'desk':
      show('The reading desk', `
        <p>Catalogue cards, an ink bottle, a magnifier. On top, a requisition
        slip in Mara’s hand: “One glass fuse, urgent. The dark is getting
        ideas.” It was never filled.</p>`);
      break;
    case 'lamp':
      show('The desk lamp', state.powerOn ? `
        <p>The bulb burns violet, and the whole room leans toward it.
        Whatever Mara hid, she hid it for this light.</p>`
        : `
        <p>A brass lamp with an odd violet bulb. The switch clicks, but the
        room’s power is dead — the fuse box by the door hangs open and empty.</p>`);
      break;
    case 'globe':
      show('The old globe', `
        <p>It spins with a soft wooden sigh. Someone has pasted a tiny paper
        moth over the ocean, exactly where no moth should be.</p>`);
      break;
    case 'plant':
      show('The forgotten fern', `
        <p>Still green, against all odds. The soil is damp. Someone has been
        watering it — recently, and in the dark.</p>`);
      break;
    case 'rug':
      show('The worn rug', `
        <p>A faded pattern of moths and diamonds. Beneath the corner, only
        floorboards and a pale outline in the dust where a key once lay.</p>`);
      break;
    case 'fusebox':
      show('The fuse box', state.fuseInstalled ? `
        <p>The glass fuse sits snug, its filament glowing. The archive hums
        again, low and pleased with itself.</p>`
        : `
        <p>Grey steel, a warning triangle, and an empty slot where the fuse
        should be. The status lamp blinks red, patient as a heartbeat.</p>
        <p class="clue">It wants its fuse back.</p>`);
      break;
    case 'cabinet':
      if (!state.cabinetOpen) {
        locked('cabinet', 'Locked. The keyhole plate is stamped with a moth — like the bow of a certain key.');
      } else {
        show('The tall cabinet', `
          <p>Jars, boxes, spare catalogue cards. The middle shelf is empty
          now, except for a ring in the dust where the fuse lay.</p>`);
      }
      break;
    case 'drawer':
      if (state.drawerOpen) {
        show('The desk drawer', `
          <p>Velvet lining, a moth pressed into the pile. Whatever Mara kept
          here, you are carrying it now.</p>`);
      }
      break;
    case 'door':
      break; // handled by the keypad
    default:
      break;
  }
}

function readItem(itemId) {
  sfx.paper();
  if (itemId === 'tornNote') {
    ui.showExamine('Torn note', `
      <div class="notePaper"><p>“…the cabinet keeps what the dark needs.
      Brass answers brass. Do not trust the portrait by daylight.”</p>
      <p style="text-align:right">— M.</p></div>
      <p>The other half of the page is gone.</p>`);
  } else if (itemId === 'archivistNote') {
    ui.showExamine("The archivist's note", `
      <div class="notePaper"><p>“When the lamp burns violet, the portrait
      confesses. Read her years in the order she painted them:
      <b>III, I, IV, II</b>. The door will believe you.”</p>
      <p style="text-align:right">— Mara</p></div>`);
  } else {
    ui.showExamine(ITEMS[itemId].name, `<p>${ITEMS[itemId].blurb}</p>`);
  }
}

// ---------------------------------------------------------------- keypads

function openDrawerKeypad() {
  sfx.click();
  ui.showKeypad({
    title: 'Desk drawer — coded lock',
    intro: 'Three digits. The little display waits, green and patient. ' +
      'Somewhere in this room, the code is hiding in plain sight.',
    length: 3,
    onKey: k => (k === 'clear' ? sfx.clear() : sfx.beep(k)),
    onSubmit: code => {
      if (code !== CODES.drawer) {
        sfx.wrong();
        setTimeout(() => ui.showToast('The lock buzzes, unimpressed. Three digits — think about what stopped.'), 700);
        return false;
      }
      state.drawerOpen = true;
      sfx.unlock();
      setTimeout(() => {
        sfx.drawer();
        if (!state.drawerLooted) {
          state.drawerLooted = true;
          give('brassKey');
          give('tornNote');
          sfx.pickup();
          ui.showToast('The drawer slides open: a brass key and a torn note. (Click the note below to read it.)', 6000);
        }
        progress();
      }, 700);
      return true;
    },
  });
}

function openDoorKeypad(initial = '') {
  sfx.click();
  ui.showKeypad({
    title: 'Archive door — keypad',
    intro: 'Four digits between you and the dawn. The portrait confessed ' +
      'them; Mara’s note says in what order they speak.',
    length: 4,
    initial,
    onKey: k => (k === 'clear' ? sfx.clear() : sfx.beep(k)),
    onSubmit: code => {
      if (code !== CODES.door) {
        sfx.wrong();
        setTimeout(() => ui.showToast('A flat buzz. The door stays shut — check the portrait digits and Mara’s order.'), 700);
        return false;
      }
      state.doorOpen = true;
      sfx.unlock();
      setTimeout(escape, 800);
      return true;
    },
  });
}

function escape() {
  state.escaped = true;
  state.finishedAt = Date.now();
  playing = false;
  progress();
  sfx.door();
  ui.hideToast();
  setTimeout(() => ui.showEnding(state, restart), 900);
}

// ---------------------------------------------------------------- actions

function useItemOn(itemId, hotspotId) {
  if (itemId === 'brassKey' && hotspotId === 'cabinet' && !state.cabinetOpen) {
    state.cabinetOpen = true;
    state.selected = null;
    sfx.keyTurn();
    setTimeout(() => sfx.cabinet(), 320);
    ui.renderInventory(state, onSelectItem);
    setTimeout(() => {
      if (!state.cabinetLooted) {
        state.cabinetLooted = true;
        give('fuse');
        give('archivistNote');
        sfx.pickup();
        ui.showToast('Brass answers brass. Inside: a glass fuse and Mara’s note in violet ink.', 6000);
      }
      progress();
    }, 650);
    return true;
  }
  if (itemId === 'fuse' && hotspotId === 'fusebox' && !state.fuseInstalled) {
    state.fuseInstalled = true;
    state.powerOn = true;
    state.inventory = state.inventory.filter(i => i !== 'fuse');
    state.selected = null;
    sfx.fuse();
    ui.renderInventory(state, onSelectItem);
    ui.showToast('The fuse seats with a click. Somewhere, a hum — and the desk lamp blooms violet.', 6000);
    progress();
    return true;
  }
  if (itemId === 'tornNote' || itemId === 'archivistNote') {
    readItem(itemId);
    return true;
  }
  return false;
}

function onHotspot(id) {
  if (!playing || state.escaped) return;
  state.clicks += 1;
  ui.renderStats(state);
  startAmbience();

  if (state.selected) {
    const item = state.selected;
    if (useItemOn(item, id)) return;
    // Wrong pairing: say so, keep the item selected for another try.
    const label = HOTSPOTS.find(h => h.id === id)?.label || id;
    locked(id, `The ${ITEMS[item].name.toLowerCase()} does nothing for the ${label.toLowerCase()}.`);
    return;
  }

  switch (id) {
    case 'drawer':
      if (!state.drawerOpen) openDrawerKeypad();
      else examine(id);
      break;
    case 'door':
      if (!state.doorOpen) openDoorKeypad();
      break;
    case 'cabinet':
      if (!state.cabinetOpen) {
        state.examined.add(id);
        locked('cabinet', 'Locked fast. The keyhole is stamped with a moth — you need its brass twin.');
      } else examine(id);
      break;
    case 'fusebox':
      examine(id);
      break;
    default:
      examine(id);
      break;
  }
}

function onSelectItem(itemId, examineIt) {
  startAmbience();
  if (examineIt || state.selected === itemId) {
    readItem(itemId);
    return;
  }
  state.selected = itemId;
  sfx.click();
  ui.renderInventory(state, onSelectItem);
  ui.showToast(`${ITEMS[itemId].name} selected — now click where to use it. Click it again to examine.`, 3200);
}

// ---------------------------------------------------------------- hints

function giveHint() {
  if (!playing || state.escaped) return;
  const stage = stageOf(state);
  const list = HINTS[stage];
  const text = list[Math.min(state.hintLevel, list.length - 1)];
  state.hintLevel += 1;
  state.hintsUsed += 1;
  state.lastProgressAt = Date.now();
  ui.pulseHint(false);
  sfx.paper();
  ui.showToast(`Hint: ${text}`, 7000);
}

// ---------------------------------------------------------------- lifecycle

function begin() {
  playing = true;
  state.startedAt = Date.now();
  state.lastProgressAt = Date.now();
  startAmbience();
  sfx.click();
  progress();
  ui.showToast('The door clicks shut behind you. Three locks, one room — start by looking closely.', 5500);
}

function restart() {
  state = createState();
  ui.closeModal();
  ui.hideOverlay();
  ui.renderInventory(state, onSelectItem);
  ui.renderStats(state);
  begin();
}

// ---------------------------------------------------------------- input

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
    px: event.clientX - rect.left,
    py: event.clientY - rect.top,
  };
}

canvas.addEventListener('mousemove', event => {
  const pos = canvasPos(event);
  const hot = playing && !ui.modalOpen() ? hotspotAt(pos.x, pos.y) : null;
  state.hover = hot ? hot.id : null;
  if (hot) {
    tooltip.hidden = false;
    tooltip.textContent = state.selected
      ? `Use ${ITEMS[state.selected].name} on ${hot.label}`
      : hot.label;
    tooltip.style.left = `${pos.px}px`;
    tooltip.style.top = `${pos.py}px`;
  } else {
    tooltip.hidden = true;
  }
});
canvas.addEventListener('mouseleave', () => {
  state.hover = null;
  tooltip.hidden = true;
});
canvas.addEventListener('click', event => {
  const pos = canvasPos(event);
  const hot = hotspotAt(pos.x, pos.y);
  if (hot) onHotspot(hot.id);
  else if (playing) {
    state.clicks += 1;
    ui.renderStats(state);
    sfx.click();
  }
});

document.getElementById('hintBtn').addEventListener('click', giveHint);
document.getElementById('restartBtn').addEventListener('click', () => {
  if (playing || state.escaped) restart();
});
document.getElementById('muteBtn').addEventListener('click', event => {
  const muted = setMuted(!isMuted());
  event.target.textContent = muted ? 'Sound off' : 'Sound on';
});
document.getElementById('modalWrap').addEventListener('click', event => {
  if (event.target.id === 'modalWrap') ui.closeModal();
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape') ui.closeModal();
  else if (event.key.toLowerCase() === 'h') giveHint();
  else if (/^[1-5]$/.test(event.key)) {
    const item = state.inventory[Number(event.key) - 1];
    if (item && playing) onSelectItem(item, false);
  }
});

// ---------------------------------------------------------------- loop

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const targets = {
    drawer: state.drawerOpen ? 1 : 0,
    cabinet: state.cabinetOpen ? 1 : 0,
    door: state.doorOpen ? 1 : 0,
  };
  for (const key of Object.keys(targets)) {
    const cur = state.anim[key] || 0;
    const diff = targets[key] - cur;
    if (Math.abs(diff) > 0.001) {
      state.anim[key] = cur + Math.sign(diff) * Math.min(Math.abs(diff), dt * 1.6);
    }
  }
  paintRoom(ctx, state, now);
  requestAnimationFrame(frame);
}

// Timer + stall detection: a hint is offered only after a real stall.
setInterval(() => {
  ui.renderStats(state);
  if (!playing || state.escaped) return;
  const stage = stageOf(state);
  if (Date.now() - state.lastProgressAt > 75000 && stallNudgedFor !== stage) {
    stallNudgedFor = stage;
    ui.pulseHint(true);
    ui.showToast('The room is patient, but you need not be — the Hint button is glowing.', 6000);
  }
}, 500);

// ---------------------------------------------------------------- boot

ui.renderInventory(state, onSelectItem);
ui.renderStats(state);
ui.setObjective(OBJECTIVES.drawer);
requestAnimationFrame(frame);

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  const plan = shotSetup(shot, state);
  playing = !plan.title && !plan.ending;
  ui.renderInventory(state, onSelectItem);
  ui.renderStats(state);
  ui.setObjective(OBJECTIVES[stageOf(state)]);
  if (plan.title) ui.showTitle(begin);
  if (plan.toast) ui.showToast(plan.toast, 60000);
  if (plan.openDoorKeypadWith) openDoorKeypad(plan.openDoorKeypadWith);
  if (plan.ending) ui.showEnding(state, restart);
} else {
  ui.showTitle(begin);
}
