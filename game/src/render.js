// Runebound Arena — rendering: lobby with mode menu and campaign ladder,
// the battle table, draft picks, result split-screen, codex and help.

import { CARDS, CARD_BY_ID, FACTIONS, KEYWORDS, PRESET_DECKS } from './cards.js';
import { ACHIEVEMENTS, BOSS_MECHANICS, RIVALS } from './rivals.js';
import { canAttack, heroOf, modeLabel } from './engine.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

const RARITY_GEM = { common: '●', rare: '◆', epic: '✦', legendary: '★' };

export function cardHTML(card, opts = {}) {
  const f = FACTIONS[card.faction];
  const size = opts.size || 'sz-hand';
  const atk = opts.atk !== undefined ? opts.atk : card.atk;
  const hp = opts.hp !== undefined ? opts.hp : card.hp;
  const hurt = opts.hp !== undefined && opts.maxHp !== undefined && opts.hp < opts.maxHp;
  const badges = [
    opts.shieldUp ? '<span class="badge shield" title="Shield">🛡</span>' : '',
    opts.stealthUp ? '<span class="badge stealth" title="Stealth">👁</span>' : '',
    opts.frozen ? '<span class="badge frozenb" title="Frozen">❄</span>' : '',
  ].join('');
  const stats = card.type === 'creature'
    ? `<div class="stats"><span class="atk" title="Attack">${atk}</span><span class="hp${hurt ? ' hurt' : ''}" title="Health">${hp}</span></div>`
    : '';
  return `<div class="card ${size} ${card.rarity === 'legendary' ? 'legendary' : ''} ${opts.classes || ''}"
    style="--color:${f.color};--deep:${f.deep}" ${opts.attrs || ''} title="${esc(card.name)} — ${esc(card.text)}">
    <span class="cost">${card.cost}</span>
    <span class="rarity rarity-${card.rarity}" title="${card.rarity}">${RARITY_GEM[card.rarity]}</span>
    ${badges}
    <div class="art">${card.glyph}</div>
    <div class="cname">${esc(card.name)}</div>
    <div class="ctype">${f.glyph} ${f.name} · ${card.type}</div>
    ${card.kw.length ? `<div class="kwrow">${card.kw.join(' · ')}</div>` : ''}
    <div class="ctext">${esc(card.text)}</div>
    ${stats}
  </div>`;
}

export function cardBackHTML(size = 'sz-hand') {
  return `<div class="card back ${size}"><span class="sigil">◉</span></div>`;
}

function creatureHTML(battle, side, creature, opts = {}) {
  const card = CARD_BY_ID[creature.cardId];
  const classes = [];
  if (opts.ready) classes.push('ready');
  if (creature.sick && side === battle.active) classes.push('sick');
  if (creature.frozen) classes.push('frozen');
  if (opts.targetable) classes.push('targetable');
  if (opts.selected) classes.push('selected');
  return cardHTML(card, {
    size: 'sz-board', classes: classes.join(' '),
    atk: creature.atk, hp: creature.hp, maxHp: creature.maxHp,
    shieldUp: creature.shieldUp, stealthUp: creature.stealthUp, frozen: creature.frozen,
    attrs: `data-action="creature" data-side="${side}" data-uid="${creature.uid}"`,
  });
}

function heroBarHTML(battle, side, opts = {}) {
  const hero = heroOf(battle, side);
  const f = FACTIONS[hero.faction];
  const manaGems = Array.from({ length: Math.max(hero.maxMana, 1) }, (_, i) =>
    `<span class="mana-gem${i < hero.mana ? ' full' : ''}"></span>`).join('');
  const relics = hero.relics.length
    ? `<div class="relic-row">${hero.relics.map((r) => `<span class="relic-chip" title="${esc(r.name)}">${r.glyph} ${esc(r.name)}</span>`).join('')}</div>`
    : '';
  const powerReady = opts.powerReady;
  return `<div class="hero-bar">
    <div class="portrait${opts.targetable ? ' targetable' : ''}" style="--color:${f.color};--deep:${f.deep}"
      data-action="hero" data-side="${side}" title="${esc(hero.name)}">${hero.glyph}</div>
    <div class="hero-info">
      <div class="hero-name">${esc(hero.name)}</div>
      <div class="hero-title">${esc(hero.title)} · ${f.glyph} ${f.name}</div>
      <div class="vitals">
        <span class="life-orb" title="Life">♥ ${hero.life}</span>
        ${hero.armor > 0 ? `<span class="armor-orb" title="Armor">🛡 ${hero.armor}</span>` : ''}
        <span class="mana-row" title="Mana">${manaGems}<span class="mana-num">${hero.mana}/${hero.maxMana}</span></span>
      </div>
      ${relics}
    </div>
    <div>
      <button class="power-btn${powerReady ? ' ready' : hero.powerUsed ? ' spent' : ''}"
        style="--color:${f.color};--deep:${f.deep}" data-action="power" data-side="${side}"
        title="${esc(hero.power.name)} (${hero.power.cost}): ${esc(hero.power.text)}">
        ${hero.power.glyph}<span class="pcost">${hero.power.cost}</span>
      </button>
      <div class="power-label">${esc(hero.power.name)}</div>
    </div>
    ${opts.extra || ''}
  </div>`;
}

