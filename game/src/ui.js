// ui.js — the side panel: header stats, spot picker, and the four tabs
// (Catch Log / Shop / Field Guide / Quests) plus the catch card overlay.
// The panel is what shows "what the day was worth" beside the water.

import { ACHIEVEMENTS, BAITS, FISH, PHASE_LABEL, RODS, SPOTS, fishById, rarityOf } from './data.js';
import {
  G, bait, creelValue, dayPhase, dexProgress, formatHour, resetGame, rod,
  saveGame, sellCreel, setMessage, spot, toast, weather, xpForLevel,
} from './state.js';
import { dismissCatch } from './fishing.js';
import { drawFish } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

let activeTab = 'log';
export function setTab(tab) { activeTab = tab; refreshPanel(); }
export const currentTab = () => activeTab;

const el = (id) => document.getElementById(id);
const coins = (n) => `${n.toLocaleString('en-US')} ◉`;

export function refreshHeader() {
  el('stat-coins').textContent = coins(G.coins);
  el('stat-level').textContent = `Lv ${G.level}`;
  el('stat-xp').style.width = `${Math.min(100, (G.xp / xpForLevel(G.level)) * 100)}%`;
  el('stat-caught').textContent = `${G.stats.caught} caught`;
  el('stat-creel').textContent = `Creel ${G.creel.length} · ${coins(creelValue())}`;
  el('stat-clock').textContent =
    `Day ${G.day} · ${formatHour(G.hour)} ${PHASE_LABEL[dayPhase()]} · ${weather().icon} ${weather().name}`;
  el('stat-spot').textContent = `${spot().name} — ${spot().tag}`;
  el('stat-gear').textContent = `${rod().name} · ${bait().name}`;
  const msg = el('message');
  msg.textContent = G.message;
  msg.className = `message ${G.messageKind}`;
}

function spotButtons() {
  return SPOTS.map((s, i) => {
    const unlocked = G.unlockedSpots[i];
    const here = G.spot === i;
    const label = unlocked ? s.name : `${s.name} · ${coins(s.unlock)}`;
    return `<button class="spot ${here ? 'here' : ''} ${unlocked ? '' : 'locked'}"
      data-spot="${i}" ${here ? 'disabled' : ''}>${here ? '⚓ ' : ''}${label}</button>`;
  }).join('');
}

function logTab() {
  const sell = G.creel.length
    ? `<button class="big-action" id="sell-btn">Sell creel — ${coins(creelValue())}</button>`
    : '<p class="hint">Your creel is empty. Land a fish, then sell it here.</p>';
  if (!G.log.length) {
    return `${sell}<p class="hint">No catches yet today. The log will remember every fish, its size and what it earned.</p>`;
  }
  const rows = G.log.slice(0, 12).map((entry) => {
    const fish = fishById(entry.fishId);
    const rar = rarityOf(fish);
    return `<div class="log-row">
      <span class="dot" style="background:${fish.body}"></span>
      <span class="log-main"><b>${fish.name}</b>${entry.isNew ? ' <em class="new">NEW!</em>' : ''}
        <small>${entry.when} · ${entry.spot}</small></span>
      <span class="log-side"><b style="color:${rar.color}">${entry.size} cm</b>
        <small>${coins(entry.price)}</small></span>
    </div>`;
  }).join('');
  return `${sell}<h3>Today's catch log</h3>${rows}
    <p class="hint">Day's worth so far: <b>${coins(G.stats.earned + creelValue())}</b> ·
    biggest ${G.stats.biggest || '—'} cm · best streak ${G.stats.bestStreak}</p>`;
}

function gearRow(item, kind, index, owned, equipped) {
  const stats = kind === 'rod'
    ? `Power ${Math.round(item.power * 100)} · Control ${Math.round(item.control * 100)} · Strength ${Math.round(item.strength * 100)}`
    : `Luck +${item.luck} · Bite ×${item.bite}`;
  const action = equipped
    ? '<span class="equipped">Equipped</span>'
    : owned
      ? `<button data-equip="${kind}:${index}">Equip</button>`
      : `<button data-buy="${kind}:${index}" ${G.coins < item.price ? 'disabled' : ''}>${coins(item.price)}</button>`;
  return `<div class="shop-row ${equipped ? 'equipped-row' : ''}">
    <span class="log-main"><b>${item.name}</b><small>${stats}</small><small>${item.blurb}</small></span>
    ${action}</div>`;
}

function shopTab() {
  const rods = RODS.map((r, i) => gearRow(r, 'rod', i, G.ownedRods[i], G.rod === i)).join('');
  const baits = BAITS.map((b, i) => gearRow(b, 'bait', i, G.ownedBaits[i], G.bait === i)).join('');
  return `<p class="hint">Coins: <b>${coins(G.coins)}</b>. Better rods cast farther and
    hold tension; better bait tilts the water toward rarer fish.</p>
    <h3>Rods</h3>${rods}<h3>Bait</h3>${baits}`;
}

function dexTab() {
  const cells = FISH.map((fish) => {
    const entry = G.dex[fish.id];
    const rar = rarityOf(fish);
    if (!entry) {
      return `<div class="dex-cell unknown"><span class="dex-silhouette">?</span>
        <b>???</b><small style="color:${rar.color}">${rar.name}</small></div>`;
    }
    return `<div class="dex-cell">
      <canvas class="dex-fish" width="96" height="44" data-fish="${fish.id}"></canvas>
      <b>${fish.name}</b>
      <small style="color:${rar.color}">${rar.name}</small>
      <small>×${entry.count} · best ${entry.best} cm</small></div>`;
  }).join('');
  return `<p class="hint">Field guide: <b>${dexProgress()}</b>. Undiscovered fish
    show only their rarity — spot, hour and cast zone decide who bites.</p>
    <div class="dex-grid">${cells}</div>`;
}

