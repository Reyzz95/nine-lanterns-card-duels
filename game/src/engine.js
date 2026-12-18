// Duel rules for Nine Lanterns: mana, hands, board combat, spells and the
// Keeper AI. Pure state transitions — the renderer reads state and the
// event queue (damage numbers, log lines, sounds) that each move emits.

import { CARDS, KEEPERS, PLAYER_DECK, hasKeyword, sparkAmount } from './cards.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextUid = 1;
function instance(id) {
  const def = CARDS[id];
  return { uid: nextUid++, id, def, atk: def.atk || 0, hp: def.hp || 0, maxHp: def.hp || 0,
           ready: false, justPlayed: false, bornAt: 0 };
}

function shuffled(ids, rng) {
  const deck = ids.map(instance);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function hero(name, title, hp, suit, face) {
  return { name, title, hp, maxHp: hp, suit, face, mana: 0, manaMax: 0,
           deck: [], hand: [], board: [null, null, null, null], fatigue: 0 };
}

export function newDuel(keeperIndex, seed) {
  const rng = makeRng(seed);
  const keeper = KEEPERS[keeperIndex];
  const state = {
    keeperIndex, keeper, rng, turn: 0, active: 'you', phase: 'play',
    you: hero('You, the Challenger', 'Lantern Bearer', 26, 'thorn', 'you'),
    foe: hero(keeper.name, keeper.title, keeper.hp, keeper.suit, keeper.face),
    log: [], events: [], winner: null, stats: { played: 0, damage: 0, turns: 0 },
    banner: '', bannerUntil: 0,
  };
  state.you.deck = shuffled(PLAYER_DECK, rng);
  state.foe.deck = shuffled(keeper.deck, rng);
  for (let i = 0; i < 4; i++) drawCard(state, 'you', true);
  for (let i = 0; i < 4; i++) drawCard(state, 'foe', true);
  say(state, keeper.taunt);
  startTurn(state, 'you');
  return state;
}

export function other(side) { return side === 'you' ? 'foe' : 'you'; }
export function say(state, text) {
  state.log.push(text);
  if (state.log.length > 7) state.log.shift();
}
function emit(state, event) { state.events.push(event); }

export function drawCard(state, side, silent = false) {
  const h = state[side];
  if (h.deck.length === 0) {
    h.fatigue += 1;
    damageHero(state, side, h.fatigue, 'fatigue');
    if (!silent) say(state, `${h.name} is out of cards — fatigue ${h.fatigue}.`);
    return null;
  }
  const card = h.deck.pop();
  if (h.hand.length >= 8) {
    if (!silent) say(state, `${h.name}'s hand is full — ${card.def.name} drifts away.`);
    return null;
  }
  h.hand.push(card);
  if (!silent && side === 'you') emit(state, { type: 'draw' });
  return card;
}

export function startTurn(state, side) {
  const h = state[side];
  state.active = side;
  if (side === 'you') { state.turn += 1; state.stats.turns = state.turn; }
  h.manaMax = Math.min(8, h.manaMax + 1);
  h.mana = h.manaMax;
  for (const c of h.board) if (c) { c.ready = true; c.justPlayed = false; }
  if (state.turn > 1 || side === 'foe') drawCard(state, side);
  state.banner = side === 'you' ? `Turn ${state.turn} — your move` : `${state.keeper.name} acts…`;
  emit(state, { type: 'turn', side });
}

export function guardsOf(state, side) {
  return state[side].board.filter((c) => c && hasKeyword(c.def, 'guard'));
}

// Legal attack targets for a ready creature: guards first, else anything.
export function attackTargets(state, side) {
  const foe = other(side);
  const guards = guardsOf(state, foe);
  if (guards.length) return guards.map((c) => ({ kind: 'creature', side: foe, uid: c.uid }));
  const targets = state[foe].board.filter(Boolean)
    .map((c) => ({ kind: 'creature', side: foe, uid: c.uid }));
  targets.push({ kind: 'hero', side: foe });
  return targets;
}

export function findCreature(state, side, uid) {
  return state[side].board.find((c) => c && c.uid === uid) || null;
}

function checkWinner(state) {
  if (state.winner) return;
  if (state.foe.hp <= 0 && state.you.hp <= 0) state.winner = state.you.hp >= state.foe.hp ? 'you' : 'foe';
  else if (state.foe.hp <= 0) state.winner = 'you';
  else if (state.you.hp <= 0) state.winner = 'foe';
  if (state.winner) {
    state.phase = 'over';
    emit(state, { type: state.winner === 'you' ? 'win' : 'lose' });
  }
}

export function damageHero(state, side, amount, source = '') {
  const h = state[side];
  h.hp -= amount;
  if (side === 'foe' && source !== 'fatigue') state.stats.damage += amount;
  emit(state, { type: 'heroDamage', side, amount });
  checkWinner(state);
}

function damageCreature(state, side, creature, amount) {
  creature.hp -= amount;
  emit(state, { type: 'creatureDamage', side, uid: creature.uid, amount });
  if (creature.hp <= 0) {
    const slot = state[side].board.indexOf(creature);
    if (slot >= 0) state[side].board[slot] = null;
    say(state, `${creature.def.name} is snuffed out.`);
    emit(state, { type: 'death', side, uid: creature.uid, slot });
  }
}

export function canAfford(state, side, card) { return state[side].mana >= card.def.cost; }
export function freeSlot(state, side) { return state[side].board.indexOf(null); }

// Play a hand card. Creatures need a slot; targeted spells need a target
// ({kind:'creature'|'hero', side, uid?}). Returns true when the play lands.
export function playCard(state, side, handIndex, slot = -1, target = null) {
  const h = state[side];
  const card = h.hand[handIndex];
  if (!card || state.winner || !canAfford(state, side, card)) return false;
  const def = card.def;
  if (def.kind === 'creature') {
    if (slot < 0 || h.board[slot]) return false;
  } else if (def.target && !target) return false;

  h.hand.splice(handIndex, 1);
  h.mana -= def.cost;
  if (side === 'you') state.stats.played += 1;
  emit(state, { type: 'play', side, id: card.id });

  if (def.kind === 'creature') {
    card.atk = def.atk; card.hp = def.hp; card.maxHp = def.hp;
    card.ready = hasKeyword(def, 'swift');
    card.justPlayed = true;
    h.board[slot] = card;
    say(state, `${side === 'you' ? 'You play' : state.keeper.name + ' plays'} ${def.name} (${def.atk}/${def.hp}).`);
    const spark = sparkAmount(def);
    if (spark) {
      say(state, `${def.name} sparks for ${spark}.`);
      damageHero(state, other(side), spark, 'spark');
    }
    return true;
  }

  say(state, `${side === 'you' ? 'You cast' : state.keeper.name + ' casts'} ${def.name}.`);
  const foe = other(side);
  if (def.spell === 'damage') {
    if (target.kind === 'hero') damageHero(state, target.side, def.amount, 'spell');
    else { const c = findCreature(state, target.side, target.uid); if (c) damageCreature(state, target.side, c, def.amount); }
  } else if (def.spell === 'bounce') {
    const c = findCreature(state, foe, target.uid);
    if (c) {
      state[foe].board[state[foe].board.indexOf(c)] = null;
      c.atk = c.def.atk; c.hp = c.def.hp;
      if (state[foe].hand.length < 8) state[foe].hand.push(c);
      say(state, `${c.def.name} is washed back to hand.`);
    }
  } else if (def.spell === 'destroy') {
    const c = findCreature(state, foe, target.uid);
    if (c) damageCreature(state, foe, c, 99);
  } else if (def.spell === 'buff') {
    const c = findCreature(state, side, target.uid);
    if (c) { c.atk += def.amount; c.hp += def.amount; c.maxHp += def.amount;
             emit(state, { type: 'buff', side, uid: c.uid }); }
  } else if (def.spell === 'draw') {
    for (let i = 0; i < def.amount; i++) drawCard(state, side);
  } else if (def.spell === 'heal') {
    h.hp = Math.min(h.maxHp, h.hp + def.amount);
    emit(state, { type: 'heal', side, amount: def.amount });
  } else if (def.spell === 'sweep') {
    for (const c of [...state[foe].board]) if (c) damageCreature(state, foe, c, def.amount);
  }
  checkWinner(state);
  return true;
}

export function attack(state, side, attackerUid, target) {
  const attacker = findCreature(state, side, attackerUid);
  if (!attacker || !attacker.ready || state.winner) return false;
  const legal = attackTargets(state, side).some((t) =>
    t.kind === target.kind && t.side === target.side && (t.kind === 'hero' || t.uid === target.uid));
  if (!legal) return false;
  attacker.ready = false;
  emit(state, { type: 'attack', side, uid: attackerUid, target });
  if (target.kind === 'hero') {
    say(state, `${attacker.def.name} strikes ${state[target.side].name} for ${attacker.atk}.`);
    damageHero(state, target.side, attacker.atk, 'attack');
    if (hasKeyword(attacker.def, 'leech')) {
      const h = state[side];
      h.hp = Math.min(h.maxHp, h.hp + attacker.atk);
      emit(state, { type: 'heal', side, amount: attacker.atk });
    }
  } else {
    const defender = findCreature(state, target.side, target.uid);
    if (!defender) return false;
    say(state, `${attacker.def.name} clashes with ${defender.def.name}.`);
    const back = defender.atk;
    damageCreature(state, target.side, defender, attacker.atk);
    if (back > 0) damageCreature(state, side, attacker, back);
    if (hasKeyword(attacker.def, 'leech')) {
      const h = state[side];
      h.hp = Math.min(h.maxHp, h.hp + attacker.atk);
      emit(state, { type: 'heal', side, amount: attacker.atk });
    }
  }
  checkWinner(state);
  return true;
}

// ---- Keeper AI -------------------------------------------------------------
// Greedy with a skill dial: low skill sometimes picks the second-best line,
// high skill trades efficiently, removes threats and finds lethal.
function aiPlayPhase(state) {
  const moves = [];
  let guard = 0;
  while (!state.winner && guard++ < 12) {
    const h = state.foe;
    const options = [];
    h.hand.forEach((card, i) => {
      if (!canAfford(state, 'foe', card)) return;
      const def = card.def;
      if (def.kind === 'creature') {
        const slot = freeSlot(state, 'foe');
        if (slot >= 0) options.push({ i, slot, score: def.atk * 1.4 + def.hp + def.cost * 0.6 +
          (hasKeyword(def, 'guard') ? 2 : 0) + sparkAmount(def) * 1.6 });
      } else if (def.spell === 'damage') {
        const kill = state.you.board.filter((c) => c && c.hp <= def.amount)
          .sort((a, b) => b.atk - a.atk)[0];
        if (kill) options.push({ i, target: { kind: 'creature', side: 'you', uid: kill.uid }, score: 6 + kill.atk });
        else if (state.you.hp <= def.amount) options.push({ i, target: { kind: 'hero', side: 'you' }, score: 99 });
        else options.push({ i, target: { kind: 'hero', side: 'you' }, score: 2.5 });
      } else if (def.spell === 'destroy' || def.spell === 'bounce') {
        const big = state.you.board.filter(Boolean).sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
        if (big && big.atk + big.hp >= 7) options.push({ i, target: { kind: 'creature', side: 'you', uid: big.uid }, score: 7 });
      } else if (def.spell === 'sweep') {
        const hits = state.you.board.filter((c) => c && c.hp <= def.amount).length;
        if (hits >= 2 || state.you.board.filter(Boolean).length >= 3) options.push({ i, score: 4 + hits * 2 });
      } else if (def.spell === 'buff') {
        const mine = h.board.filter(Boolean).sort((a, b) => b.hp - a.hp)[0];
        if (mine) options.push({ i, target: { kind: 'creature', side: 'foe', uid: mine.uid }, score: 4 });
      } else if (def.spell === 'draw') options.push({ i, score: 3.5 });
      else if (def.spell === 'heal') {
        if (h.hp <= h.maxHp - 5) options.push({ i, score: 4 });
      }
    });
    if (!options.length) break;
    options.sort((a, b) => b.score - a.score);
    const skill = state.keeper.skill;
    const pick = (options.length > 1 && state.rng() > skill) ? options[1] : options[0];
    if (!playCard(state, 'foe', pick.i, pick.slot ?? -1, pick.target || null)) break;
    moves.push('play');
  }
  return moves;
}

function aiAttackPhase(state) {
  let guard = 0;
  while (!state.winner && guard++ < 8) {
    const ready = state.foe.board.filter((c) => c && c.ready && c.atk > 0);
    if (!ready.length) break;
    const attacker = ready.sort((a, b) => b.atk - a.atk)[0];
    const targets = attackTargets(state, 'foe');
    const heroTarget = targets.find((t) => t.kind === 'hero');
    const creatureTargets = targets.filter((t) => t.kind === 'creature')
      .map((t) => ({ t, c: findCreature(state, 'you', t.uid) }));
    const lethal = heroTarget && ready.reduce((sum, c) => sum + c.atk, 0) >= state.you.hp;
    let chosen = null;
    if (lethal) chosen = heroTarget;
    else {
      const goodTrade = creatureTargets
        .filter(({ c }) => c.hp <= attacker.atk && (c.atk >= attacker.hp || c.atk >= 4))
        .sort((a, b) => b.c.atk - a.c.atk)[0];
      const mustClear = creatureTargets.some(({ c }) => hasKeyword(c.def, 'guard'));
      if (goodTrade && (mustClear || state.rng() < state.keeper.skill)) chosen = goodTrade.t;
      else if (mustClear) chosen = creatureTargets.sort((a, b) => a.c.hp - b.c.hp)[0].t;
      else if (heroTarget) chosen = heroTarget;
      else if (creatureTargets.length) chosen = creatureTargets[0].t;
    }
    if (!chosen || !attack(state, 'foe', attacker.uid, chosen)) break;
  }
}

// One full Keeper turn, returned as steps so the UI can pace the animation.
export function keeperTurnSteps(state) {
  return [
    () => { startTurn(state, 'foe'); },
    () => { aiPlayPhase(state); },
    () => { aiAttackPhase(state); },
    () => { if (!state.winner) startTurn(state, 'you'); },
  ];
}