export function battleHTML(S) {
  const battle = S.battle;
  const bottom = S.perspective;
  const top = bottom === 'you' ? 'foe' : 'you';
  const bottomHero = heroOf(battle, bottom);
  const topHero = heroOf(battle, top);
  const myTurn = battle.active === bottom && !battle.over && !S.aiThinking;
  const sel = S.selected;
  const targetUids = new Set((S.legalTargets || []).map((t) => `${t.side}:${t.uid}`));
  const isTarget = (side, uid) => targetUids.has(`${side}:${uid}`);

  const topHand = `<div class="hand-row foe-hand">${topHero.hand.map(() => cardBackHTML('sz-hand')).join('') || '<span class="board-empty">no cards</span>'}</div>
    <div class="deck-pile" title="Deck">${topHero.deck.length}<small>DECK</small></div>`;
  const bottomDeck = `<div class="deck-pile" title="Deck">${bottomHero.deck.length}<small>DECK</small></div>`;

  const boardRow = (side) => {
    const hero = heroOf(battle, side);
    if (!hero.board.length) return `<div class="board-row"><span class="board-empty">— empty board —</span></div>`;
    return `<div class="board-row">${hero.board.map((c) => creatureHTML(battle, side, c, {
      ready: side === bottom && myTurn && canAttack(battle, side, c) && !sel,
      targetable: isTarget(side, c.uid),
      selected: sel && sel.kind === 'board' && sel.uid === c.uid,
    })).join('')}</div>`;
  };

  const handCards = bottomHero.hand.map((cardId, index) => {
    const card = CARD_BY_ID[cardId];
    const playable = myTurn && card.cost <= bottomHero.mana
      && (card.type !== 'creature' || bottomHero.board.length < 6);
    return cardHTML(card, {
      size: 'sz-hand',
      classes: `${playable ? 'playable' : 'unplayable'}${sel && sel.kind === 'hand' && sel.index === index ? ' selected' : ''}`,
      attrs: `data-action="hand" data-index="${index}"`,
    });
  }).join('');

  const combo = battle.comboCount >= 2
    ? `<span class="combo-meter hot">✧ RESONANCE x${battle.comboCount} — ${battle.comboFaction} combo!</span>`
    : battle.comboCount === 1
      ? `<span class="combo-meter">✧ ${battle.comboFaction} played — one more for Resonance</span>`
      : `<span class="combo-meter">✧ Play 2 cards of one faction for Resonance</span>`;
  const bossNote = battle.boss && BOSS_MECHANICS[battle.boss]
    ? `<span class="boss-note">${esc(BOSS_MECHANICS[battle.boss])}</span>` : '';
  const turnText = battle.over ? 'Duel over'
    : S.aiThinking ? `${topHero.name} is thinking…`
      : battle.active === bottom ? '★ Your turn' : `${heroOf(battle, battle.active).name}'s turn`;

  const logLines = battle.log.slice(-11).map((line) => `<div>${esc(line)}</div>`).join('');

  return `<div class="battle theme-${topHero.faction}">
    <div class="battle-wrap">
      <div class="battle-main">
        ${heroBarHTML(battle, top, { targetable: isTarget(top, 'hero'), extra: topHand })}
        <div class="board-zone">
          ${boardRow(top)}
          <div class="center-strip">
            <span class="turn-banner">${esc(modeLabel(battle.mode))} · Turn ${battle.turn} · ${esc(turnText)}</span>
            ${combo}
            ${bossNote}
          </div>
          ${boardRow(bottom)}
        </div>
        ${heroBarHTML(battle, bottom, {
          targetable: isTarget(bottom, 'hero'),
          powerReady: myTurn && !bottomHero.powerUsed && bottomHero.mana >= bottomHero.power.cost,
          extra: bottomDeck,
        })}
        <div class="player-hand">${handCards || '<span class="board-empty">hand empty</span>'}</div>
      </div>
      <div class="battle-side">
        <div class="panel taunt">“${esc(S.taunt || 'The arena holds its breath.')}”</div>
        <div class="panel log-panel"><h3>Battle Log</h3><div class="log-lines">${logLines}</div></div>
        <button class="btn primary end-turn-btn${myTurn ? ' glow' : ''}" data-action="end-turn" ${myTurn ? '' : 'disabled'}>
          ${battle.mode === 'puzzle' ? 'Give Up Turn' : 'End Turn ⏎'}
        </button>
        <div style="display:flex;gap:8px">
          <button class="btn small" data-action="help" style="flex:1">? Help (H)</button>
          <button class="btn small" data-action="mute" style="flex:1">${S.muted ? '🔇 Sound Off' : '🔊 Sound On'}</button>
          <button class="btn small danger" data-action="quit" style="flex:1">Concede</button>
        </div>
      </div>
    </div>
  </div>`;
}

