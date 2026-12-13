// render.js — draws the whole scene on canvas: sky, water, dock, angler,
// line, bobber, hooked fish, weather and the in-water HUD bars.
// Palettes come from the spot data and blend as the clock moves.

import { rarityOf } from './data.js';
import { G, dayPhase, phaseOfDay, spot, weather } from './state.js';
import { VIEW, fishScreenX, fishScreenY, particles } from './fishing.js';

const { w: W, h: H, waterY } = VIEW;

// ---- colour helpers --------------------------------------------------------

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}

// Blend the current phase palette toward the next one near phase edges,
// so dawn melts into day instead of snapping.
function palette() {
  const palettes = spot().palettes;
  const hour = G.hour;
  const stops = [
    [5, 'dawn'], [8, 'day'], [17, 'dusk'], [20, 'night'], [29, 'dawn'],
  ];
  const h = hour < 5 ? hour + 24 : hour;
  for (let i = 0; i < stops.length - 1; i++) {
    const [h0, p0] = stops[i];
    const [h1, p1] = stops[i + 1];
    if (h >= h0 && h < h1) {
      const span = h1 - h0;
      const t = Math.min(1, Math.max(0, (h - h0 - span * 0.55) / (span * 0.45)));
      return palettes[p0].map((c, j) => mix(c, palettes[p1][j], t));
    }
  }
  return palettes.night;
}

// Deterministic pseudo-random from a seed, for stable scenery.
function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// ---- sky, land, water ------------------------------------------------------

function drawSky(ctx, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, waterY);
  grad.addColorStop(0, pal[0]);
  grad.addColorStop(1, pal[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, waterY + 2);

  const phase = dayPhase();
  const sunT = phase === 'dawn' ? 0.18 : phase === 'day' ? 0.55 : phase === 'dusk' ? 0.86 : -1;
  if (sunT >= 0) {
    const sx = 90 + sunT * (W - 180);
    const sy = phase === 'day' ? 74 : 236;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 130);
    glow.addColorStop(0, phase === 'day' ? 'rgba(255,246,190,0.95)' : 'rgba(255,170,90,0.9)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ctx.fillStyle = phase === 'day' ? '#fff3b0' : '#ffb066';
    ctx.beginPath();
    ctx.arc(sx, sy, phase === 'day' ? 30 : 38, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Moon and stars.
    const rand = seeded(4242);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = rand() * W;
      const y = rand() * 240;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(G.time * 1.4 + i));
      ctx.globalAlpha = tw * (1 - y / 300);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(W - 150, 84, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal[0];
    ctx.beginPath();
    ctx.arc(W - 138, 76, 23, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting clouds.
  ctx.fillStyle = phase === 'night' ? 'rgba(40,50,80,0.55)' : 'rgba(255,255,255,0.82)';
  const speed = weather().id === 'windy' ? 26 : 8;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 173 + G.time * speed * (0.6 + i * 0.13)) % (W + 220)) - 110;
    const cy = 42 + (i % 3) * 44;
    cloud(ctx, cx, cy, 34 + (i % 3) * 12);
  }
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.arc(x + r * 0.65, y + 4, r * 0.48, 0, Math.PI * 2);
  ctx.arc(x - r * 0.65, y + 6, r * 0.44, 0, Math.PI * 2);
  ctx.fill();
}

