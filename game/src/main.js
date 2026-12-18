// Runebound Arena — game state, mode flow (campaign, draft, daily,
// endless, puzzles, hotseat), input, AI turns, save data and shot staging.

import { CARDS, CARD_BY_ID, PRESET_DECKS, factionDeck } from './cards.js';
import { DRAFT_RELICS, PUZZLES, RIVALS } from './rivals.js';
import {
  attack, attackTargets, createBattle, endTurn, heroOf, legalTargets,
  makeCreature, makeHero, mulberry32, needsTarget, playCard, shuffled,
  useHeroPower, battleScore,
} from './engine.js';
import { aiTakeTurn } from './ai.js';
import { battleHTML, codexHTML, draftHTML, helpHTML, lobbyHTML, passHTML, resultHTML } from './render.js';
import { sfx, setMuted } from './audio.js';

const SAVE_KEY = 'runebound-arena-save-v1';
const stage = document.getElementById('stage');

function defaultSave() {
  return {
    stars: Array(12).fill(0),
    collection: CARDS.filter((c) => c.rarity === 'common').slice(0, 12).map((c) => c.id),
    achievements: [],
    puzzlesSolved: [],
    stats: { wins: 0, losses: 0, resonance: 0, bestWave: 0, draftBest: 0 },
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { ...defaultSave(), ...JSON.parse(raw) };
  } catch { /* fresh save */ }
  return defaultSave();
}

const S = {
  screen: 'lobby', save: loadSave(), deckId: 'ember-rush',
  battle: null, perspective: 'you', selected: null, legalTargets: [],
  aiThinking: false, taunt: '', overlay: null, muted: false,
  rivalIndex: 0, mode: 'campaign', draft: null, endless: null,
  puzzleIndex: 0, result: null, resultRecorded: false, toast: '',
  hotseatPass: null, difficulty: 2, dailySeed: 0,
};
window.__runebound = S;

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.save)); } catch { /* private mode */ }
}

function toast(text) {
  S.toast = text;
  render();
  setTimeout(() => { if (S.toast === text) { S.toast = ''; render(); } }, 3400);
}

function grantAchievement(id) {
  if (!S.save.achievements.includes(id)) {
    S.save.achievements.push(id);
    sfx.unlock();
    toast(`🏆 Achievement unlocked!`);
    persist();
  }
}

function collectCard(cardId) {
  if (!S.save.collection.includes(cardId)) {
    S.save.collection.push(cardId);
    if (S.save.collection.length >= 40) grantAchievement('collector');
    persist();
    return CARD_BY_ID[cardId];
  }
  return null;
}

function render() {
  let html = '';
  if (S.screen === 'lobby') html = lobbyHTML(S);
  else if (S.screen === 'battle') html = battleHTML(S);
  else if (S.screen === 'draft') html = draftHTML(S);
  else if (S.screen === 'result') html = resultHTML(S);
  else if (S.screen === 'pass') html = passHTML(S.hotseatPass);
  if (S.overlay === 'codex') html += codexHTML(S);
  if (S.overlay === 'help') html += helpHTML();
  if (S.toast) html += `<div class="toast">${S.toast}</div>`;
  stage.innerHTML = html;
  drainEvents();
}

function drainEvents() {
  if (!S.battle || S.screen !== 'battle') return;
  const events = S.battle.events.splice(0);
  for (const ev of events) {
    if (ev.kind === 'hero-damage' && ev.amount > 0) { floater(`-${ev.amount}`, 'dmg', ev.side); sfx.hurt(); }
    else if (ev.kind === 'damage' && ev.amount > 0) floater(`-${ev.amount}`, 'dmg', 'mid');
    else if (ev.kind === 'heal') { floater(`+${ev.amount}`, 'heal', ev.side); sfx.heal(); }
    else if (ev.kind === 'resonance') { floater(`✧ RESONANCE x${ev.amount}`, 'info', 'mid'); sfx.resonance(); }
    else if (ev.kind === 'play') sfx.play();
    else if (ev.kind === 'attack') sfx.attack();
    else if (ev.kind === 'death') sfx.death();
    else if (ev.kind === 'shield') sfx.shield();
    else if (ev.kind === 'power') sfx.power();
  }
}

