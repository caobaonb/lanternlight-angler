// fishing.js — the cast → bite → reel state machine.
// Reading the water matters: cast distance picks a zone, the spot, hour and
// weather pick the species pool, nibbles are fakes, and a hooked fish must be
// played — reel while it rests, give line while it runs.

import { FISH, rarityOf } from './data.js';
import { G, bait, dayPhase, recordCatch, recordEscape, rod, setMessage, spot, toast, weather } from './state.js';
import { sfx } from './audio.js';

// Canvas geometry shared with the renderer.
export const VIEW = { w: 880, h: 600, waterY: 348, dockX: 168, rodTip: { x: 238, y: 238 } };

let onChange = () => {};
export function setChangeHandler(fn) { onChange = fn; }
const changed = () => onChange();

// Particles live here so mechanics can splash; the renderer draws them.
export const particles = [];
export function splash(x, y, count = 18, color = '#dff4ff', spread = 90) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * spread,
      vy: -(40 + Math.random() * 130),
      life: 0.5 + Math.random() * 0.5,
      size: 1.5 + Math.random() * 3,
      color,
    });
  }
}
export function sparkle(x, y, count = 14, color = '#ffe9a3') {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    particles.push({
      x, y, vx: Math.cos(a) * (20 + Math.random() * 60), vy: Math.sin(a) * 40 - 30,
      life: 0.7 + Math.random() * 0.6, size: 1.5 + Math.random() * 2.5, color,
    });
  }
}
function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
  }
}

// ---- casting ---------------------------------------------------------------

export function pressStart() {
  if (G.phase === 'idle') {
    G.phase = 'charging';
    G.power = 0;
    G.powerDir = 1;
    setMessage('Charging… release to cast. Farther casts reach deeper fish.');
  } else if (G.phase === 'waiting') {
    // Striking at a nibble scares the fish off.
    scareFish('Too soon! That was only a nibble — the fish bolted.');
  } else if (G.phase === 'bite') {
    hookFish();
  }
  changed();
}

export function pressEnd() {
  if (G.phase === 'charging') castLine();
  changed();
}

function castLine() {
  const power = G.power / 100;
  const reach = 0.25 + power * 0.75 * rod().power;
  const targetX = VIEW.dockX + 90 + reach * (VIEW.w - VIEW.dockX - 150);
  const b = G.bobber;
  b.x = VIEW.rodTip.x;
  b.y = VIEW.rodTip.y;
  const flight = 0.85;
  b.vx = (targetX - b.x) / flight;
  b.vy = (VIEW.waterY - b.y) / flight - 0.5 * 620 * flight;
  b.targetX = targetX;
  b.zone = reach < 0.48 ? 0 : reach < 0.78 ? 1 : 2;
  G.phase = 'flying';
  G.stats.casts += 1;
  sfx.cast();
  setMessage('Cast away…');
}

function landBobber() {
  const b = G.bobber;
  b.y = VIEW.waterY;
  b.dip = 0;
  G.phase = 'waiting';
  const zoneName = ['the shallows', 'mid water', 'the deep'][b.zone];
  setMessage(`Bobber down in ${zoneName}. Wait for the real bite — ignore nibbles!`);
  scheduleBite();
  splash(b.x, VIEW.waterY, 16);
  sfx.splash();
  advanceClock(0.12);
}

function scheduleBite() {
  const speed = bait().bite * weather().biteMul;
  G.waitTimer = (2.2 + Math.random() * 4.5) / speed;
  G.nibbleTimer = 0.8 + Math.random() * 1.6;
}

// ---- choosing the fish -----------------------------------------------------

// Weighted pool for this spot / zone / hour. Bait luck and weather tilt the
// weights toward rarer fish; a fish outside its hours almost never bites.
export function pickFish() {
  const phase = dayPhase();
  const luck = bait().luck * weather().luckMul;
  const pool = [];
  for (const fish of FISH) {
    if (!fish.spots.includes(G.spot)) continue;
    let w = Math.pow(0.42, fish.rarity) * (1 + luck * fish.rarity * 0.55);
    if (fish.zone === G.bobber.zone) w *= 3.2;
    else if (Math.abs(fish.zone - G.bobber.zone) === 1) w *= 0.55;
    else w *= 0.08;
    if (!fish.hours.includes(phase)) w *= 0.12;
    if (weather().id === 'rain' && fish.rarity >= 2) w *= 1.5;
    pool.push({ fish, w });
  }
  let total = pool.reduce((s, p) => s + p.w, 0);
  let roll = Math.random() * total;
  for (const p of pool) {
    roll -= p.w;
    if (roll <= 0) return p.fish;
  }
  return pool[pool.length - 1].fish;
}