function drawLand(ctx, pal) {
  // Far hills.
  ctx.fillStyle = pal[2];
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  const rand = seeded(G.spot * 977 + 13);
  for (let x = 0; x <= W; x += 55) {
    ctx.lineTo(x, waterY - 58 - rand() * 74 - Math.sin(x * 0.008 + G.spot) * 22);
  }
  ctx.lineTo(W, waterY);
  ctx.closePath();
  ctx.fill();
  // Near shore with pine silhouettes.
  ctx.fillStyle = pal[3];
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  ctx.quadraticCurveTo(W * 0.3, waterY - 34, W * 0.62, waterY - 12);
  ctx.quadraticCurveTo(W * 0.85, waterY - 26, W, waterY - 8);
  ctx.lineTo(W, waterY);
  ctx.closePath();
  ctx.fill();
  const treeRand = seeded(G.spot * 331 + 7);
  for (let i = 0; i < 15; i++) {
    const x = 24 + treeRand() * (W - 48);
    if (x < 250) continue; // keep the dock clearing open
    const baseY = waterY - 6 - treeRand() * 16;
    pine(ctx, x, baseY, 34 + treeRand() * 42, pal[3]);
  }
  if (G.spot === 0) willow(ctx, 66, waterY - 4, pal[3]);
  if (G.spot === 3) palms(ctx, pal[3]);
}

function pine(ctx, x, baseY, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - height * 0.18, 4, height * 0.18);
  for (let i = 0; i < 3; i++) {
    const wdt = height * (0.52 - i * 0.12);
    const y = baseY - height * (0.16 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, y);
    ctx.lineTo(x + wdt / 2, y);
    ctx.lineTo(x, y - height * 0.36);
    ctx.closePath();
    ctx.fill();
  }
}

function willow(ctx, x, baseY, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + 8, baseY - 90, x + 30, baseY - 138);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const a = -0.4 + i * 0.11;
    const sx = x + 30 + Math.sin(a) * 56;
    const sy = baseY - 138 + Math.cos(a) * 18;
    ctx.beginPath();
    ctx.moveTo(x + 30, baseY - 140);
    ctx.quadraticCurveTo(sx, sy + 30, sx + Math.sin(G.time + i) * 4, sy + 92 + (i % 4) * 14);
    ctx.stroke();
  }
}

function palms(ctx, color) {
  for (const x of [W - 70, W - 150]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, waterY - 2);
    ctx.quadraticCurveTo(x - 14, waterY - 80, x - 34, waterY - 122);
    ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.08 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(x - 34, waterY - 122);
      ctx.quadraticCurveTo(
        x - 34 + Math.cos(a) * 52, waterY - 122 - Math.sin(a) * 34,
        x - 34 + Math.cos(a) * 84, waterY - 100 - Math.sin(a) * 22,
      );
      ctx.stroke();
    }
  }
}

function drawWater(ctx, pal) {
  const grad = ctx.createLinearGradient(0, waterY, 0, H);
  grad.addColorStop(0, pal[4]);
  grad.addColorStop(1, pal[5]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, waterY, W, H - waterY);

  // Sun / moon glitter path.
  const phase = dayPhase();
  const gx = phase === 'dawn' ? 220 : phase === 'day' ? 520 : phase === 'dusk' ? 740 : W - 150;
  ctx.fillStyle = phase === 'night' ? 'rgba(220,232,255,0.20)' : 'rgba(255,240,190,0.28)';
  const rand = seeded(99);
  for (let i = 0; i < 46; i++) {
    const y = waterY + 8 + rand() * 170;
    const spread = 18 + (y - waterY) * 0.55;
    const x = gx + (rand() - 0.5) * 2 * spread + Math.sin(G.time * 2 + i * 1.7) * 7;
    ctx.fillRect(x, y, 12 + rand() * 30, 2.4);
  }

  // Moving wave strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = waterY + 20 + row * 32;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.03 + G.time * (1.4 + row * 0.16) + row * 2) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Underwater shadows drifting by — the water is alive before you cast.
  const shadowRand = seeded(G.spot * 57 + 3);
  ctx.fillStyle = 'rgba(10,35,55,0.35)';
  for (let i = 0; i < 6; i++) {
    const speed = 14 + shadowRand() * 22;
    const dir = i % 2 === 0 ? 1 : -1;
    let x = (shadowRand() * W + G.time * speed * dir) % (W + 160);
    if (x < -80) x += W + 160;
    const y = waterY + 52 + shadowRand() * 150;
    fishSilhouette(ctx, x - 40, y, 34 + shadowRand() * 42, dir, G.time * 6 + i * 2);
  }

  // Reeds at the edges.
  ctx.strokeStyle = pal[3];
  ctx.lineWidth = 3;
  const reedRand = seeded(17);
  for (let i = 0; i < 26; i++) {
    const side = i < 13 ? 8 + reedRand() * 60 : W - 68 + reedRand() * 60;
    const hgt = 34 + reedRand() * 44;
    ctx.beginPath();
    ctx.moveTo(side, waterY + 16);
    ctx.quadraticCurveTo(side + Math.sin(G.time * 1.6 + i) * 5, waterY - hgt * 0.6, side + Math.sin(G.time + i) * 8, waterY - hgt);
    ctx.stroke();
  }
}