function floater(text, kind, where) {
  const el = document.createElement('div');
  el.className = `floater ${kind}`;
  el.textContent = text;
  const x = 38 + Math.random() * 24;
  const y = where === 'foe' ? 12 : where === 'you' ? 68 : 40;
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

// ---------- battle setup ----------

function playerDeck() {
  return PRESET_DECKS.find((d) => d.id === S.deckId) || PRESET_DECKS[0];
}

function startBattle({ mode, rival, playerLife = 30, playerDeckIds = null, playerFaction = null, playerName = 'You, Runebound Champion', difficulty = 2, seed = null, draftRelics = [], bonusLife = 0 }) {
  const rng = mulberry32(seed !== null ? seed : (Date.now() % 2147483647));
  const deck = playerDeck();
  const you = makeHero({
    name: playerName, title: 'Runebound Champion', glyph: '♛',
    faction: playerFaction || deck.faction, life: playerLife + bonusLife,
    deckIds: playerDeckIds || deck.cards, rng,
  });
  const foe = makeHero({
    name: rival.name, title: rival.title, glyph: rival.glyph,
    faction: rival.faction, life: rival.life,
    deckIds: rival.deckIds || factionDeck(rival.faction, rival.diff), rng,
  });
  for (const relic of draftRelics) you.relics.push({ id: relic.id, name: relic.name, glyph: relic.glyph, effect: relic.id });
  if (draftRelics.some((r) => r.id === 'dr-aegis')) you.armor += 4;
  S.battle = createBattle({ mode, you, foe, rng, boss: rival.boss || '' });
  if (draftRelics.some((r) => r.id === 'dr-seed')) {
    const sprout = makeCreature('thorn-sprout');
    sprout.sick = true;
    you.board.push(sprout);
  }
  if (draftRelics.some((r) => r.id === 'dr-rune')) you.hand.push(you.deck.pop());
  if (rival.boss === 'tidequeen') {
    const turtle = makeCreature('tide-turtle');
    turtle.sick = true;
    foe.board.push(turtle);
  }
  S.mode = mode;
  S.difficulty = difficulty;
  S.taunt = rival.taunt || '';
  S.perspective = 'you';
  S.selected = null;
  S.legalTargets = [];
  S.resultRecorded = false;
  S.screen = 'battle';
  sfx.turn();
  render();
}

function startCampaign(index) {
  S.rivalIndex = index;
  const rival = RIVALS[index];
  startBattle({ mode: 'campaign', rival, difficulty: rival.diff });
}

function startDaily() {
  const now = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  S.dailySeed = seed;
  const rng = mulberry32(seed);
  const rival = RIVALS[Math.floor(rng() * RIVALS.length)];
  startBattle({
    mode: 'daily', difficulty: 3, seed,
    rival: { ...rival, name: `${rival.name} (Daily)`, life: rival.life + 4, boss: '' },
  });
  toast(`☀ Daily Duel ${now.toISOString().slice(0, 10)} — same rival for everyone today.`);
}

function startEndless(wave = 1, carryLife = 30, score = 0) {
  S.endless = { wave, score };
  const base = RIVALS[(wave - 1) % RIVALS.length];
  startBattle({
    mode: 'endless', difficulty: Math.min(5, 1 + Math.floor(wave / 2)),
    playerLife: 30, bonusLife: Math.max(0, carryLife - 30),
    rival: { ...base, name: `${base.name} · Wave ${wave}`, life: base.life + wave * 2, boss: wave % 4 === 0 ? base.boss : '' },
  });
  if (carryLife < 30) S.battle.you.life = carryLife;
  render();
}

function startPuzzle(index) {
  S.puzzleIndex = index;
  const puzzle = PUZZLES[index];
  const rng = mulberry32(1000 + index);
  const you = makeHero({ name: 'You, Puzzle Solver', title: puzzle.name, glyph: '◉', faction: 'void', life: 20, deckIds: [], rng });
  const foe = makeHero({ name: 'The Puzzle Keeper', title: 'Find lethal this turn', glyph: '☠', faction: 'void', life: puzzle.enemyLife, deckIds: [], rng });
  S.battle = createBattle({ mode: 'puzzle', you, foe, rng });
  // Puzzle state is exact: undo the opening draw/fatigue from empty decks.
  you.life = 20; you.fatigue = 0; you.deck = [];
  foe.life = puzzle.enemyLife; foe.fatigue = 0; foe.deck = [];
  S.battle.over = false; S.battle.winner = null;
  you.hand = [...puzzle.hand];
  you.mana = puzzle.mana;
  you.maxMana = puzzle.mana;
  you.board = puzzle.yourBoard.map(([id, atk, hp]) => {
    const c = makeCreature(id);
    c.atk = atk; c.hp = hp; c.maxHp = hp; c.sick = false;
    c.attacksLeft = c.kw.includes('Fury') ? 2 : 1;
    return c;
  });
  foe.board = puzzle.enemyBoard.map(([id, atk, hp]) => {
    const c = makeCreature(id);
    c.atk = atk; c.hp = hp; c.maxHp = hp; c.sick = false;
    return c;
  });
  foe.hand = ['void-acolyte', 'void-shade'];
  S.mode = 'puzzle';
  S.taunt = `💡 ${puzzle.hint}`;
  S.perspective = 'you';
  S.selected = null;
  S.legalTargets = [];
  S.resultRecorded = false;
  S.screen = 'battle';
  render();
}

function startHotseat() {
  const rng = mulberry32(Date.now() % 2147483647);
  const p1 = makeHero({ name: 'Player One', title: 'Ember Rush', glyph: '♨', faction: 'ember', life: 30, deckIds: PRESET_DECKS[0].cards, rng });
  const p2 = makeHero({ name: 'Player Two', title: 'Tide Control', glyph: '≋', faction: 'tide', life: 30, deckIds: PRESET_DECKS[1].cards, rng });
  S.battle = createBattle({ mode: 'hotseat', you: p1, foe: p2, rng });
  S.mode = 'hotseat';
  S.taunt = 'Two champions, one keyboard. May the best rune win.';
  S.perspective = 'you';
  S.selected = null;
  S.legalTargets = [];
  S.resultRecorded = false;
  S.screen = 'battle';
  render();
}

// ---------- draft arena ----------

function draftChoices() {
  const rng = S.draft.rng;
  const pool = [];
  for (const card of CARDS) {
    const weight = card.rarity === 'legendary' ? 1 : card.rarity === 'epic' ? 3 : card.rarity === 'rare' ? 6 : 10;
    for (let i = 0; i < weight; i++) pool.push(card.id);
  }
  const picks = new Set();
  while (picks.size < 3) picks.add(pool[Math.floor(rng() * pool.length)]);
  return [...picks];
}

function startDraft() {
  S.draft = {
    rng: mulberry32(Date.now() % 2147483647), deck: [], relics: [],
    wins: 0, losses: 0, gold: 20, phase: 'pick', choices: [],
    phaseLabel: 'Build your deck — pick 1 of 3, fifteen times', nextRival: null, bonusLife: 0,
  };
  S.draft.choices = draftChoices();
  S.screen = 'draft';
  render();
}

function draftPick(index) {
  const cardId = S.draft.choices[index];
  S.draft.deck.push(cardId);
  collectCard(cardId);
  sfx.play();
  if (S.draft.deck.length === 5 || S.draft.deck.length === 10) {
    const owned = new Set(S.draft.relics.map((r) => r.id));
    S.draft.choices = shuffled(DRAFT_RELICS.filter((r) => !owned.has(r.id)), S.draft.rng).slice(0, 3);
    S.draft.phase = 'relic';
    S.draft.phaseLabel = `Relic choice after ${S.draft.deck.length} picks`;
  } else if (S.draft.deck.length >= 15) {
    draftToNode();
    return;
  } else {
    S.draft.choices = draftChoices();
  }
  render();
}

function draftToNode() {
  const wins = S.draft.wins;
  const base = RIVALS[Math.min(RIVALS.length - 1, wins + Math.floor(S.draft.rng() * 3))];
  S.draft.nextRival = { ...base, life: base.life + wins * 2, boss: wins >= 6 ? base.boss : '' };
  S.draft.phase = 'node';
  S.draft.phaseLabel = `Run record ${wins}W – ${S.draft.losses}L · choose your path`;
  S.screen = 'draft';
  render();
}

function draftBattle() {
  const counts = {};
  for (const id of S.draft.deck) counts[CARD_BY_ID[id].faction] = (counts[CARD_BY_ID[id].faction] || 0) + 1;
  const faction = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  const deckIds = [...S.draft.deck, ...S.draft.deck.slice(0, 9)];
  startBattle({
    mode: 'draft', rival: S.draft.nextRival, difficulty: Math.min(5, 2 + Math.floor(S.draft.wins / 2)),
    playerDeckIds: shuffled(deckIds, S.draft.rng), playerFaction: faction,
    playerName: 'You, Draft Champion', draftRelics: S.draft.relics, bonusLife: S.draft.bonusLife,
  });
  S.draft.bonusLife = 0;
}

// ---------- turn flow ----------

function afterAction() {
  S.selected = null;
  S.legalTargets = [];
  render();
  if (S.battle && S.battle.over) setTimeout(showResult, 950);
}

function playerEndTurn() {
  const battle = S.battle;
  if (!battle || battle.over || S.aiThinking) return;
  if (battle.mode === 'puzzle') {
    battle.over = true;
    battle.winner = 'foe';
    render();
    setTimeout(showResult, 500);
    return;
  }
  endTurn(battle, battle.active);
  S.selected = null;
  S.legalTargets = [];
  if (battle.over) { render(); setTimeout(showResult, 950); return; }
  if (battle.mode === 'hotseat') {
    S.hotseatPass = heroOf(battle, battle.active).name;
    S.screen = 'pass';
    render();
    return;
  }
  S.aiThinking = true;
  render();
  setTimeout(() => {
    aiTakeTurn(battle, 'foe', S.difficulty);
    render();
    setTimeout(() => {
      if (!battle.over) endTurn(battle, 'foe');
      S.aiThinking = false;
      sfx.turn();
      render();
      if (battle.over) setTimeout(showResult, 950);
    }, 650);
  }, 800);
}

function showResult() {
  const battle = S.battle;
  if (!battle || S.resultRecorded) { if (battle) { S.screen = 'result'; render(); } return; }
  S.resultRecorded = true;
  const won = battle.winner === 'you';
  const mode = battle.mode;
  let stars = 0;
  let unlockedCard = null;
  let nextLabel = '';
  S.save.stats.resonance += battle.resonance;
  if (battle.resonance > 0 && S.save.stats.resonance >= 10) grantAchievement('combo');

  if (mode === 'hotseat') {
    nextLabel = 'Rematch';
  } else if (won) {
    S.save.stats.wins += 1;
    grantAchievement('first-win');
    stars = battle.you.life >= 20 ? 3 : battle.you.life >= 10 ? 2 : 1;
    if (mode === 'campaign') {
      const i = S.rivalIndex;
      S.save.stars[i] = Math.max(S.save.stars[i], stars);
      if (i === 3) grantAchievement('act1');
      if (i === 7) grantAchievement('act2');
      if (i === 11) grantAchievement('champion');
      const factionCards = CARDS.filter((c) => c.faction === RIVALS[i].faction && !S.save.collection.includes(c.id));
      if (factionCards.length) unlockedCard = collectCard(factionCards[factionCards.length - 1].id);
      nextLabel = i < 11 ? `Next Rival: ${RIVALS[i + 1].name}` : 'Campaign Complete — Arena';
    } else if (mode === 'daily') {
      grantAchievement('daily');
      const missing = CARDS.filter((c) => !S.save.collection.includes(c.id));
      if (missing.length) unlockedCard = collectCard(missing[Math.floor(Math.random() * missing.length)].id);
    } else if (mode === 'draft') {
      S.draft.wins += 1;
      S.draft.gold += 25;
      if (S.draft.relics.some((r) => r.id === 'dr-chalice')) S.draft.bonusLife += 3;
      S.save.stats.draftBest = Math.max(S.save.stats.draftBest, S.draft.wins);
      if (S.draft.wins >= 5) grantAchievement('draft5');
      nextLabel = S.draft.wins >= 9 ? 'Draft Champion — Arena' : 'Continue the Run';
    } else if (mode === 'endless') {
      S.endless.score += battleScore(battle);
      S.save.stats.bestWave = Math.max(S.save.stats.bestWave, S.endless.wave);
      if (S.endless.wave >= 5) grantAchievement('wave5');
      nextLabel = `Wave ${S.endless.wave + 1} — Deeper`;
    } else if (mode === 'puzzle') {
      if (!S.save.puzzlesSolved.includes(S.puzzleIndex)) S.save.puzzlesSolved.push(S.puzzleIndex);
      if (S.save.puzzlesSolved.length >= 6) grantAchievement('puzzle-all');
      const missing = CARDS.filter((c) => c.rarity === 'epic' && !S.save.collection.includes(c.id));
      if (missing.length) unlockedCard = collectCard(missing[0].id);
      nextLabel = S.puzzleIndex < 5 ? `Next: ${PUZZLES[S.puzzleIndex + 1].name}` : 'All Puzzles Solved — Arena';
    }
    sfx.victory();
  } else {
    S.save.stats.losses += 1;
    if (mode === 'draft') {
      S.draft.losses += 1;
      nextLabel = S.draft.losses >= 3 ? 'Run Over — Arena' : 'Continue the Run';
    } else if (mode === 'puzzle') nextLabel = 'Retry Puzzle';
    else if (mode === 'campaign') nextLabel = 'Retry Rival';
    else if (mode === 'endless') nextLabel = 'New Endless Run';
    sfx.defeat();
  }
  persist();

  S.result = {
    winner: battle.winner, stars, unlockedCard, nextLabel,
    spoils: battle.you.board.map((c) => c.cardId),
    youName: battle.you.name, foeName: battle.foe.name,
    youDetail: `♥ ${Math.max(0, battle.you.life)} life left · ${battle.cardsPlayed} cards played · ✧ resonance x${battle.resonance}`,
    foeDetail: `♥ ${Math.max(0, battle.foe.life)} life left · ${battle.creaturesSlain} creatures slain · ${battle.damageDealt} hero damage taken`,
    stats: [
      ['Mode', mode === 'campaign' ? `Campaign vs ${RIVALS[S.rivalIndex].name}` : mode],
      ['Turns', battle.turn], ['Score', battleScore(battle)],
      ['Record', `${S.save.stats.wins}W – ${S.save.stats.losses}L`],
      ['Collection', `${S.save.collection.length}/78`],
    ],
  };
  S.screen = 'result';
  render();
}

function resultNext() {
  const battle = S.battle;
  const won = battle.winner === 'you';
  if (battle.mode === 'campaign') {
    if (won && S.rivalIndex < 11) startCampaign(S.rivalIndex + 1);
    else if (!won) startCampaign(S.rivalIndex);
    else { S.screen = 'lobby'; render(); }
  } else if (battle.mode === 'draft') {
    if (S.draft.losses >= 3 || S.draft.wins >= 9) { S.screen = 'lobby'; render(); }
    else draftToNode();
  } else if (battle.mode === 'endless') {
    if (won) startEndless(S.endless.wave + 1, Math.min(38, battle.you.life + 8), S.endless.score);
    else startEndless(1, 30, 0);
  } else if (battle.mode === 'puzzle') {
    if (won && S.puzzleIndex < 5) startPuzzle(S.puzzleIndex + 1);
    else if (!won) startPuzzle(S.puzzleIndex);
    else { S.screen = 'lobby'; render(); }
  } else if (battle.mode === 'hotseat') {
    startHotseat();
  } else {
    S.screen = 'lobby';
    render();
  }
}

// ---------- input ----------

function selectHandCard(index) {
  const battle = S.battle;
  const side = S.perspective;
  const hero = heroOf(battle, side);
  const cardId = hero.hand[index];
  if (!cardId || battle.active !== side || S.aiThinking || battle.over) return;
  const card = CARD_BY_ID[cardId];
  if (card.cost > hero.mana) { toast(`Not enough mana for ${card.name} (needs ${card.cost}).`); return; }
  if (card.type === 'creature' && hero.board.length >= 6) { toast('Your board is full (6 creatures).'); return; }
  if (needsTarget(card)) {
    S.selected = { kind: 'hand', index };
    S.legalTargets = legalTargets(battle, side, card);
    if (!S.legalTargets.length) { toast('No legal target.'); S.selected = null; }
    render();
    return;
  }
  playCard(battle, side, index, null);
  afterAction();
}

function applySelectedTarget(side, uid) {
  const battle = S.battle;
  const me = S.perspective;
  const legal = S.legalTargets.some((t) => t.side === side && String(t.uid) === String(uid));
  if (!legal || !S.selected) return false;
  const target = { side, uid: uid === 'hero' ? 'hero' : Number(uid) };
  if (S.selected.kind === 'hand') playCard(battle, me, S.selected.index, target);
  else if (S.selected.kind === 'board') attack(battle, me, S.selected.uid, target);
  else if (S.selected.kind === 'power') useHeroPower(battle, me, target);
  afterAction();
  return true;
}

stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  sfx.click();

  if (action === 'close-overlay') { S.overlay = null; render(); return; }
  if (action === 'codex') { S.overlay = 'codex'; render(); return; }
  if (action === 'help') { S.overlay = 'help'; render(); return; }
  if (action === 'mute') { S.muted = !S.muted; setMuted(S.muted); render(); return; }
  if (action === 'deck') { S.deckId = el.dataset.id; render(); return; }
  if (action === 'campaign') { startCampaign(Number(el.dataset.index)); return; }
  if (action === 'mode') {
    const id = el.dataset.id;
    if (id === 'campaign') {
      const next = S.save.stars.findIndex((s) => s === 0);
      startCampaign(next === -1 ? 11 : next);
    } else if (id === 'draft') startDraft();
    else if (id === 'daily') startDaily();
    else if (id === 'endless') startEndless(1, 30, 0);
    else if (id === 'puzzle') {
      const next = PUZZLES.findIndex((_, i) => !S.save.puzzlesSolved.includes(i));
      startPuzzle(next === -1 ? 0 : next);
    } else if (id === 'hotseat') startHotseat();
    return;
  }
  if (action === 'draft-pick') { draftPick(Number(el.dataset.index)); return; }
  if (action === 'draft-relic') {
    S.draft.relics.push(S.draft.choices[Number(el.dataset.index)]);
    sfx.relic();
    if (S.draft.deck.length >= 15) draftToNode();
    else { S.draft.phase = 'pick'; S.draft.phaseLabel = 'Build your deck — pick 1 of 3'; S.draft.choices = draftChoices(); render(); }
    return;
  }
  if (action === 'draft-node') {
    const id = el.dataset.id;
    if (id === 'battle') draftBattle();
    else if (id === 'rest') {
      S.draft.bonusLife += 8;
      S.draft.gold += 10;
      toast('♨ Rested: +8 life next duel, +10 gold found.');
      draftBattle();
    } else if (id === 'shop') {
      if (S.draft.gold < 30) { toast('Not enough gold (30 needed).'); return; }
      S.draft.gold -= 30;
      const premium = CARDS.filter((c) => c.rarity === 'epic' || c.rarity === 'legendary');
      const bought = premium[Math.floor(S.draft.rng() * premium.length)];
      S.draft.deck.push(bought.id);
      collectCard(bought.id);
      toast(`🪙 Bought ${bought.name} for your deck.`);
      render();
    }
    return;
  }
  if (action === 'result-next') { resultNext(); return; }
  if (action === 'result-lobby') { S.screen = 'lobby'; render(); return; }
  if (action === 'quit') {
    if (S.screen === 'battle' && S.battle && !S.battle.over && S.battle.mode !== 'hotseat') {
      S.battle.over = true;
      S.battle.winner = 'foe';
      showResult();
    } else { S.screen = 'lobby'; S.draft = null; render(); }
    return;
  }
  if (action === 'pass-ready') {
    S.perspective = S.battle.active;
    S.screen = 'battle';
    render();
    return;
  }
  if (action === 'end-turn') { playerEndTurn(); return; }

  if (!S.battle || S.screen !== 'battle') return;
  const battle = S.battle;
  const me = S.perspective;
  if (battle.active !== me || S.aiThinking || battle.over) return;

  if (action === 'hand') { selectHandCard(Number(el.dataset.index)); return; }
  if (action === 'power') {
    if (el.dataset.side !== me) return;
    const hero = heroOf(battle, me);
    if (hero.powerUsed) { toast('Hero power already used this turn.'); return; }
    if (hero.mana < hero.power.cost) { toast('Hero power needs 2 mana.'); return; }
    if (hero.faction === 'ember') {
      S.selected = { kind: 'power' };
      S.legalTargets = legalTargets(battle, me, { type: 'spell', effect: 'dmg:1' });
      render();
    } else {
      useHeroPower(battle, me, null);
      afterAction();
    }
    return;
  }
  if (action === 'hero') {
    if (S.selected) applySelectedTarget(el.dataset.side, 'hero');
    return;
  }
  if (action === 'creature') {
    const side = el.dataset.side;
    const uid = Number(el.dataset.uid);
    if (S.selected && applySelectedTarget(side, uid)) return;
    if (side === me) {
      const creature = heroOf(battle, me).board.find((c) => c.uid === uid);
      if (creature && creature.attacksLeft > 0 && !creature.sick && creature.atk > 0) {
        S.selected = { kind: 'board', uid };
        S.legalTargets = attackTargets(battle, me);
        render();
      } else if (creature) {
        toast(creature.sick ? 'Summoning sickness — it can attack next turn (Rush creatures attack at once).' : 'That creature cannot attack now.');
      }
    }
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (S.overlay) { S.overlay = null; render(); }
    else if (S.selected) { S.selected = null; S.legalTargets = []; render(); }
    return;
  }
  if (S.overlay) return;
  const key = event.key.toLowerCase();
  if (key === 'c') { S.overlay = 'codex'; render(); return; }
  if (key === 'h') { S.overlay = 'help'; render(); return; }
  if (S.screen !== 'battle' || !S.battle) return;
  if (event.key === 'Enter') { event.preventDefault(); playerEndTurn(); return; }
  if (event.key === ' ') {
    event.preventDefault();
    const btn = stage.querySelector(`[data-action="power"][data-side="${S.perspective}"]`);
    if (btn) btn.click();
    return;
  }
  const num = Number(event.key);
  if (num >= 1 && num <= 9) selectHandCard(num - 1);
});