function rollSize(fish) {
  const [lo, hi] = fish.size;
  // Skew small: giants are a story, not a schedule.
  const t = Math.pow(Math.random(), 1.6);
  return Math.round(lo + (hi - lo) * t);
}

// ---- bite and hook ---------------------------------------------------------

function startBite() {
  G.phase = 'bite';
  G.biteTimer = 0.85;
  G.bobber.dip = 1;
  splash(G.bobber.x, VIEW.waterY, 26);
  sfx.bite();
  setMessage('BITE! Strike now — SPACE or click!', 'alert');
  changed();
}

function hookFish() {
  const fish = pickFish();
  const size = rollSize(fish);
  const fight = rarityOf(fish).fight * (0.7 + size / Math.max(60, fish.size[1]));
  G.hooked = {
    fish, size,
    distance: 0.45 + G.bobber.zone * 0.22, // 0 = at the dock, 1 = far
    stamina: 55 + fight * 45,
    maxStamina: 55 + fight * 45,
    tension: 34,
    surge: false,
    surgeTimer: 1.6 + Math.random() * 2,
    surgeLeft: 0,
    angle: Math.random() * Math.PI * 2,
    jump: 0,
    fight,
  };
  G.phase = 'reeling';
  sfx.hook();
  setMessage(`Hooked something ${fish.rarity >= 2 ? 'big' : 'lively'}! Hold to reel — release when it runs!`, 'alert');
  changed();
}

function scareFish(text) {
  G.phase = 'idle';
  G.bobber.dip = 0;
  recordEscape();
  sfx.escape();
  setMessage(text, 'bad');
  advanceClock(0.08);
  changed();
}

function loseFish(text) {
  const name = G.hooked ? G.hooked.fish.name : 'fish';
  G.hooked = null;
  G.phase = 'escaped';
  G.escapeTimer = 1.4;
  recordEscape();
  sfx.snap();
  setMessage(text.replace('{fish}', name), 'bad');
  changed();
}

function landFish() {
  const { fish, size } = G.hooked;
  const result = recordCatch(fish, size);
  G.lastCatch = { fish, size, ...result };
  G.hooked = null;
  G.phase = 'caught';
  G.catchTimer = 0;
  splash(VIEW.dockX + 70, VIEW.waterY, 42, '#eaf8ff', 150);
  sparkle(VIEW.dockX + 70, VIEW.waterY - 70, fish.rarity >= 2 ? 30 : 14,
    rarityOf(fish).color);
  sfx.caught(fish.rarity);
  if (result.levelUps > 0) { sfx.levelUp(); toast(`Level ${G.level}! The water respects you now.`); }
  for (const ach of result.unlocked) toast(`Achievement: ${ach.name} (+${ach.reward} coins)`);
  setMessage(`Landed a ${fish.name} — ${size} cm, worth ${result.price} coins.`, 'good');
  advanceClock(0.15);
  changed();
}

export function dismissCatch() {
  if (G.phase === 'caught' || G.phase === 'escaped') {
    G.phase = 'idle';
    setMessage('Hold SPACE or press and hold to charge your cast.');
    changed();
  }
}

// ---- the reel fight --------------------------------------------------------
// Holding reels line in and raises tension; the fish periodically surges,
// which spikes tension fast. Tension over 100 snaps the line; letting the
// fish run to full distance also loses it. Green tension drains stamina.

