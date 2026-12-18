// Nine Lanterns boot, input and screen flow. The engine owns the rules,
// render.js owns the painting; this file wires clicks and keys to moves,
// paces the Keeper's turn, and turns engine events into effects and sound.

import { CARDS } from './cards.js';
import { newDuel, playCard, attack, attackTargets, keeperTurnSteps, freeSlot, canAfford } from './engine.js';
import { drawScene, boardSlotRect, handCardRect, heroRect, W, H } from './render.js';
import { unlockAudio, playSound, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);

function loadCampaign() {
  try {
    const saved = JSON.parse(localStorage.getItem('nine-lanterns') || 'null');
    if (saved && Array.isArray(saved.beaten)) return saved;
  } catch { /* private mode: play without saving */ }
  return { unlocked: 0, beaten: [] };
}
function saveCampaign() {
  try { localStorage.setItem('nine-lanterns', JSON.stringify(view.campaign)); } catch { /* ignore */ }
}

const view = {
  screen: 'title', duel: null, campaign: loadCampaign(),
  selectedHand: -1, selectedAttacker: null, placingSlot: false, targets: [],
  hover: null, hoverHand: -1, buttons: [], fx: [], particles: [],
  help: false, paused: false, busy: false, muted: false,
  hint: '', time: 0, frozen: false,
};

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

function clearSelection() {
  view.selectedHand = -1;
  view.selectedAttacker = null;
  view.placingSlot = false;
  view.targets = [];
  view.hint = '';
}

function startDuel(keeperIndex) {
  view.duel = newDuel(keeperIndex, shot ? shotSeed * 1000 + keeperIndex : (Date.now() % 100000000));
  view.screen = 'duel';
  view.busy = false;
  view.paused = false;
  clearSelection();
  drainEvents();
}

function burst(x, y, color, count = 16) {
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    view.particles.push({
      x, y, vx: Math.cos(ang) * (60 + (i % 5) * 26), vy: Math.sin(ang) * 90 - 70,
      r: 2.4 + (i % 3), color, born: view.time, life: 0.85,
    });
  }
}