function questsTab() {
  const rows = ACHIEVEMENTS.map((ach) => {
    const done = Boolean(G.achievements[ach.id]);
    return `<div class="log-row ${done ? '' : 'dim'}">
      <span class="quest-mark">${done ? '★' : '☆'}</span>
      <span class="log-main"><b>${ach.name}</b><small>${ach.desc}</small></span>
      <span class="log-side"><b>${coins(ach.reward)}</b><small>${done ? 'earned' : 'reward'}</small></span>
    </div>`;
  }).join('');
  return `<p class="hint">Quests pay coins once, the moment you earn them.</p>${rows}`;
}

export function refreshPanel() {
  refreshHeader();
  el('spots').innerHTML = spotButtons();
  for (const btn of document.querySelectorAll('[data-tab]')) {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  }
  const body = el('panel-body');
  body.innerHTML =
    activeTab === 'log' ? logTab()
    : activeTab === 'shop' ? shopTab()
    : activeTab === 'dex' ? dexTab()
    : questsTab();
  // Paint the little fish portraits in the field guide.
  for (const canvas of body.querySelectorAll('.dex-fish')) {
    const fish = fishById(canvas.dataset.fish);
    const ctx = canvas.getContext('2d');
    drawFish(ctx, fish, 48, 22, 74, 1, 1.2, 1);
  }
  wirePanelButtons();
}

function wirePanelButtons() {
  for (const btn of document.querySelectorAll('[data-spot]')) {
    btn.onclick = () => travelTo(Number(btn.dataset.spot));
  }
  const sell = el('sell-btn');
  if (sell) {
    sell.onclick = () => {
      const earned = sellCreel();
      if (earned > 0) {
        sfx.coin();
        toast(`Sold the creel for ${coins(earned)}`);
        setMessage(`The market pays ${coins(earned)}. The day is looking worthwhile.`, 'good');
      }
      refreshPanel();
    };
  }
  for (const btn of document.querySelectorAll('[data-buy]')) {
    btn.onclick = () => {
      const [kind, indexText] = btn.dataset.buy.split(':');
      buyGear(kind, Number(indexText));
    };
  }
  for (const btn of document.querySelectorAll('[data-equip]')) {
    btn.onclick = () => {
      const [kind, indexText] = btn.dataset.equip.split(':');
      if (kind === 'rod') G.rod = Number(indexText); else G.bait = Number(indexText);
      sfx.click();
      saveGame();
      refreshPanel();
    };
  }
}

function travelTo(index) {
  if (G.phase !== 'idle' && G.phase !== 'caught' && G.phase !== 'escaped') {
    setMessage('Finish this cast before travelling!', 'bad');
    refreshHeader();
    return;
  }
  const target = SPOTS[index];
  if (!G.unlockedSpots[index]) {
    if (G.coins < target.unlock) {
      sfx.denied();
      setMessage(`${target.name} needs ${coins(target.unlock)} for the boat fare.`, 'bad');
      refreshHeader();
      return;
    }
    G.coins -= target.unlock;
    G.unlockedSpots[index] = true;
    toast(`Unlocked ${target.name}!`);
  }
  G.spot = index;
  G.phase = 'idle';
  G.hooked = null;
  sfx.splash(true);
  setMessage(`${target.name} — ${target.tag}. Hold to charge your cast.`);
  saveGame();
  refreshPanel();
}

function buyGear(kind, index) {
  const item = kind === 'rod' ? RODS[index] : BAITS[index];
  if (G.coins < item.price) { sfx.denied(); return; }
  G.coins -= item.price;
  if (kind === 'rod') { G.ownedRods[index] = true; G.rod = index; }
  else { G.ownedBaits[index] = true; G.bait = index; }
  sfx.buy();
  toast(`${item.name} equipped!`);
  saveGame();
  refreshPanel();
}

// ---- catch card ------------------------------------------------------------

export function showCatchCard() {
  const card = el('catch-card');
  if (G.phase !== 'caught' || !G.lastCatch) {
    card.classList.add('hidden');
    return;
  }
  const { fish, size, price, isNew, xp } = G.lastCatch;
  const rar = rarityOf(fish);
  el('catch-title').textContent = isNew ? 'NEW SPECIES!' : 'Caught!';
  el('catch-title').style.color = rar.color;
  el('catch-name').textContent = fish.name;
  el('catch-meta').innerHTML =
    `<span style="color:${rar.color}"><b>${rar.name}</b></span> · ${size} cm · ` +
    `worth <b>${coins(price)}</b> · +${xp} XP<br><i>${fish.blurb}</i><br>` +
    `<small>Caught #${G.stats.caught} · creel now ${G.creel.length} fish (${coins(creelValue())})</small>`;
  const canvas = el('catch-fish');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawFish(ctx, fish, canvas.width / 2, canvas.height / 2, Math.min(230, 90 + size), 1, G.time * 6, 1);
  card.classList.remove('hidden');
}

export function wireChrome() {
  for (const btn of document.querySelectorAll('[data-tab]')) {
    btn.onclick = () => { sfx.click(); setTab(btn.dataset.tab); };
  }
  el('catch-continue').onclick = () => { dismissCatch(); showCatchCard(); refreshPanel(); };
  const mute = el('mute-btn');
  mute.onclick = () => {
    setMuted(!isMuted());
    mute.textContent = isMuted() ? '🔇 Sound off' : '🔊 Sound on';
  };
  el('reset-btn').onclick = () => {
    if (confirm('Start over? Coins, gear, log and field guide will be cleared.')) resetGame();
  };
  el('help-btn').onclick = () => el('help').classList.toggle('hidden');
}
