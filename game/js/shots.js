// shots.js — deterministic scenes for screenshots (?shot=room|keypad|title|ending).
// Each setup puts the state mid-story so a still frame shows the game at its
// best: locks, clues, inventory and the room all visible at once.

const EXAMINED = ['clock', 'books', 'calendar', 'window', 'painting', 'lamp',
  'globe', 'plant', 'desk', 'rug', 'drawer', 'cabinet'];

function midProgress(state) {
  const now = Date.now();
  state.startedAt = now - 184000; // 3:04 on the clock
  state.clicks = 23;
  state.inventory = ['brassKey', 'tornNote', 'archivistNote'];
  state.selected = 'archivistNote';
  state.drawerOpen = true;
  state.drawerLooted = true;
  state.cabinetOpen = true;
  state.cabinetLooted = true;
  state.fuseInstalled = true;
  state.powerOn = true;
  state.portraitSeen = true;
  state.anim = { drawer: 1, cabinet: 1, door: 0 };
  state.examined = new Set(EXAMINED);
  state.lastProgressAt = now;
}

export function shotSetup(name, state) {
  switch (name) {
    case 'room':
      midProgress(state);
      state.hover = 'door';
      return {
        toast: 'The portrait confesses — I = 8 · II = 3 · III = 6 · IV = 1. Mara’s note gives the reading order.',
      };
    case 'keypad':
      midProgress(state);
      state.clicks = 27;
      return { openDoorKeypadWith: '68' };
    case 'ending': {
      midProgress(state);
      state.doorOpen = true;
      state.escaped = true;
      state.anim.door = 1;
      state.clicks = 31;
      state.hintsUsed = 1;
      state.finishedAt = state.startedAt + 263000; // 4:23
      return { ending: true };
    }
    case 'title':
    default:
      return { title: true };
  }
}
