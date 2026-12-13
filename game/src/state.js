// state.js — the one mutable game state (G), saving, and the economy:
// coins, XP, creel, catch log, field guide and achievements.

import { ACHIEVEMENTS, BAITS, DAY_PHASES, FISH, RODS, SPOTS, WEATHERS, fishById, rarityOf } from './data.js';

const SAVE_KEY = 'lanternlight-angler-v1';

export const G = {
  // Progression
  coins: 40,
  xp: 0,
  level: 1,
  spot: 0,
  unlockedSpots: [true, false, false, false],
  rod: 0,
  ownedRods: [true, false, false, false, false],
  bait: 0,
  ownedBaits: [true, false, false, false, false],
  // World clock: hours 0-24, advances while you fish.
  hour: 17.4,
  day: 1,
  weather: 0,
  weatherTimer: 90,
  // Catch records
  creel: [], // {fishId, size, price} waiting to be sold
  log: [], // newest first, display strings with metadata
  dex: {}, // fishId -> {count, best}
  achievements: {}, // id -> true once paid
  stats: {
    caught: 0, earned: 0, biggest: 0, bestRarity: -1, species: 0,
    streak: 0, bestStreak: 0, nightCaught: 0, casts: 0, escaped: 0,
  },
  // Live fishing machine (not saved)
  phase: 'idle', // idle | charging | flying | waiting | bite | reeling | caught | escaped
  power: 0,
  powerDir: 1,
  bobber: { x: 0, y: 0, vx: 0, vy: 0, zone: 1, dip: 0 },
  waitTimer: 0,
  nibbleTimer: 0,
  biteTimer: 0,
  hooked: null, // {fish, size, price, distance, stamina, tension, surge, surgeTimer, angle}
  lastCatch: null,
  message: 'Hold SPACE or press and hold to charge your cast.',
  messageKind: 'info',
  toast: null, // {text, until}
  time: 0,
};

export const rod = () => RODS[G.rod];
export const bait = () => BAITS[G.bait];
export const spot = () => SPOTS[G.spot];
export const weather = () => WEATHERS[G.weather];

export function phaseOfDay(hour = G.hour) {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}
export const dayPhase = () => phaseOfDay();

export function setMessage(text, kind = 'info') {
  G.message = text;
  G.messageKind = kind;
}

export function toast(text) {
  G.toast = { text, until: G.time + 3.2 };
}

export function xpForLevel(level) {
  return 60 + (level - 1) * 45;
}

// Price of one fish: base scaled by rarity, size within its range, and a
// small premium for a specimen near the top of that range.
export function priceOf(fish, size) {
  const [lo, hi] = fish.size;
  const t = hi > lo ? (size - lo) / (hi - lo) : 0.5;
  const raw = fish.base * rarityOf(fish).priceMul * (0.55 + t * 0.9);
  return Math.max(1, Math.round(raw));
}

export function creelValue() {
  return G.creel.reduce((sum, item) => sum + item.price, 0);
}

// Record a landed fish: creel, log, dex, stats, XP, achievements.
// Returns {isNew, levelUps, unlocked} for the catch card and toasts.
export function recordCatch(fish, size) {
  const price = priceOf(fish, size);
  G.creel.push({ fishId: fish.id, size, price });
  const entry = G.dex[fish.id] || { count: 0, best: 0 };
  const isNew = entry.count === 0;
  entry.count += 1;
  entry.best = Math.max(entry.best, size);
  G.dex[fish.id] = entry;

  const s = G.stats;
  s.caught += 1;
  s.biggest = Math.max(s.biggest, size);
  s.bestRarity = Math.max(s.bestRarity, fish.rarity);
  s.species = Object.keys(G.dex).length;
  s.streak += 1;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
  if (dayPhase() === 'night') s.nightCaught += 1;

  G.log.unshift({
    fishId: fish.id, size, price, isNew,
    when: `Day ${G.day} · ${formatHour(G.hour)}`,
    spot: spot().name,
  });
  if (G.log.length > 40) G.log.length = 40;

  const gained = 8 + fish.rarity * 9 + Math.round(size / 12);
  G.xp += gained;
  let levelUps = 0;
  while (G.xp >= xpForLevel(G.level)) {
    G.xp -= xpForLevel(G.level);
    G.level += 1;
    levelUps += 1;
  }
  const unlocked = checkAchievements();
  saveGame();
  return { price, isNew, levelUps, unlocked, xp: gained };
}

export function recordEscape() {
  G.stats.escaped += 1;
  G.stats.streak = 0;
  saveGame();
}

// Sell the whole creel; returns coins earned (0 when empty).
export function sellCreel() {
  const value = creelValue();
  if (value <= 0) return 0;
  G.creel = [];
  G.coins += value;
  G.stats.earned += value;
  checkAchievements();
  saveGame();
  return value;
}

export function checkAchievements() {
  const unlocked = [];
  for (const ach of ACHIEVEMENTS) {
    if (!G.achievements[ach.id] && ach.test(G.stats)) {
      G.achievements[ach.id] = true;
      G.coins += ach.reward;
      unlocked.push(ach);
    }
  }
  return unlocked;
}

// ---- persistence -----------------------------------------------------------

export function saveGame() {
  try {
    const { phase, bobber, hooked, lastCatch, toast: _t, time, ...keep } = G;
    localStorage.setItem(SAVE_KEY, JSON.stringify(keep));
  } catch {
    // Private mode / file:// quotas: the game simply runs unsaved.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    for (const key of Object.keys(saved)) {
      if (key in G && typeof saved[key] !== 'function') G[key] = saved[key];
    }
    G.phase = 'idle';
    G.hooked = null;
    return true;
  } catch {
    return false;
  }
}

export function resetGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  location.reload();
}

// ---- small helpers ---------------------------------------------------------

export function formatHour(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dexProgress() {
  return `${Object.keys(G.dex).length} / ${FISH.length} species`;
}

export function logLine(entry) {
  const fish = fishById(entry.fishId);
  return `${fish ? fish.name : entry.fishId} · ${entry.size} cm · ${entry.price} coins`;
}

export { DAY_PHASES };
