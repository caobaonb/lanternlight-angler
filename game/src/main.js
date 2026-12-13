// main.js — boots Lanternlight Angler: input, the frame loop, and the
// staged scenes used to take the game's own screenshots (?scene=...).

import { FISH, fishById } from './data.js';
import { G, loadGame, recordCatch, saveGame, setMessage } from './state.js';
import {
  VIEW, dismissCatch, pressEnd, pressStart, setChangeHandler, splash, stepFishing,
} from './fishing.js';
import { drawScene } from './render.js';
import { refreshHeader, refreshPanel, setTab, showCatchCard, wireChrome } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

let holding = false;
let lastPhase = G.phase;
let headerTimer = 0;

function syncUi() {
  refreshPanel();
  showCatchCard();
}
setChangeHandler(syncUi);

// ---- input: hold to charge / reel, release to cast, tap to strike ---------

function pressDown(event) {
  if (event && event.target.closest('button, .panel, header')) return;
  if (holding) return;
  holding = true;
  if (G.phase === 'caught' || G.phase === 'escaped') {
    dismissCatch();
    syncUi();
    return;
  }
  pressStart();
}
function pressUp() {
  if (!holding) return;
  holding = false;
  pressEnd();
}

canvas.addEventListener('pointerdown', pressDown);
window.addEventListener('pointerup', pressUp);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    event.preventDefault();
    if (!event.repeat) pressDown(null);
  }
  const tabs = { Digit1: 'log', Digit2: 'shop', Digit3: 'dex', Digit4: 'quests' };
  if (tabs[event.code]) setTab(tabs[event.code]);
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp') pressUp();
});
window.addEventListener('beforeunload', saveGame);

// ---- frame loop ------------------------------------------------------------

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  stepFishing(dt, holding);
  drawScene(ctx);
  if (G.phase !== lastPhase) {
    lastPhase = G.phase;
    syncUi();
  }
  headerTimer -= dt;
  if (headerTimer <= 0) {
    headerTimer = 0.5;
    refreshHeader();
    if (G.phase === 'caught') showCatchCard();
  }
  requestAnimationFrame(frame);
}

// ---- staged screenshot scenes ----------------------------------------------
// ?scene=reel|shop|catch|dex puts the game into a real, playable state with
// a seeded history, so screenshots show the game itself at its best. Playing
// on from any scene works exactly as normal.

function seedHistory() {
  G.coins = 486;
  G.level = 4;
  G.xp = 72;
  G.day = 3;
  G.unlockedSpots = [true, true, true, false];
  G.ownedRods = [true, true, true, false, false];
  G.rod = 2;
  G.ownedBaits = [true, true, true, false, false];
  G.bait = 2;
  const history = [
    ['sunminnow', 14], ['reedperch', 24], ['pondcarp', 52], ['bluegill', 27],
    ['rivertrout', 44], ['goldenbream', 61], ['moonkoi', 58], ['willowshad', 36],
  ];
  for (const [id, size] of history) recordCatch(fishById(id), size);
  G.creel = G.creel.slice(-4); // the rest already sold
  G.stats.earned = 612;
}

function stageScene(name) {
  seedHistory();
  if (name === 'reel') {
    // Sunset at Moon Lake, an epic fish on the line, tension in the green.
    G.spot = 2;
    G.hour = 18.6;
    G.weather = 0;
    const fish = fishById('sakuratrout');
    G.phase = 'reeling';
    G.hooked = {
      fish, size: 72, distance: 0.42, stamina: 62, maxStamina: 120,
      tension: 63, surge: false, surgeTimer: 99, surgeLeft: 0,
      angle: 1.1, jump: 0.55, fight: 1.9,
    };
    setMessage('Hooked something big! Hold to reel — release when it runs!', 'alert');
    splash(560, VIEW.waterY, 30);
    setTab('log');
  } else if (name === 'shop') {
    G.spot = 0;
    G.hour = 10.4;
    G.weather = 0;
    G.phase = 'waiting';
    G.bobber.x = 618;
    G.bobber.y = VIEW.waterY;
    G.bobber.zone = 1;
    G.waitTimer = 999;
    G.nibbleTimer = 999;
    setMessage('Bobber down in mid water. Wait for the real bite — ignore nibbles!');
    setTab('shop');
  } else if (name === 'catch') {
    G.spot = 2;
    G.hour = 21.8;
    G.weather = 1;
    const fish = fishById('auroracarp');
    const result = recordCatch(fish, 118);
    G.lastCatch = { fish, size: 118, ...result };
    G.phase = 'caught';
    setMessage(`Landed a ${fish.name} — 118 cm, worth ${result.price} coins.`, 'good');
    setTab('log');
  } else if (name === 'dex') {
    G.spot = 1;
    G.hour = 7.1;
    G.weather = 2;
    for (const fish of FISH.slice(0, 15)) {
      if (!G.dex[fish.id]) G.dex[fish.id] = { count: 2, best: fish.size[1] - 4 };
    }
    G.stats.species = Object.keys(G.dex).length;
    G.phase = 'waiting';
    G.bobber.x = 690;
    G.bobber.y = VIEW.waterY;
    G.bobber.zone = 2;
    G.waitTimer = 999;
    G.nibbleTimer = 999;
    setMessage('Rain on the river — rare fish bite in weather like this.');
    setTab('dex');
  }
  syncUi();
}

// ---- boot ------------------------------------------------------------------

const scene = new URLSearchParams(location.search).get('scene');
if (scene) {
  stageScene(scene);
} else {
  loadGame();
  setMessage('Hold SPACE or press and hold to charge your cast. Farther = deeper fish.');
  syncUi();
}
wireChrome();
requestAnimationFrame(frame);