function fishSilhouette(ctx, x, y, len, dir, wiggle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, len / 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  const tail = Math.sin(wiggle) * len * 0.12;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.lineTo(-len * 0.78, -len * 0.2 + tail);
  ctx.lineTo(-len * 0.78, len * 0.2 + tail);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---- the fish itself -------------------------------------------------------

// Draw a species with its own colours and pattern. len is body length in px;
// dir 1 faces right. Used underwater, jumping, and on the catch card.
export function drawFish(ctx, fish, x, y, len, dir = 1, wiggle = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const hgt = len * 0.42;
  const tailSwing = Math.sin(wiggle) * len * 0.1;

  if (fish.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.85);
    glow.addColorStop(0, 'rgba(155,232,255,0.5)');
    glow.addColorStop(1, 'rgba(155,232,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }
  // Tail fin.
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * 0.62 + tailSwing, -len * 0.8, -hgt * 0.55 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.66, tailSwing * 0.4, -len * 0.8, hgt * 0.55 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.72, hgt * 0.62 + tailSwing, -len * 0.42, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 0.85, len * 0.24, -hgt * 0.4);
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.18, -hgt * 0.42);
  ctx.fill();
  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, fish.body);
  bodyGrad.addColorStop(0.62, fish.body);
  bodyGrad.addColorStop(1, fish.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.58, len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.55, -hgt * 0.08, len * 0.55, 0);
  ctx.quadraticCurveTo(len * 0.55, hgt * 0.14, len * 0.3, hgt * 0.36);
  ctx.quadraticCurveTo(-len * 0.1, hgt * 0.58, -len * 0.48, 0);
  ctx.fill();
  // Pattern, clipped to the body.
  ctx.save();
  ctx.clip();
  if (fish.pattern === 'stripes') {
    ctx.strokeStyle = fish.fin;
    ctx.lineWidth = len * 0.045;
    ctx.globalAlpha = alpha * 0.75;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.3 + i * len * 0.19, -hgt * 0.55);
      ctx.quadraticCurveTo(-len * 0.36 + i * len * 0.19, 0, -len * 0.3 + i * len * 0.19, hgt * 0.55);
      ctx.stroke();
    }
  } else if (fish.pattern === 'bands') {
    ctx.fillStyle = fish.fin;
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 3; i++) ctx.fillRect(-len * 0.34 + i * len * 0.26, -hgt * 0.6, len * 0.11, hgt * 1.2);
  } else if (fish.pattern === 'spots' || fish.pattern === 'glow') {
    const rand = seeded(fish.id.length * 131 + fish.base);
    ctx.fillStyle = fish.pattern === 'glow' ? '#c9f4ff' : fish.fin;
    ctx.globalAlpha = alpha * 0.8;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.42 + rand() * len * 0.85, -hgt * 0.4 + rand() * hgt * 0.8, 1.6 + rand() * len * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Pectoral fin, gill, eye, mouth.
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.14, hgt * 0.2, len * 0.13, hgt * 0.16, 0.7 + Math.sin(wiggle) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(len * 0.42, -hgt * 0.13, Math.max(3, len * 0.055), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14202b';
  ctx.beginPath();
  ctx.arc(len * 0.44, -hgt * 0.13, Math.max(1.8, len * 0.03), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,32,43,0.65)';
  ctx.beginPath();
  ctx.arc(len * 0.52, hgt * 0.06, len * 0.045, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

// ---- dock, angler, rod, line ----------------------------------------------

function drawDockAndAngler(ctx, pal) {
  const dockY = waterY - 26;
  // Dock planks and posts.
  ctx.fillStyle = '#7a5a3d';
  ctx.fillRect(0, dockY, VIEW.dockX + 46, 12);
  ctx.fillStyle = '#8f6c48';
  for (let x = 4; x < VIEW.dockX + 42; x += 26) ctx.fillRect(x, dockY + 1, 22, 4);
  ctx.fillStyle = '#5f4630';
  for (const x of [26, 96, VIEW.dockX + 30]) ctx.fillRect(x, dockY + 10, 10, 64);
  // Lantern on a post — the game's namesake light.
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(30, dockY - 74, 6, 74);
  const flicker = 0.85 + Math.sin(G.time * 9) * 0.08 + Math.sin(G.time * 23) * 0.05;
  const lampGlow = ctx.createRadialGradient(33, dockY - 84, 4, 33, dockY - 84, 86);
  lampGlow.addColorStop(0, `rgba(255,205,110,${0.75 * flicker})`);
  lampGlow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(-60, dockY - 175, 190, 190);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(33, dockY - 84, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, dockY - 97, 18, 26);
  // Creel bucket beside the angler.
  ctx.fillStyle = '#b5522e';
  ctx.beginPath();
  ctx.moveTo(96, dockY);
  ctx.lineTo(102, dockY - 30);
  ctx.lineTo(134, dockY - 30);
  ctx.lineTo(140, dockY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a3d20';
  ctx.fillRect(100, dockY - 34, 36, 6);
  if (G.creel.length > 0) {
    ctx.fillStyle = '#c9d6de';
    ctx.beginPath();
    ctx.ellipse(118, dockY - 36, 15, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Angler: boots, coat, scarf, hat; the rod arm follows the fight.
  const ax = VIEW.dockX - 6;
  const ay = dockY;
  const lean = G.phase === 'reeling' ? (G.hooked && G.hooked.surge ? -7 : 5) : G.phase === 'charging' ? -4 : 0;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.fillStyle = '#33424f'; // legs
  ctx.fillRect(-11, -44, 9, 40);
  ctx.fillRect(3, -44, 9, 40);
  ctx.fillStyle = '#22282e'; // boots
  ctx.fillRect(-13, -7, 14, 7);
  ctx.fillRect(2, -7, 14, 7);
  ctx.fillStyle = '#2e7a8a'; // coat
  ctx.beginPath();
  ctx.moveTo(-15, -44);
  ctx.quadraticCurveTo(-17 + lean, -86, -8 + lean, -96);
  ctx.lineTo(13 + lean, -96);
  ctx.quadraticCurveTo(18 + lean, -70, 15, -44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c49b'; // head
  ctx.beginPath();
  ctx.arc(3 + lean, -108, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b93e'; // hat
  ctx.beginPath();
  ctx.ellipse(3 + lean, -116, 21, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3 + lean, -117, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d9534f'; // scarf
  ctx.fillRect(-8 + lean, -98, 24, 8);
  ctx.fillRect(-12 + lean, -92, 7, 20 + Math.sin(G.time * 3) * 2);
  // Arms to the rod grip.
  ctx.strokeStyle = '#2e7a8a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8 + lean, -88);
  ctx.lineTo(38, -72);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6 + lean, -84);
  ctx.lineTo(28, -62);
  ctx.stroke();
  ctx.restore();

  // Rod: bends with charge and with tension.
  const grip = { x: ax + 30, y: ay - 68 };
  const bend = G.phase === 'charging' ? G.power * 0.35
    : G.phase === 'reeling' && G.hooked ? G.hooked.tension * 0.55
    : G.phase === 'bite' ? 26 : 6;
  const tip = { x: VIEW.rodTip.x + bend * 0.4, y: VIEW.rodTip.y + bend };
  ctx.strokeStyle = '#5a4230';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 10);
  ctx.quadraticCurveTo(grip.x + 52, grip.y - 46 + bend * 0.3, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c9a86a'; // reel
  ctx.beginPath();
  ctx.arc(grip.x + 4, grip.y + 8, 8, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, tip) {
  const b = G.bobber;
  ctx.strokeStyle = 'rgba(245,250,255,0.9)';
  ctx.lineWidth = 1.6;
  if (G.phase === 'flying' || G.phase === 'waiting' || G.phase === 'bite') {
    const sag = G.phase === 'flying' ? 6 : 42;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y - 4);
    ctx.stroke();
    // Bobber.
    const dipY = b.dip * 13;
    const bobY = b.y + (G.phase === 'waiting' || G.phase === 'bite' ? Math.sin(G.time * 2.6) * 2.4 + dipY : 0);
    if (G.phase !== 'flying') {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(b.x, waterY + 3, 16 + Math.sin(G.time * 3) * 4 + b.dip * 16, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#e84a4a';
    ctx.beginPath();
    ctx.arc(b.x, bobY - 5, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath();
    ctx.arc(b.x, bobY - 5, 7, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#e84a4a';
    ctx.fillRect(b.x - 1.6, bobY - 20, 3.2, 9);
    if (G.phase === 'bite') {
      const pulse = 1 + Math.sin(G.time * 18) * 0.14;
      ctx.save();
      ctx.translate(b.x, bobY - 52);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd23e';
      ctx.strokeStyle = '#8a5a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5c3d00';
      ctx.font = '900 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();
    }
  } else if (G.phase === 'reeling' && G.hooked) {
    const fx = fishScreenX();
    const fy = fishScreenY();
    const tension = G.hooked.tension;
    ctx.strokeStyle = tension > 82 ? '#ff5a4e' : tension > 55 ? '#ffb84d' : 'rgba(245,250,255,0.95)';
    ctx.lineWidth = tension > 82 ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = Math.max(2, 46 - tension * 0.5);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.max(tip.y, fy) + sag, fx + 30, fy);
    ctx.stroke();
  } else if (G.phase === 'charging' || G.phase === 'idle') {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16, tip.y + 52, tip.x + 8, tip.y + 86 + Math.sin(G.time * 2) * 3);
    ctx.stroke();
    ctx.fillStyle = '#e84a4a';
    ctx.beginPath();
    ctx.arc(tip.x + 8, tip.y + 92 + Math.sin(G.time * 2) * 3, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHookedFish(ctx) {
  if (G.phase !== 'reeling' || !G.hooked) return;
  const h = G.hooked;
  const fx = fishScreenX();
  const fy = fishScreenY();
  const len = 62 + Math.min(120, h.size * 0.85);
  const jumping = h.jump > 0.05 && fy < waterY + 30;
  const dir = Math.sin(h.angle) > 0 ? 1 : -1;
  if (!jumping) {
    // Shadowy body under the surface, clearer as it tires.
    drawFish(ctx, h.fish, fx, fy, len, dir, G.time * 11, 0.55 + (1 - h.stamina / h.maxStamina) * 0.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(fx, waterY + 4, len * 0.42, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    drawFish(ctx, h.fish, fx, fy, len, dir, G.time * 14, 1);
  }
  if (h.surge) {
    ctx.fillStyle = '#ff5a4e';
    ctx.font = '900 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IT RUNS — RELEASE!', fx, Math.min(fy, waterY) - 58);
  }
}

// ---- HUD bars on the canvas ------------------------------------------------

function bar(ctx, x, y, wdt, hgt, t, fill, label) {
  ctx.fillStyle = 'rgba(10,24,38,0.66)';
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 24, wdt + 16, hgt + 34, 10);
  ctx.fill();
  ctx.fillStyle = '#eaf4fb';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(x, y, wdt, hgt, hgt / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(hgt, wdt * Math.min(1, Math.max(0, t))), hgt, hgt / 2);
  ctx.fill();
}

function drawHud(ctx) {
  if (G.phase === 'charging') {
    const zone = G.power < 34 ? 'SHALLOWS' : G.power < 72 ? 'MID WATER' : 'THE DEEP';
    bar(ctx, W / 2 - 170, H - 56, 340, 16, G.power / 100,
      G.power > 86 ? '#ff5a4e' : '#ffd23e', `CAST POWER — ${zone}`);
  }
  if (G.phase === 'reeling' && G.hooked) {
    const h = G.hooked;
    const tension = h.tension;
    // Tension with a green sweet zone.
    const x = W / 2 - 190;
    const y = H - 62;
    ctx.fillStyle = 'rgba(10,24,38,0.66)';
    ctx.beginPath();
    ctx.roundRect(x - 8, y - 26, 396, 92, 10);
    ctx.fill();
    ctx.fillStyle = '#eaf4fb';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`LINE TENSION — keep it green · fish ${Math.round(h.distance * 40)} m out`, x, y - 10);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(x, y, 380, 15, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(95,214,130,0.75)';
    ctx.fillRect(x + 380 * 0.38, y, 380 * 0.48, 15);
    ctx.fillStyle = tension > 82 ? '#ff5a4e' : tension > 55 ? '#ffb84d' : '#7fe0a0';
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(15, 380 * tension / 100), 15, 8);
    ctx.fill();
    // Fish stamina.
    ctx.fillStyle = '#eaf4fb';
    ctx.fillText('FISH STAMINA', x, y + 34);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(x + 108, y + 22, 272, 11, 6);
    ctx.fill();
    ctx.fillStyle = '#5db9f5';
    ctx.beginPath();
    ctx.roundRect(x + 108, y + 22, Math.max(11, 272 * Math.max(0, h.stamina) / h.maxStamina), 11, 6);
    ctx.fill();
  }
  if (G.toast && G.time < G.toast.until) {
    ctx.font = '700 16px system-ui, sans-serif';
    const wdt = ctx.measureText(G.toast.text).width + 36;
    ctx.fillStyle = 'rgba(16,34,52,0.88)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - wdt / 2, 18, wdt, 38, 19);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff6dd';
    ctx.textAlign = 'center';
    ctx.fillText(G.toast.text, W / 2, 43);
  }
}

function drawWeather(ctx) {
  if (weather().id === 'rain') {
    ctx.strokeStyle = 'rgba(190,225,255,0.55)';
    ctx.lineWidth = 1.6;
    const rand = seeded(7);
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (rand() * W + G.time * 190) % W;
      const y = (rand() * H + G.time * 560) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,45,70,0.18)';
    ctx.fillRect(0, 0, W, H);
  }
  if (weather().id === 'windy') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = 60 + i * 44;
      const x = ((G.time * 320 + i * 190) % (W + 240)) - 120;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 55, y - 9, x + 115, y);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life * 1.8);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- entry point -----------------------------------------------------------

export function drawScene(ctx) {
  const pal = palette();
  drawSky(ctx, pal);
  drawLand(ctx, pal);
  drawWater(ctx, pal);
  drawHookedFish(ctx);
  const tip = drawDockAndAngler(ctx, pal);
  drawLineAndBobber(ctx, tip);
  drawParticles(ctx);
  drawWeather(ctx);
  drawHud(ctx);
}

export { phaseOfDay, rarityOf };