const MODES = [
  { id: 'campaign', glyph: '⚔', name: 'Campaign Ladder', desc: '3 acts · 12 rivals · 3 bosses with mechanics. Earn stars, unlock cards.' },
  { id: 'draft', glyph: '✦', name: 'Draft Arena', desc: 'Pick 1 of 3, build a deck, choose relics, survive the streak.' },
  { id: 'daily', glyph: '☀', name: 'Daily Duel', desc: 'One date-seeded rival for every duelist today.' },
  { id: 'endless', glyph: '🌊', name: 'Endless Waves', desc: 'Escalating rivals, running score. How deep can you go?' },
  { id: 'puzzle', glyph: '◉', name: 'Puzzle Duels', desc: 'Six lethal puzzles. Find the kill in a single turn.' },
  { id: 'hotseat', glyph: '♟', name: 'Two-Player Hotseat', desc: 'Pass-and-play on one keyboard, hands hidden between turns.' },
];

export function lobbyHTML(S) {
  const save = S.save;
  const stars = save.stars.reduce((a, b) => a + b, 0);
  const collected = save.collection.length;
  const legendaries = CARDS.filter((c) => c.rarity === 'legendary');
  const wall = legendaries.slice(0, 4).map((c, i) =>
    `<span style="display:inline-block;transform:rotate(${(i - 2.5) * 2}deg)">${cardHTML(c, { size: 'sz-mini' })}</span>`).join('');

  let ladder = '';
  let lastAct = 0;
  RIVALS.forEach((rival, i) => {
    if (rival.act !== lastAct) {
      lastAct = rival.act;
      ladder += `<div class="act-label">Act ${['I', 'II', 'III'][rival.act - 1]}${rival.act === 1 ? ' — The Ember Steps' : rival.act === 2 ? ' — Queens of Tide & Grove' : ' — The Hollow Throne'}</div>`;
    }
    const unlocked = i === 0 || save.stars[i - 1] > 0;
    const f = FACTIONS[rival.faction];
    ladder += `<button class="rival-row" style="--color:${f.color}" data-action="campaign" data-index="${i}" ${unlocked ? '' : 'disabled'}>
      <span class="rglyph">${unlocked ? rival.glyph : '🔒'}</span>
      <span><span class="rname">${i + 1}. ${esc(rival.name)}</span><br>
      <span class="rtitle">${esc(rival.title)} · ${f.glyph} ${f.name} · difficulty ${'◆'.repeat(rival.diff)}</span></span>
      <span class="rlife">♥ ${rival.life}</span>
      <span class="rstars">${'★'.repeat(save.stars[i])}${'☆'.repeat(3 - save.stars[i])}</span>
    </button>`;
  });

  const decks = PRESET_DECKS.map((deck) => {
    const f = FACTIONS[deck.faction];
    return `<button class="deck-pick${S.deckId === deck.id ? ' chosen' : ''}" style="--color:${f.color};--deep:${f.deep}" data-action="deck" data-id="${deck.id}">
      <span class="dname">${f.glyph} ${esc(deck.name)}</span><br><span class="dblurb">${esc(deck.blurb)}</span>
    </button>`;
  }).join('');

  const achievements = ACHIEVEMENTS.map((a) =>
    `<div class="ach${save.achievements.includes(a.id) ? ' got' : ''}" title="${esc(a.text)}">${a.glyph} ${esc(a.name)}</div>`).join('');

  const modes = MODES.map((m) => `<button class="mode-btn" data-action="mode" data-id="${m.id}">
    <span class="mglyph">${m.glyph}</span>
    <span><span class="mname">${m.name}</span><br><span class="mdesc">${m.desc}</span></span>
  </button>`).join('');

  return `<div class="lobby">
    <div class="lobby-head">
      <div>
        <h1 class="game-title">RUNEBOUND ARENA</h1>
        <div class="subtitle">78 cards · 6 factions · 14 keywords · 6 modes</div>
      </div>
      <div class="spacer"></div>
      <div class="meta-strip">
        <span class="meta-chip">★ ${stars}/36 stars</span>
        <span class="meta-chip">🃏 Collection ${collected}/78</span>
        <span class="meta-chip">⚔ ${save.stats.wins}W – ${save.stats.losses}L</span>
        <span class="meta-chip">✧ Resonance x${save.stats.resonance}</span>
      </div>
    </div>
    <div class="lobby-main">
      <div class="panel lobby-col">
        <h2>Game Modes</h2>
        ${modes}
        <div style="margin-top:auto;display:flex;gap:8px">
          <button class="btn" data-action="codex" style="flex:1">🃏 Codex (C)</button>
          <button class="btn" data-action="help" style="flex:1">? Help (H)</button>
        </div>
      </div>
      <div class="panel lobby-col">
        <h2>Campaign Ladder — 12 Rivals</h2>
        <div class="ladder">${ladder}</div>
      </div>
      <div class="panel lobby-col">
        <h2>Legendary Wall</h2>
        <div class="card-wall">${wall}</div>
        <h2>Choose Your Deck</h2>
        <div class="deck-row">${decks}</div>
        <h2 style="margin-top:10px">Collection Progress</h2>
        <div class="progress-bar"><div style="width:${Math.round((collected / 78) * 100)}%"></div></div>
        <div style="font-size:12px;color:#cdbcf2;margin-top:3px">${collected} of 78 cards collected — win duels to unlock more.</div>
        <h2 style="margin-top:10px">Achievements</h2>
        <div class="ach-grid">${achievements}</div>
      </div>
    </div>
    <div class="lobby-foot">
      <span>Keyboard + mouse · offline · progress saved locally</span>
      <span class="keys-hint"><kbd>1–9</kbd> play card · <kbd>Space</kbd> hero power · <kbd>Enter</kbd> end turn · <kbd>C</kbd> codex · <kbd>H</kbd> help · <kbd>Esc</kbd> cancel</span>
    </div>
  </div>`;
}

