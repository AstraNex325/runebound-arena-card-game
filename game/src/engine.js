// Runebound Arena — battle engine: turns, mana, combat, keywords,
// spell effects, relics, elemental resonance and boss mechanics.

import { CARD_BY_ID } from './cards.js';
import { HERO_POWERS } from './rivals.js';

let UID = 1;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(ids, rng) {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function makeCreature(cardId) {
  const card = CARD_BY_ID[cardId];
  return {
    uid: UID++, cardId, atk: card.atk, hp: card.hp, maxHp: card.hp,
    kw: [...card.kw], sick: !card.kw.includes('Rush'),
    attacksLeft: 0, frozen: false,
    shieldUp: card.kw.includes('Shield'),
    stealthUp: card.kw.includes('Stealth'),
  };
}

export function makeHero({ name, title, glyph, faction, life, deckIds, rng }) {
  return {
    name, title: title || '', glyph: glyph || '♟', faction,
    life, maxLife: life, armor: 0, mana: 0, maxMana: 0,
    hand: [], deck: shuffled(deckIds, rng), board: [], relics: [],
    powerUsed: false, fatigue: 0, power: HERO_POWERS[faction],
  };
}

export function createBattle({ mode, you, foe, rng, boss = '', first = 'you' }) {
  const battle = {
    mode, you, foe, rng, boss, turn: 1, active: first,
    over: false, winner: null, log: [], events: [],
    comboFaction: null, comboCount: 0, resonance: 0, cardsPlayed: 0,
    damageDealt: 0, creaturesSlain: 0, startedAt: Date.now(),
  };
  drawCards(battle, you, 4);
  drawCards(battle, foe, 4);
  // Opening-hand guarantee: everyone starts with a card they can play early.
  for (const hero of [you, foe]) {
    if (hero.hand.length && !hero.hand.some((id) => CARD_BY_ID[id].cost <= 2)) {
      const idx = hero.deck.findIndex((id) => CARD_BY_ID[id].cost <= 2);
      if (idx >= 0) {
        hero.deck.push(hero.hand[0]);
        hero.hand[0] = hero.deck.splice(idx, 1)[0];
      }
    }
  }
  logLine(battle, `⚔ ${you.name} vs ${foe.name} — ${modeLabel(mode)}`);
  beginTurn(battle, first, true);
  return battle;
}

export function modeLabel(mode) {
  return { campaign: 'Campaign', draft: 'Draft Arena', daily: 'Daily Duel', endless: 'Endless Waves', puzzle: 'Puzzle Duel', hotseat: 'Hotseat Duel' }[mode] || 'Duel';
}

export function logLine(battle, text) {
  battle.log.push(text);
  if (battle.log.length > 40) battle.log.shift();
}

export function other(side) { return side === 'you' ? 'foe' : 'you'; }
export function heroOf(battle, side) { return side === 'you' ? battle.you : battle.foe; }

export function drawCards(battle, hero, n) {
  for (let i = 0; i < n; i++) {
    if (hero.deck.length === 0) {
      hero.fatigue += 1;
      damageHero(battle, hero, hero.fatigue, null);
      logLine(battle, `☠ ${hero.name} takes ${hero.fatigue} fatigue damage.`);
    } else if (hero.hand.length < 10) {
      hero.hand.push(hero.deck.pop());
    }
  }
}

function relicIds(hero) { return hero.relics.map((r) => r.effect || r.id); }
export function hasRelic(hero, key) {
  return hero.relics.some((r) => r.effect === key || r.id === key);
}

export function beginTurn(battle, side, opening = false) {
  const hero = heroOf(battle, side);
  battle.active = side;
  battle.comboFaction = null;
  battle.comboCount = 0;
  if (!opening || side === 'foe') hero.maxMana = Math.min(10, hero.maxMana + 1);
  if (opening && side === 'you') hero.maxMana = 1;
  if (battle.boss === 'runelich' && side === 'foe' && hero.life < 15) hero.maxMana = Math.min(10, hero.maxMana + 1);
  hero.mana = hero.maxMana + (hasRelic(hero, 'relic:mana') ? 1 : 0);
  hero.powerUsed = false;
  for (const c of hero.board) {
    c.sick = false;
    c.attacksLeft = c.frozen ? 0 : (c.kw.includes('Fury') ? 2 : 1);
    c.frozen = false;
  }
  if (!opening) drawCards(battle, hero, 1);
  if (hasRelic(hero, 'relic:heal')) healHero(battle, hero, 2);
  if (hasRelic(hero, 'relic:draw') || hasRelic(hero, 'dr-pearl')) drawCards(battle, hero, 1);
  if (hasRelic(hero, 'relic:armor')) hero.armor += 2;
  if (hasRelic(hero, 'relic:grow') && hero.board.length) {
    const c = hero.board[Math.floor(battle.rng() * hero.board.length)];
    c.atk += 1; c.hp += 1; c.maxHp += 1;
  }
  if (hasRelic(hero, 'relic:freeze')) {
    const foes = heroOf(battle, other(side)).board;
    if (foes.length) foes[Math.floor(battle.rng() * foes.length)].frozen = true;
  }
  if (battle.boss === 'tidequeen' && side === 'foe' && !opening) healHero(battle, hero, 2);
  logLine(battle, `— Turn ${battle.turn}: ${hero.name} (${hero.mana} mana) —`);
  checkOver(battle);
}

export function endTurn(battle, side) {
  const hero = heroOf(battle, side);
  const foe = heroOf(battle, other(side));
  if (hasRelic(hero, 'relic:burn') || hasRelic(hero, 'dr-crown')) damageHero(battle, foe, 1, null);
  if (hasRelic(hero, 'relic:drain')) { damageHero(battle, foe, 1, null); healHero(battle, hero, 1); }
  if (battle.boss === 'embermaw' && side === 'foe') {
    damageHero(battle, foe, 1, null);
    logLine(battle, '🐉 Embermaw scorches you for 1.');
  }
  if (battle.boss === 'runelich' && side === 'foe') {
    damageHero(battle, foe, 1, null); healHero(battle, hero, 1);
    logLine(battle, '☠ The Rune Lich drains 1 life.');
  }
  if (checkOver(battle)) return;
  if (side === 'foe') battle.turn += 1;
  beginTurn(battle, other(side));
}

export function healHero(battle, hero, amount) {
  const before = hero.life;
  hero.life = Math.min(hero.maxLife, hero.life + amount);
  if (hero.life > before) battle.events.push({ kind: 'heal', side: hero === battle.you ? 'you' : 'foe', amount: hero.life - before });
}

export function damageHero(battle, hero, amount, source) {
  let left = amount;
  if (hero.armor > 0) { const soaked = Math.min(hero.armor, left); hero.armor -= soaked; left -= soaked; }
  hero.life -= left;
  battle.events.push({ kind: 'hero-damage', side: hero === battle.you ? 'you' : 'foe', amount: left });
  if (source && hero === battle.foe) battle.damageDealt += left;
  checkOver(battle);
  return left;
}

export function damageCreature(battle, owner, creature, amount, source) {
  if (amount <= 0) return 0;
  if (creature.shieldUp) {
    creature.shieldUp = false;
    battle.events.push({ kind: 'shield', uid: creature.uid, amount: 0 });
    logLine(battle, `🛡 ${CARD_BY_ID[creature.cardId].name}'s Shield absorbs the hit.`);
    return 0;
  }
  let dealt = amount;
  if (creature.kw.includes('Armor')) dealt = Math.max(1, amount - 1);
  creature.hp -= dealt;
  battle.events.push({ kind: 'damage', uid: creature.uid, amount: dealt });
  if (source && source.kw && source.kw.includes('Venom')) creature.hp = Math.min(creature.hp, 0);
  return dealt;
}

export function sweepDead(battle) {
  for (const side of ['you', 'foe']) {
    const hero = heroOf(battle, side);
    const dead = hero.board.filter((c) => c.hp <= 0);
    for (const c of dead) {
      logLine(battle, `☠ ${CARD_BY_ID[c.cardId].name} falls.`);
      battle.events.push({ kind: 'death', uid: c.uid });
      if (side === 'foe') battle.creaturesSlain += 1;
    }
    hero.board = hero.board.filter((c) => c.hp > 0);
  }
  checkOver(battle);
}

export function checkOver(battle) {
  if (battle.over) return true;
  if (battle.foe.life <= 0 || battle.you.life <= 0) {
    battle.over = true;
    battle.winner = battle.foe.life <= 0 && battle.you.life > 0 ? 'you'
      : battle.you.life <= 0 && battle.foe.life > 0 ? 'foe' : 'draw';
    logLine(battle, battle.winner === 'you' ? '🏆 Victory!' : battle.winner === 'foe' ? '💀 Defeat.' : '🤝 Draw.');
    return true;
  }
  return false;
}

export function spellBonus(hero) {
  return (hasRelic(hero, 'relic:spell') ? 1 : 0) + (hasRelic(hero, 'dr-rod') ? 1 : 0);
}

export function needsTarget(card) {
  if (card.type === 'spell' && /^dmg:/.test(card.effect)) return 'any';
  if (card.type === 'spell' && card.effect.startsWith('buff:')) return 'ally';
  return null;
}

export function legalTargets(battle, side, card) {
  const kind = needsTarget(card);
  if (!kind) return [];
  const foe = heroOf(battle, other(side));
  const me = heroOf(battle, side);
  if (kind === 'ally') return me.board.map((c) => ({ side, uid: c.uid }));
  const targets = [{ side: other(side), uid: 'hero' }, { side, uid: 'hero' }];
  for (const c of foe.board) if (!c.kw.includes('Ward') && !c.stealthUp) targets.push({ side: other(side), uid: c.uid });
  for (const c of me.board) targets.push({ side, uid: c.uid });
  return targets;
}

export function playCard(battle, side, handIndex, target = null) {
  const hero = heroOf(battle, side);
  const foe = heroOf(battle, other(side));
  const cardId = hero.hand[handIndex];
  if (!cardId) return false;
  const card = CARD_BY_ID[cardId];
  if (card.cost > hero.mana) return false;
  if (card.type === 'creature' && hero.board.length >= 6) return false;
  hero.hand.splice(handIndex, 1);
  hero.mana -= card.cost;
  battle.cardsPlayed += 1;

  // Elemental resonance: a second card of the same faction in one turn sings.
  let resonanceBonus = 0;
  if (side === battle.active) {
    if (battle.comboFaction === card.faction) {
      battle.comboCount += 1;
      if (battle.comboCount >= 2) {
        resonanceBonus = 1;
        battle.resonance += 1;
        logLine(battle, `✧ Elemental Resonance! ${card.faction} combo x${battle.comboCount} (+1 power).`);
        battle.events.push({ kind: 'resonance', side, amount: battle.comboCount });
      }
    } else {
      battle.comboFaction = card.faction;
      battle.comboCount = 1;
    }
  }

  logLine(battle, `${card.glyph} ${hero.name} plays ${card.name} (${card.cost}).`);
  battle.events.push({ kind: 'play', side, cardId });

  if (card.type === 'creature') {
    const creature = makeCreature(cardId);
    if (hasRelic(hero, 'relic:atk') || hasRelic(hero, 'dr-whetstone')) creature.atk += 1;
    creature.attacksLeft = creature.sick ? 0 : (creature.kw.includes('Fury') ? 2 : 1);
    hero.board.push(creature);
    if (card.kw.includes('Echo')) hero.hand.push(cardId);
    if (card.kw.includes('Rally')) {
      for (const ally of hero.board) if (ally !== creature) { ally.atk += 1; ally.hp += 1; ally.maxHp += 1; }
    }
    if (card.kw.includes('Frostbite') && foe.board.length) {
      const strongest = [...foe.board].sort((a, b) => b.atk - a.atk)[0];
      strongest.frozen = true;
      logLine(battle, `❄ ${CARD_BY_ID[strongest.cardId].name} is frozen.`);
    }
    if (card.effect) applyEffect(battle, side, card, target, resonanceBonus, creature);
  } else if (card.type === 'relic') {
    hero.relics.push({ id: card.id, name: card.name, glyph: card.glyph, effect: card.effect });
    logLine(battle, `⌂ Relic bound: ${card.name}.`);
  } else {
    applyEffect(battle, side, card, target, resonanceBonus, null);
  }

  if (battle.cardsPlayed === 1 && hasRelic(hero, 'relic:echo')) hero.hand.push(cardId);
  sweepDead(battle);
  return true;
}

export function applyEffect(battle, side, card, target, bonus = 0, source = null) {
  const hero = heroOf(battle, side);
  const foe = heroOf(battle, other(side));
  const eff = card.effect;
  const power = spellBonus(hero) + bonus;
  const hitTarget = (amount) => {
    if (!target) { damageHero(battle, foe, amount, source); return; }
    if (target.uid === 'hero') damageHero(battle, heroOf(battle, target.side), amount, source);
    else {
      const owner = heroOf(battle, target.side);
      const creature = owner.board.find((c) => c.uid === target.uid);
      if (creature) damageCreature(battle, owner, creature, amount, source);
    }
  };

  if (eff.startsWith('dmg:')) {
    const rest = eff.slice(4);
    const drawAfter = rest.endsWith('draw');
    hitTarget(parseInt(rest, 10) + power);
    if (drawAfter) drawCards(battle, hero, 1);
  } else if (eff.startsWith('aoe:')) {
    const amount = parseInt(eff.slice(4), 10) + power;
    for (const c of [...foe.board]) damageCreature(battle, foe, c, amount, source);
  } else if (eff.startsWith('draw:')) {
    drawCards(battle, hero, parseInt(eff.slice(5), 10));
  } else if (eff.startsWith('heal:')) {
    healHero(battle, hero, parseInt(eff.slice(5), 10) + bonus);
  } else if (eff.startsWith('buff:')) {
    const [, a, h] = eff.split(':').map(Number);
    const creature = target && target.uid !== 'hero'
      ? hero.board.find((c) => c.uid === target.uid)
      : hero.board[hero.board.length - 1];
    if (creature) { creature.atk += a; creature.hp += h; creature.maxHp += h; }
  } else if (eff.startsWith('summon:')) {
    const [, summonId, count] = eff.split(':');
    for (let i = 0; i < Number(count) && hero.board.length < 6; i++) {
      const c = makeCreature(summonId);
      c.sick = true;
      hero.board.push(c);
    }
  } else if (eff === 'freezeall') {
    for (const c of foe.board) c.frozen = true;
    logLine(battle, '❄ The enemy board freezes solid.');
  } else if (eff === 'destroy') {
    const strongest = [...foe.board].sort((a, b) => b.atk + b.hp - (a.atk + a.hp))[0];
    if (strongest) strongest.hp = 0;
  } else if (eff === 'hex') {
    const weak = [...foe.board].filter((c) => c.hp <= 3).sort((a, b) => b.atk - a.atk)[0];
    if (weak) weak.hp = 0;
  } else if (eff === 'bounce') {
    const strongest = [...foe.board].sort((a, b) => b.atk - a.atk)[0];
    if (strongest) {
      foe.board = foe.board.filter((c) => c !== strongest);
      if (foe.hand.length < 10) foe.hand.push(strongest.cardId);
    }
  } else if (eff.startsWith('drain:')) {
    const amount = parseInt(eff.slice(6), 10) + power;
    damageHero(battle, foe, amount, source);
    healHero(battle, hero, amount);
  } else if (eff.startsWith('armor:')) {
    hero.armor += parseInt(eff.slice(6), 10) + bonus;
  } else if (eff.startsWith('mana:')) {
    hero.mana += parseInt(eff.slice(5), 10);
  }
  sweepDead(battle);
}

export function canAttack(battle, side, creature) {
  return !battle.over && battle.active === side && !creature.sick
    && creature.attacksLeft > 0 && creature.atk > 0;
}

export function attackTargets(battle, side) {
  const foe = heroOf(battle, other(side));
  const guards = foe.board.filter((c) => c.kw.includes('Guard') && !c.stealthUp);
  if (guards.length) return guards.map((c) => ({ side: other(side), uid: c.uid }));
  const targets = foe.board.filter((c) => !c.stealthUp).map((c) => ({ side: other(side), uid: c.uid }));
  targets.push({ side: other(side), uid: 'hero' });
  return targets;
}

export function attack(battle, side, attackerUid, target) {
  const hero = heroOf(battle, side);
  const foe = heroOf(battle, other(side));
  const attacker = hero.board.find((c) => c.uid === attackerUid);
  if (!attacker || !canAttack(battle, side, attacker)) return false;
  attacker.attacksLeft -= 1;
  attacker.stealthUp = false;
  const attackerName = CARD_BY_ID[attacker.cardId].name;
  battle.events.push({ kind: 'attack', uid: attacker.uid, targetUid: target.uid });

  if (target.uid === 'hero') {
    damageHero(battle, foe, attacker.atk, attacker);
    logLine(battle, `⚔ ${attackerName} strikes ${foe.name} for ${attacker.atk}.`);
    if (attacker.kw.includes('Lifesteal')) healHero(battle, hero, attacker.atk);
    if (hasRelic(foe, 'relic:thorns')) damageCreature(battle, hero, attacker, 1, null);
  } else {
    const defender = foe.board.find((c) => c.uid === target.uid);
    if (!defender) return false;
    const defenderName = CARD_BY_ID[defender.cardId].name;
    const dealt = damageCreature(battle, foe, defender, attacker.atk, attacker);
    logLine(battle, `⚔ ${attackerName} hits ${defenderName} for ${attacker.atk}.`);
    if (attacker.kw.includes('Lifesteal')) healHero(battle, hero, dealt);
    if (attacker.kw.includes('Pierce') && defender.hp < 0) {
      damageHero(battle, foe, -defender.hp, attacker);
      logLine(battle, `➶ Pierce carries ${-defender.hp} through to ${foe.name}.`);
    }
    if (defender.atk > 0) damageCreature(battle, hero, attacker, defender.atk, defender);
    if (defender.kw.includes('Thorns')) damageCreature(battle, hero, attacker, 1, defender);
    if (defender.kw.includes('Lifesteal')) healHero(battle, foe, defender.atk);
  }
  sweepDead(battle);
  return true;
}

export function useHeroPower(battle, side, target = null) {
  const hero = heroOf(battle, side);
  const foe = heroOf(battle, other(side));
  if (hero.powerUsed || hero.mana < hero.power.cost || battle.over) return false;
  hero.mana -= hero.power.cost;
  hero.powerUsed = true;
  logLine(battle, `${hero.power.glyph} ${hero.name} uses ${hero.power.name}.`);
  battle.events.push({ kind: 'power', side });
  switch (hero.faction) {
    case 'ember':
      if (target && target.uid !== 'hero') {
        const owner = heroOf(battle, target.side);
        const c = owner.board.find((x) => x.uid === target.uid);
        if (c) damageCreature(battle, owner, c, 1, null);
      } else damageHero(battle, foe, 1, null);
      break;
    case 'tide': healHero(battle, hero, 2); break;
    case 'thorn':
      if (hero.board.length < 6) { const c = makeCreature('thorn-sprout'); c.sick = true; hero.board.push(c); }
      break;
    case 'storm': damageHero(battle, foe, 1, null); break;
    case 'frost': hero.armor += 2; break;
    case 'void': damageHero(battle, foe, 1, null); healHero(battle, hero, 1); break;
    default: break;
  }
  sweepDead(battle);
  return true;
}

export function battleScore(battle) {
  return battle.damageDealt * 10 + battle.creaturesSlain * 25
    + Math.max(0, battle.you.life) * 5 + battle.resonance * 15
    + (battle.winner === 'you' ? 200 : 0);
}