function stepReeling(dt, holding) {
  const h = G.hooked;
  const r = rod();
  h.angle += dt * (1.6 + h.fight);
  h.surgeTimer -= dt;
  if (!h.surge && h.surgeTimer <= 0) {
    h.surge = true;
    h.surgeLeft = 0.7 + Math.random() * 0.9;
    sfx.surge();
    setMessage('It RUNS! Release the reel!', 'alert');
    changed();
  }
  if (h.surge) {
    h.surgeLeft -= dt;
    h.distance += dt * 0.055 * h.fight;
    if (holding) h.tension += dt * 46 * h.fight / r.control;
    if (h.surgeLeft <= 0) {
      h.surge = false;
      h.surgeTimer = (1.8 + Math.random() * 2.4) / (0.6 + h.fight * 0.4);
      setMessage('It is tiring — reel now, keep tension in the green!');
      changed();
    }
  }
  if (holding && !h.surge) {
    h.distance -= dt * 0.105 * r.strength * (h.stamina > 0 ? 1 : 1.8);
    // Tension settles toward what this fish pulls with; better rods settle
    // lower, so reeling steadily is safe until the fish runs.
    const settle = Math.min(88, (40 + h.fight * 17) / r.control);
    h.tension += (settle - h.tension) * Math.min(1, dt * 1.5);
    if (h.tension > 38 && h.tension < 86) h.stamina -= dt * 14 * r.strength;
    if (Math.random() < dt * 9) sfx.reelTick();
  } else if (!holding) {
    h.tension -= dt * 34;
    h.distance += dt * 0.012 * h.fight;
    h.stamina = Math.min(h.maxStamina, h.stamina + dt * 2.2);
  }
  if (h.stamina <= 0) h.distance -= dt * 0.05; // spent fish drifts in
  h.tension = Math.max(4, h.tension);
  h.jump = Math.max(0, h.jump - dt * 2.2);
  if (Math.random() < dt * (h.surge ? 1.4 : 0.35)) {
    h.jump = 1;
    splash(fishScreenX(), VIEW.waterY, 12);
    sfx.splash();
  }
  if (h.tension >= 100) return loseFish('SNAP! The line gave way — the {fish} is gone.');
  if (h.distance >= 1) return loseFish('It ran to the deep and shook the hook. The {fish} escapes.');
  if (h.distance <= 0.02) return landFish();
}

// Screen position of the hooked fish, shared with the renderer.
export function fishScreenX() {
  const h = G.hooked;
  if (!h) return G.bobber.x;
  const base = VIEW.dockX + 70 + h.distance * (VIEW.w - VIEW.dockX - 190);
  return base + Math.sin(h.angle) * 26;
}
export function fishScreenY() {
  const h = G.hooked;
  if (!h) return VIEW.waterY;
  const depth = h.fish.depth * 150;
  const jumpArc = Math.sin(Math.min(1, h.jump) * Math.PI) * 74;
  return VIEW.waterY + 16 + depth - jumpArc + Math.cos(h.angle * 1.3) * 8;
}

// ---- clock and weather -----------------------------------------------------

export function advanceClock(hours) {
  G.hour += hours;
  while (G.hour >= 24) { G.hour -= 24; G.day += 1; }
}

function stepWorld(dt) {
  advanceClock(dt / 150); // a full day in about an hour of play
  G.weatherTimer -= dt;
  if (G.weatherTimer <= 0) {
    G.weatherTimer = 70 + Math.random() * 90;
    const next = Math.floor(Math.random() * 4);
    if (next !== G.weather) {
      G.weather = next;
      toast(`Weather turns: ${weather().name} ${weather().icon}`);
      changed();
    }
  }
}

// ---- main step -------------------------------------------------------------

export function stepFishing(dt, holding) {
  G.time += dt;
  stepParticles(dt);
  stepWorld(dt);
  switch (G.phase) {
    case 'charging': {
      G.power += G.powerDir * dt * 95;
      if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      break;
    }
    case 'flying': {
      const b = G.bobber;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 620 * dt;
      if (b.y >= VIEW.waterY && b.vy > 0) landBobber();
      break;
    }
    case 'waiting': {
      G.bobber.dip = Math.max(0, G.bobber.dip - dt * 3);
      G.waitTimer -= dt;
      G.nibbleTimer -= dt;
      if (G.nibbleTimer <= 0 && G.waitTimer > 0.6) {
        G.nibbleTimer = 0.9 + Math.random() * 2.2;
        G.bobber.dip = 0.45;
        splash(G.bobber.x, VIEW.waterY, 5, '#dff4ff', 40);
        sfx.nibble();
      }
      if (G.waitTimer <= 0) startBite();
      break;
    }
    case 'bite': {
      G.biteTimer -= dt;
      if (G.biteTimer <= 0) scareFish('It spat the hook and vanished. Strike faster next time!');
      break;
    }
    case 'reeling':
      stepReeling(dt, holding);
      break;
    case 'caught':
      G.catchTimer += dt;
      break;
    case 'escaped':
      G.escapeTimer -= dt;
      if (G.escapeTimer <= 0) dismissCatch();
      break;
    default:
      break;
  }
}

export function spotTagline() {
  return `${spot().name} — ${spot().tag}`;
}