export function draftHTML(S) {
  const draft = S.draft;
  const head = `<div class="draft-head">
    <h1 class="game-title">DRAFT ARENA</h1>
    <div class="subtitle">${esc(draft.phaseLabel)}</div>
  </div>`;
  const foot = `<div class="draft-foot">
    <span class="meta-chip">🏆 Wins ${draft.wins} · 💀 Losses ${draft.losses}/3</span>
    <span class="meta-chip">🃏 Deck ${draft.deck.length} cards</span>
    <span class="meta-chip">🪙 Gold ${draft.gold}</span>
    ${draft.relics.map((r) => `<span class="relic-chip">${r.glyph} ${esc(r.name)}</span>`).join('')}
    <button class="btn small danger" data-action="quit">Abandon Run</button>
  </div>
  <div class="draft-foot" style="margin-top:8px">${draft.deck.slice(-14).map((id) => cardHTML(CARD_BY_ID[id], { size: 'sz-mini' })).join('')}</div>
  ${draftCompositionHTML(draft)}`;

  if (draft.phase === 'pick') {
    const picks = draft.choices.map((id, i) =>
      `<button class="draft-pick" data-action="draft-pick" data-index="${i}">${cardHTML(CARD_BY_ID[id], { size: 'sz-draft' })}</button>`).join('');
    return `<div class="draft">${head}
      <div style="font-size:19px;font-weight:800;color:#ffe9b8">Pick 1 of 3 — card ${draft.deck.length + 1} of 15</div>
      <div class="draft-picks">${picks}</div>${foot}</div>`;
  }
  if (draft.phase === 'relic') {
    const picks = draft.choices.map((relic, i) =>
      `<button class="panel node-card" data-action="draft-relic" data-index="${i}">
        <div class="nglyph">${relic.glyph}</div><h3>${esc(relic.name)}</h3><p>${esc(relic.text)}</p>
        <span class="btn primary">Take Relic</span></button>`).join('');
    return `<div class="draft">${head}
      <div style="font-size:19px;font-weight:800;color:#ffe9b8">Choose a relic for this run</div>
      <div class="node-row">${picks}</div>${foot}</div>`;
  }
  // node choice between battles
  return `<div class="draft">${head}
    <div style="font-size:19px;font-weight:800;color:#ffe9b8">The road forks — choose your next node</div>
    <div class="node-row">
      <button class="panel node-card" data-action="draft-node" data-id="battle">
        <div class="nglyph">⚔</div><h3>Next Duel</h3>
        <p>Face ${esc(draft.nextRival.name)} (${esc(draft.nextRival.title)}), ♥ ${draft.nextRival.life}. Win gold and glory.</p>
        <span class="btn primary">Fight</span></button>
      <button class="panel node-card" data-action="draft-node" data-id="rest">
        <div class="nglyph">♨</div><h3>Rest Site</h3>
        <p>Heal 8 life for the next duel and find 10 gold by the campfire.</p>
        <span class="btn">Rest</span></button>
      <button class="panel node-card" data-action="draft-node" data-id="shop">
        <div class="nglyph">🪙</div><h3>Rune Shop — 30 gold</h3>
        <p>Buy a random epic-or-better card for your deck. You hold ${draft.gold} gold.</p>
        <span class="btn" ${draft.gold < 30 ? 'disabled' : ''}>Buy Card</span></button>
    </div>${foot}</div>`;
}