function creatureCenter(side, uid) {
  const duel = view.duel;
  const slot = duel[side].board.findIndex((c) => c && c.uid === uid);
  if (slot < 0) return { x: 640, y: side === 'foe' ? 160 : 360 };
  const r = boardSlotRect(side, slot);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function drainEvents() {
  const duel = view.duel;
  if (!duel) return;
  for (const event of duel.events.splice(0)) {
    if (event.type === 'heroDamage') {
      const r = heroRect(event.side);
      view.fx.push({ label: `-${event.amount}`, x: r.x + r.w / 2, y: r.y + 70, color: '#ff7a7a', size: 38, born: view.time });
      burst(r.x + r.w / 2, r.y + 70, '#ff9a5d', 14);
      playSound('hurt');
    } else if (event.type === 'creatureDamage') {
      const c = creatureCenter(event.side, event.uid);
      view.fx.push({ label: `-${event.amount}`, x: c.x, y: c.y - 20, color: '#ffb35d', size: 32, born: view.time });
      burst(c.x, c.y, '#ffd34d', 10);
    } else if (event.type === 'heal') {
      const r = heroRect(event.side);
      view.fx.push({ label: `+${event.amount}`, x: r.x + r.w / 2, y: r.y + 70, color: '#8fe3a0', size: 34, born: view.time });
      playSound('heal');
    } else if (event.type === 'buff') {
      const c = creatureCenter(event.side, event.uid);
      view.fx.push({ label: '+2/+2', x: c.x, y: c.y - 24, color: '#8fe3a0', size: 28, born: view.time });
    } else if (event.type === 'death') {
      const r = boardSlotRect(event.side, Math.max(0, event.slot));
      burst(r.x + r.w / 2, r.y + r.h / 2, '#c9a44a', 22);
      playSound('death');
    } else if (event.type === 'play') playSound('play');
    else if (event.type === 'attack') playSound('attack');
    else if (event.type === 'draw') playSound('draw');
    else if (event.type === 'turn' && event.side === 'you') playSound('turn');
  }
  if (duel.winner && view.screen === 'duel') {
    const won = duel.winner === 'you';
    playSound(won ? 'win' : 'lose');
    if (won) {
      if (!view.campaign.beaten.includes(duel.keeperIndex)) view.campaign.beaten.push(duel.keeperIndex);
      view.campaign.unlocked = Math.max(view.campaign.unlocked, Math.min(2, duel.keeperIndex + 1));
      saveCampaign();
      burst(640, 300, '#ffd34d', 42);
    }
    view.busy = true;
    setTimeout(() => { view.screen = won ? 'win' : 'loss'; view.busy = false; }, shot ? 0 : 1100);
  }
}

function spellTargets(card) {
  const duel = view.duel;
  const def = card.def;
  if (def.target === 'enemyCreature') {
    return duel.foe.board.filter(Boolean).map((c) => ({ kind: 'creature', side: 'foe', uid: c.uid }));
  }
  if (def.target === 'friendlyCreature') {
    return duel.you.board.filter(Boolean).map((c) => ({ kind: 'creature', side: 'you', uid: c.uid }));
  }
  if (def.target === 'any') {
    const list = duel.foe.board.filter(Boolean).map((c) => ({ kind: 'creature', side: 'foe', uid: c.uid }));
    list.push({ kind: 'hero', side: 'foe' });
    return list;
  }
  return [];
}

function pickHandCard(index) {
  const duel = view.duel;
  if (!duel || duel.active !== 'you' || duel.winner || view.busy) return;
  const card = duel.you.hand[index];
  if (!card) return;
  if (!canAfford(duel, 'you', card)) {
    view.hint = `Not enough mana — ${card.def.name} costs ${card.def.cost}.`;
    playSound('error');
    return;
  }
  clearSelection();
  playSound('select');
  if (card.def.kind === 'creature') {
    if (freeSlot(duel, 'you') < 0) { view.hint = 'Your board is full (4 creatures).'; playSound('error'); return; }
    view.selectedHand = index;
    view.placingSlot = true;
    view.hint = `Choose a glowing slot for ${card.def.name} (Q W E R).`;
  } else if (card.def.target) {
    const targets = spellTargets(card);
    if (!targets.length) { view.hint = `${card.def.name} has no valid target.`; playSound('error'); return; }
    view.selectedHand = index;
    view.targets = targets;
    view.hint = `Choose a target for ${card.def.name}.`;
  } else {
    playCard(duel, 'you', index);
    drainEvents();
  }
}

function pickBoard(side, slot) {
  const duel = view.duel;
  if (!duel || duel.winner || view.busy || duel.active !== 'you') return;
  const creature = duel[side].board[slot];
  if (view.placingSlot && side === 'you' && !creature) {
    playCard(duel, 'you', view.selectedHand, slot);
    clearSelection();
    drainEvents();
    return;
  }
  if (creature && view.targets.some((t) => t.kind === 'creature' && t.uid === creature.uid)) {
    confirmTarget({ kind: 'creature', side, uid: creature.uid });
    return;
  }
  if (side === 'you' && creature) {
    if (!creature.ready) {
      view.hint = creature.justPlayed ? `${creature.def.name} is summoning — it attacks next turn.`
                                      : `${creature.def.name} already attacked.`;
      playSound('error');
      return;
    }
    clearSelection();
    view.selectedAttacker = creature.uid;
    view.targets = attackTargets(duel, 'you');
    view.hint = view.targets.some((t) => t.kind === 'hero')
      ? `${creature.def.name} ready — click an enemy or the Keeper portrait.`
      : `${creature.def.name} must clear the Guard first.`;
    playSound('select');
  }
}

function confirmTarget(target) {
  const duel = view.duel;
  if (view.selectedHand >= 0) {
    playCard(duel, 'you', view.selectedHand, -1, target);
  } else if (view.selectedAttacker !== null) {
    attack(duel, 'you', view.selectedAttacker, target);
  } else return;
  clearSelection();
  drainEvents();
}

function endTurn() {
  const duel = view.duel;
  if (!duel || duel.active !== 'you' || duel.winner || view.busy) return;
  clearSelection();
  view.busy = true;
  const steps = keeperTurnSteps(duel);
  let i = 0;
  const runStep = () => {
    if (i >= steps.length) { view.busy = false; drainEvents(); return; }
    steps[i++]();
    drainEvents();
    if (duel.winner) { view.busy = false; return; }
    setTimeout(runStep, shot ? 0 : 780);
  };
  setTimeout(runStep, shot ? 0 : 420);
}

function pressButton(id) {
  unlockAudio();
  if (id === 'play') startDuel(Math.min(view.campaign.unlocked, 2));
  else if (id.startsWith('keeper')) startDuel(Number(id.slice(6)));
  else if (id === 'help') view.help = true;
  else if (id === 'closeHelp') view.help = false;
  else if (id === 'mute') { view.muted = !view.muted; setMuted(view.muted); }
  else if (id === 'pause') view.paused = true;
  else if (id === 'resume') view.paused = false;
  else if (id === 'quitTitle' || id === 'title') { view.paused = false; view.screen = 'title'; }
  else if (id === 'endTurn') endTurn();
  else if (id === 'nextKeeper') startDuel(Math.min(2, view.duel.keeperIndex + 1));
  else if (id === 'retry' || id === 'playAgain') startDuel(view.duel.keeperIndex);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * (W / rect.width),
           y: (event.clientY - rect.top) * (H / rect.height) };
}
function inside(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

function clickAt(p) {
  unlockAudio();
  const btn = [...view.buttons].reverse().find((b) => inside(p, b));
  if (btn) { pressButton(btn.id); return; }
  if (view.screen !== 'duel' || view.help || view.paused) return;
  const duel = view.duel;
  // hero target?
  for (const side of ['foe', 'you']) {
    if (inside(p, heroRect(side)) &&
        view.targets.some((t) => t.kind === 'hero' && t.side === side)) {
      confirmTarget({ kind: 'hero', side });
      return;
    }
  }
  // board slots (topmost first: your row, then keeper row)
  for (const side of ['you', 'foe']) {
    for (let i = 0; i < 4; i++) {
      if (inside(p, boardSlotRect(side, i))) { pickBoard(side, i); return; }
    }
  }
  // hand cards, rightmost on top
  const n = duel.you.hand.length;
  for (let i = n - 1; i >= 0; i--) {
    if (inside(p, handCardRect(i, n, view.hoverHand === i || view.selectedHand === i))) {
      pickHandCard(i);
      return;
    }
  }
  clearSelection();
}

canvas.addEventListener('click', (event) => clickAt(canvasPoint(event)));
canvas.addEventListener('mousemove', (event) => {
  view.hover = canvasPoint(event);
  view.hoverHand = -1;
  if (view.screen === 'duel' && view.duel) {
    const n = view.duel.you.hand.length;
    for (let i = n - 1; i >= 0; i--) {
      if (inside(view.hover, handCardRect(i, n, false))) { view.hoverHand = i; break; }
    }
  }
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  unlockAudio();
  if (key === 'h') { view.help = !view.help; return; }
  if (key === 'm') { view.muted = !view.muted; setMuted(view.muted); return; }
  if (view.help) { if (key === 'escape') view.help = false; return; }
  if (key === 'p' && view.screen === 'duel') { view.paused = !view.paused; return; }
  if (view.paused) return;
  if (view.screen === 'title' && (key === 'enter' || key === ' ')) { pressButton('play'); return; }
  if ((view.screen === 'win' || view.screen === 'loss') && key === 'enter') {
    pressButton(view.screen === 'win' && view.duel.keeperIndex < 2 ? 'nextKeeper' : 'retry');
    return;
  }
  if (view.screen !== 'duel') return;
  if (key >= '1' && key <= '8') pickHandCard(Number(key) - 1);
  else if ('qwer'.includes(key)) pickBoard('you', 'qwer'.indexOf(key));
  else if (key === ' ') { event.preventDefault(); endTurn(); }
  else if (key === 'escape') clearSelection();
  else if (key === 'enter') {
    if (view.placingSlot) pickBoard('you', freeSlot(view.duel, 'you'));
    else if (view.targets.length) confirmTarget(view.targets[view.targets.length - 1]);
  }
});

// ---- staged screenshot states (also handy for manual testing) -------------
let shotUid = 9000;
function staged(id, atk, hp, ready = true) {
  const def = CARDS[id];
  return { uid: shotUid++, id, def, atk: atk ?? def.atk ?? 0, hp: hp ?? def.hp ?? 0,
           maxHp: def.hp ?? 0, ready, justPlayed: false, bornAt: 0 };
}
function stageShot(name) {
  view.frozen = true;
  view.time = 2.4;
  view.campaign = { unlocked: 1, beaten: [0] };
  if (name === 'title') { view.screen = 'title'; return; }
  startDuel(1);
  const duel = view.duel;
  duel.turn = 6;
  duel.stats = { played: 9, damage: 13, turns: 6 };
  duel.you.hp = 19; duel.foe.hp = 17;
  duel.you.manaMax = 6; duel.you.mana = 5;
  duel.foe.manaMax = 6; duel.foe.mana = 1;
  duel.foe.board = [staged('ashfox', 3, 2), staged('keeper', 2, 4), staged('pyre', 4, 3), null];
  duel.you.board = [staged('sprout', 1, 4), staged('brine', 3, 3), staged('comet', 5, 4), null];
  duel.you.hand = [staged('flare'), staged('briar'), staged('moth'), staged('nova'), staged('tidepool')];
  duel.foe.hand = [staged('cinder'), staged('flare'), staged('duelist'), staged('phoenix')];
  duel.log = ['Cass Emberhand plays Pyre Herald (4/3).', 'Pyre Herald sparks for 2.',
              'You play Comet Knight (5/4).', 'Brine Serpent clashes with Ash Fox.',
              'Your move — Guard blocks the Keeper.'];
  duel.banner = 'Turn 6 — your move';
  view.selectedAttacker = duel.you.board[2].uid;
  view.targets = attackTargets(duel, 'you');
  view.hint = 'Comet Knight ready — the Guard must fall first.';
  if (name === 'win') {
    duel.foe.hp = 0; duel.winner = 'you'; duel.phase = 'over';
    duel.turn = 9; duel.you.hp = 14;
    duel.stats = { played: 14, damage: 26, turns: 9 };
    view.screen = 'win';
    clearSelection();
  } else if (name === 'loss') {
    duel.you.hp = 0; duel.winner = 'foe'; duel.phase = 'over';
    duel.turn = 8; duel.foe.hp = 9;
    duel.stats = { played: 11, damage: 17, turns: 8 };
    view.screen = 'loss';
    clearSelection();
  } else {
    view.screen = 'duel';
  }
  duel.events.length = 0;
}

if (shot) stageShot(shot);

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!view.frozen && !view.paused) view.time += dt;
  view.fx = view.fx.filter((fx) => view.time - fx.born < 1.3);
  view.particles = view.particles.filter((p) => view.time - p.born < p.life);
  drawScene(ctx, view);
  window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks: let a headless driver play real turns through the same paths.
window.__game = { view, startDuel, endTurn, clickAt, pickHandCard, pickBoard, pressButton };
