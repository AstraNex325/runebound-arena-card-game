// Runebound Arena — rival AI: five difficulty tiers that play cards,
// pick targets, trade or go face, and use hero powers. Higher tiers
// look for lethal, respect Guard/Venom/Thorns and hold removal.

import { CARD_BY_ID } from './cards.js';
import {
  attack, attackTargets, canAttack, heroOf, legalTargets,
  needsTarget, other, playCard, useHeroPower,
} from './engine.js';

function creatureValue(c) {
  let v = c.atk * 2 + c.hp;
  if (c.kw.includes('Guard')) v += 3;
  if (c.kw.includes('Venom')) v += 4;
  if (c.kw.includes('Fury')) v += 3;
  if (c.kw.includes('Lifesteal')) v += 2;
  if (c.shieldUp) v += 2;
  if (c.stealthUp) v += 1;
  return v;
}

function pickSpellTarget(battle, side, card, diff) {
  const targets = legalTargets(battle, side, card);
  if (!targets.length) return null;
  const foeSide = other(side);
  const foe = heroOf(battle, foeSide);
  const amount = card.effect.startsWith('dmg:') ? parseInt(card.effect.slice(4), 10) : 0;
  if (card.effect.startsWith('buff:')) {
    const mine = heroOf(battle, side).board;
    if (!mine.length) return null;
    const best = [...mine].sort((a, b) => creatureValue(b) - creatureValue(a))[0];
    return { side, uid: best.uid };
  }
  // Lethal first.
  if (amount >= foe.life + foe.armor) return { side: foeSide, uid: 'hero' };
  const killable = foe.board.filter((c) => !c.kw.includes('Ward') && !c.stealthUp && !c.shieldUp && c.hp <= amount);
  if (killable.length && diff >= 2) {
    const best = killable.sort((a, b) => creatureValue(b) - creatureValue(a))[0];
    return { side: foeSide, uid: best.uid };
  }
  if (diff >= 3 && foe.board.length) {
    const biggest = [...foe.board].filter((c) => !c.kw.includes('Ward') && !c.stealthUp)
      .sort((a, b) => creatureValue(b) - creatureValue(a))[0];
    if (biggest && creatureValue(biggest) >= 9) return { side: foeSide, uid: biggest.uid };
  }
  return { side: foeSide, uid: 'hero' };
}

function playPhase(battle, side, diff, steps) {
  const hero = heroOf(battle, side);
  let guard = 0;
  while (!battle.over && guard++ < 12) {
    const playable = hero.hand
      .map((id, index) => ({ card: CARD_BY_ID[id], index }))
      .filter(({ card }) => card.cost <= hero.mana)
      .filter(({ card }) => card.type !== 'creature' || hero.board.length < 6)
      .filter(({ card }) => !(card.effect.startsWith('buff:') && hero.board.length === 0))
      .filter(({ card }) => !(diff >= 4 && (card.effect.startsWith('aoe:') || card.effect === 'freezeall')
        && heroOf(battle, other(side)).board.length === 0));
    if (!playable.length) break;
    // Curve out: most expensive first, but keep cheap resonance pairs together.
    playable.sort((a, b) => b.card.cost - a.card.cost);
    const pick = diff <= 1 && battle.rng() < 0.4
      ? playable[Math.floor(battle.rng() * playable.length)]
      : playable[0];
    const target = needsTarget(pick.card) ? pickSpellTarget(battle, side, pick.card, diff) : null;
    if (needsTarget(pick.card) && !target) break;
    if (!playCard(battle, side, pick.index, target)) break;
    steps.push({ kind: 'play', cardId: pick.card.id });
  }
}

function attackPhase(battle, side, diff, steps) {
  const hero = heroOf(battle, side);
  const foe = heroOf(battle, other(side));
  let guard = 0;
  while (!battle.over && guard++ < 20) {
    const ready = hero.board.filter((c) => canAttack(battle, side, c));
    if (!ready.length) break;
    const totalAtk = ready.reduce((sum, c) => sum + c.atk * c.attacksLeft, 0);
    const guards = foe.board.filter((c) => c.kw.includes('Guard') && !c.stealthUp);
    const lethal = diff >= 2 && guards.length === 0 && totalAtk >= foe.life + foe.armor;
    const attacker = [...ready].sort((a, b) => b.atk - a.atk)[0];
    const targets = attackTargets(battle, side);
    let target = targets.find((t) => t.uid === 'hero') || targets[0];

    if (!lethal && diff >= 2) {
      // Favourable trades: kill something bigger without dying, or Venom anything.
      const trades = targets.filter((t) => t.uid !== 'hero')
        .map((t) => ({ t, defender: foe.board.find((c) => c.uid === t.uid) }))
        .filter(({ defender }) => defender && !defender.shieldUp
          && (defender.hp <= attacker.atk || attacker.kw.includes('Venom'))
          && (defender.atk < attacker.hp || creatureValue(defender) > creatureValue(attacker) + 3));
      if (trades.length) {
        trades.sort((a, b) => creatureValue(b.defender) - creatureValue(a.defender));
        target = trades[0].t;
      } else if (guards.length) {
        target = targets[0];
      } else if (diff >= 4 && foe.board.some((c) => c.kw.includes('Lifesteal') || c.atk >= 6)) {
        const threat = foe.board.filter((c) => !c.stealthUp).sort((a, b) => creatureValue(b) - creatureValue(a))[0];
        if (threat) target = { side: other(side), uid: threat.uid };
      }
    } else if (guards.length) {
      target = targets[0];
    }
    if (!attack(battle, side, attacker.uid, target)) break;
    steps.push({ kind: 'attack', uid: attacker.uid });
  }
}

// Runs one full AI turn synchronously, returning the steps taken so the
// renderer can replay them with animation and sound.
export function aiTakeTurn(battle, side, difficulty) {
  const steps = [];
  const hero = heroOf(battle, side);
  playPhase(battle, side, difficulty, steps);
  attackPhase(battle, side, difficulty, steps);
  if (!battle.over && hero.mana >= hero.power.cost && !hero.powerUsed) {
    const target = hero.faction === 'ember'
      ? pickSpellTarget(battle, side, { effect: 'dmg:1' }, difficulty)
      : null;
    if (useHeroPower(battle, side, target)) steps.push({ kind: 'power' });
  }
  // Second play phase: hero power or Echo may have opened new lines.
  playPhase(battle, side, difficulty, steps);
  attackPhase(battle, side, difficulty, steps);
  return steps;
}