export function resultHTML(S) {
  const r = S.result;
  const won = r.winner === 'you';
  const stars = won ? `<div class="result-stars">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>` : '';
  const unlock = r.unlockedCard
    ? `<div class="unlock-row"><span style="font-weight:800;color:#ffe9b8">🃏 New card unlocked!</span>${cardHTML(r.unlockedCard, { size: 'sz-mini' })}</div>`
    : '';
  const stats = r.stats.map(([label, value]) => `<span class="meta-chip">${label}: ${value}</span>`).join('');
  return `<div class="result${won ? '' : ' defeat-bg'}">
    <div class="result-banner${won ? '' : ' lost'}">${won ? 'VICTORY' : r.winner === 'draw' ? 'DRAW' : 'DEFEAT'}</div>
    ${stars}
    <div class="result-split">
      <div class="panel result-side ${won ? 'win-side' : 'lose-side'}">
        <div class="verdict">${won ? '🏆 VICTORY' : '💀 DEFEAT'}</div>
        <div class="who">${esc(r.youName)}</div>
        <div class="detail">${esc(r.youDetail)}</div>
      </div>
      <div class="panel result-side ${won ? 'lose-side' : 'win-side'}">
        <div class="verdict">${won ? '💀 DEFEAT' : '🏆 VICTORY'}</div>
        <div class="who">${esc(r.foeName)}</div>
        <div class="detail">${esc(r.foeDetail)}</div>
      </div>
    </div>
    ${unlock}
    ${r.spoils && r.spoils.length ? `<div class="result-spoils"><span style="font-weight:800;color:#ffe9b8">⚔ Your surviving champions:</span>${r.spoils.map((id) => cardHTML(CARD_BY_ID[id], { size: 'sz-mini' })).join('')}</div>` : ''}
    <div class="result-stats">${stats}</div>
    <div style="display:flex;gap:12px">
      ${r.nextLabel ? `<button class="btn primary" data-action="result-next">${esc(r.nextLabel)}</button>` : ''}
      <button class="btn" data-action="result-lobby">Return to Arena</button>
    </div>
  </div>`;
}