// ---------- screenshot staging (real renders of real game states) ----------

function stageShot(n) {
  if (n === 2) {
    S.save.stars = [3, 3, 2, 3, 2, 2, 1, 0, 0, 0, 0, 0];
    S.save.collection = CARDS.slice(0, 47).map((c) => c.id);
    S.save.achievements = ['first-win', 'act1', 'collector', 'combo'];
    S.save.stats = { wins: 23, losses: 9, resonance: 14, bestWave: 6, draftBest: 5 };
    S.screen = 'lobby';
    render();
    return;
  }
  if (n === 3) {
    startDraft();
    S.draft.deck = ['ember-dragon', 'storm-roc', 'tide-queen', 'thorn-stag', 'void-knight', 'frost-mammoth', 'ember-phoenix', 'storm-duelist', 'tide-serpent'];
    S.draft.relics = [DRAFT_RELICS[0], DRAFT_RELICS[2]];
    S.draft.wins = 3;
    S.draft.losses = 1;
    S.draft.gold = 55;
    S.draft.choices = ['void-lich', 'frost-queen', 'storm-titan'];
    S.draft.phase = 'pick';
    S.draft.phaseLabel = 'Run record 3W – 1L · build your deck';
    render();
    return;
  }
  if (n === 4 || n === 5) {
    const rival = RIVALS[11];
    startBattle({ mode: 'campaign', rival, difficulty: 5, seed: 42 });
    S.rivalIndex = 11;
    const battle = S.battle;
    battle.turn = 11;
    battle.you.life = n === 4 ? 17 : 0;
    battle.foe.life = n === 4 ? 0 : 9;
    battle.cardsPlayed = 16;
    battle.creaturesSlain = 9;
    battle.damageDealt = 46;
    battle.resonance = 4;
    battle.you.board = ['ember-dragon', 'ember-phoenix', 'storm-roc', 'ember-knight']
      .map((id) => makeCreature(id));
    battle.over = true;
    battle.winner = n === 4 ? 'you' : 'foe';
    showResult();
    return;
  }
  // Shot 1 (cover): final-boss battle, mid-game, boards full.
  const rival = RIVALS[11];
  startBattle({ mode: 'campaign', rival, difficulty: 5, seed: 7 });
  S.rivalIndex = 11;
  const battle = S.battle;
  const put = (hero, id, atk, hp, ready) => {
    const c = makeCreature(id);
    if (atk !== undefined) c.atk = atk;
    if (hp !== undefined) { c.hp = hp; c.maxHp = Math.max(hp, c.maxHp); }
    c.sick = !ready;
    c.attacksLeft = ready ? (c.kw.includes('Fury') ? 2 : 1) : 0;
    hero.board.push(c);
    return c;
  };
  battle.turn = 8;
  battle.you.life = 19;
  battle.you.armor = 4;
  battle.you.maxMana = 8;
  battle.you.mana = 6;
  battle.you.hand = ['ember-dragon', 'ember-lance', 'storm-roc', 'ember-burst', 'storm-wrath', 'ember-phoenix'];
  battle.you.relics = [
    { id: 'ember-forge', name: 'Heartforge', glyph: '⚒', effect: 'relic:atk' },
    { id: 'storm-rod', name: 'Lightning Rod', glyph: '†', effect: 'relic:spell' },
  ];
  battle.you.board = [];
  put(battle.you, 'ember-knight', 4, 4, true);
  put(battle.you, 'ember-dancer', 4, 2, true);
  put(battle.you, 'storm-warden', 2, 5, false);
  put(battle.you, 'ember-golem', 4, 5, true);
  battle.foe.life = 23;
  battle.foe.maxMana = 8;
  battle.foe.mana = 3;
  battle.foe.hand = ['void-acolyte', 'void-shade', 'void-drain', 'void-revenant', 'void-hex'];
  battle.foe.relics = [{ id: 'void-altar', name: 'Altar of Echoes', glyph: '⌂', effect: 'relic:echo' }];
  battle.foe.board = [];
  put(battle.foe, 'void-warden', 2, 5, false);
  put(battle.foe, 'void-leech', 3, 2, false);
  put(battle.foe, 'void-knight', 5, 5, false);
  put(battle.foe, 'void-revenant', 4, 3, false);
  battle.comboFaction = 'ember';
  battle.comboCount = 2;
  battle.resonance = 3;
  battle.log = [
    '⚔ You vs Malachar — Campaign (Final Boss)',
    '☠ The Rune Lich drains 1 life.',
    '♞ Malachar plays Oathless Knight (5).',
    '⚔ Oathless Knight hits Magma Knight for 5.',
    '🛡 Magma Knight\'s Shield absorbs the hit.',
    '♨ You play Ember Burst (3).',
    '✧ Elemental Resonance! ember combo x2 (+1 power).',
    '☠ Grave Leech takes 3 and barely hangs on.',
    '— Turn 8: You (6 mana) —',
  ];
  S.taunt = rival.taunt;
  render();
}

const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) stageShot(Number(shotParam));
else render();