export function codexHTML(S) {
  const collected = new Set(S.save.collection);
  const sections = Object.entries(FACTIONS).map(([key, f]) => {
    const cards = CARDS.filter((c) => c.faction === key);
    const got = cards.filter((c) => collected.has(c.id)).length;
    return `<div class="codex-faction">
      <h3 style="color:${f.color}">${f.glyph} ${f.name} (${f.suit}) — ${got}/${cards.length} collected</h3>
      <div class="codex-grid">${cards.map((c) => cardHTML(c, { size: 'sz-mini', classes: collected.has(c.id) ? '' : 'locked' })).join('')}</div>
    </div>`;
  }).join('');
  return `<div class="overlay">
    <div class="overlay-head"><h2>🃏 Card Codex — all 78 cards</h2>
      <span class="meta-chip">${S.save.collection.length}/78 collected</span>
      <span style="flex:1"></span><button class="btn" data-action="close-overlay">Close (Esc)</button></div>
    <div class="codex-scroll">${sections}</div>
  </div>`;
}

export function helpHTML() {
  const keywords = Object.entries(KEYWORDS)
    .map(([name, text]) => `<div><b>${name}</b> — ${esc(text)}</div>`).join('');
  return `<div class="overlay">
    <div class="overlay-head"><h2>How to Play Runebound Arena</h2>
      <span style="flex:1"></span><button class="btn" data-action="close-overlay">Close (Esc)</button></div>
    <div class="codex-scroll">
      <div class="help-grid">
        <div><b>Goal</b> — reduce the rival hero to 0 life before yours falls.</div>
        <div><b>Mana</b> — grows by 1 each turn (max 10) and refills. Card costs are the blue gems.</div>
        <div><b>Play cards</b> — click a glowing hand card, or press <kbd>1</kbd>–<kbd>9</kbd>. Targeted spells then ask for a target.</div>
        <div><b>Attack</b> — click a green-glowing creature, then a target. Guard creatures must be attacked first.</div>
        <div><b>Hero power</b> — click the round power button (2 mana, once per turn), or press <kbd>Space</kbd>.</div>
        <div><b>End turn</b> — button or <kbd>Enter</kbd>. You draw a card each turn; an empty deck causes fatigue.</div>
        <div><b>✧ Resonance</b> — play 2+ cards of the same faction in one turn: spells and effects gain +1 power.</div>
        <div><b>Relics</b> — persistent passives. Draft Arena relics last the whole run.</div>
        <div><b>Modes</b> — Campaign (12 rivals, 3 bosses), Draft Arena, Daily Duel, Endless Waves, Puzzles, Hotseat.</div>
        <div><b>Progress</b> — stars, collection and achievements save in your browser.</div>
      </div>
      <h3 style="color:#ffe9b8;margin:16px 0 8px">The 14 Keywords</h3>
      <div class="help-grid">${keywords}</div>
    </div>
  </div>`;
}

export function passHTML(name) {
  return `<div class="pass-screen">
    <div style="font-size:64px">♟</div>
    <h1 class="game-title" style="font-size:42px">${esc(name)}'s Turn</h1>
    <p class="subtitle">Pass the keyboard — hands stay hidden</p>
    <button class="btn primary" data-action="pass-ready">I am ${esc(name)} — Show My Hand</button>
  </div>`;
}

// Deck composition strip for Draft Arena: mana curve + faction mix,
// so every pick is an informed decision.
export function draftCompositionHTML(draft) {
  if (!draft.deck.length) return '';
  const curve = Array(10).fill(0);
  const factions = {};
  for (const id of draft.deck) {
    const card = CARD_BY_ID[id];
    curve[Math.min(9, card.cost)] += 1;
    factions[card.faction] = (factions[card.faction] || 0) + 1;
  }
  const max = Math.max(...curve, 1);
  const bars = curve.map((count, cost) =>
    `<div class="curve-col"><div class="curve-bar" style="height:${Math.round((count / max) * 34)}px"></div><span>${cost}${cost === 9 ? '+' : ''}</span></div>`).join('');
  const mix = Object.entries(factions)
    .sort((a, b) => b[1] - a[1])
    .map(([faction, count]) => `<span class="meta-chip" style="border-color:${FACTIONS[faction].color}">${FACTIONS[faction].glyph} ${FACTIONS[faction].name} x${count}</span>`)
    .join('');
  return `<div class="draft-comp panel" style="padding:8px 18px">
    <span style="font-weight:800;color:#ffe9b8">Mana Curve</span>
    <div class="curve">${bars}</div>
    <span style="font-weight:800;color:#ffe9b8">Faction Mix</span>
    ${mix}
    <span class="meta-chip">✧ Resonance needs pairs of one faction</span>
  </div>`;
}
