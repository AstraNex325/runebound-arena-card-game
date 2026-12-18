// Runebound Arena — card pool: 78 original cards, 6 factions, 3 card types,
// 4 rarities, 14 keyword abilities. Every card carries its own glyph and rules text.

export const FACTIONS = {
  ember: { name: 'Ember', suit: 'Flame', glyph: '♨', color: '#ff7a3c', deep: '#7a2408' },
  tide:  { name: 'Tide',  suit: 'Wave',  glyph: '≋', color: '#3cc8ff', deep: '#0a3d66' },
  thorn: { name: 'Thorn', suit: 'Leaf',  glyph: '❧', color: '#7ee06a', deep: '#1d5214' },
  storm: { name: 'Storm', suit: 'Bolt',  glyph: 'ϟ', color: '#ffd23c', deep: '#6b5200' },
  frost: { name: 'Frost', suit: 'Shard', glyph: '❄', color: '#bfe9ff', deep: '#2c5a78' },
  void:  { name: 'Void',  suit: 'Rune',  glyph: '◉', color: '#c07aff', deep: '#3d1470' },
};

export const KEYWORDS = {
  Guard: 'Enemies must attack this first.',
  Rush: 'Can attack the turn it is played.',
  Shield: 'Ignores the first damage it takes.',
  Venom: 'Destroys any creature it damages.',
  Lifesteal: 'Damage it deals heals your hero.',
  Pierce: 'Excess damage hits the enemy hero.',
  Thorns: 'Attackers take 1 damage back.',
  Ward: 'Cannot be targeted by enemy spells.',
  Echo: 'Battlecry: add a copy to your hand.',
  Fury: 'Can attack twice each turn.',
  Stealth: 'Cannot be attacked or targeted until it attacks.',
  Rally: 'Battlecry: your other creatures get +1/+1.',
  Frostbite: 'Battlecry: freeze the strongest enemy.',
  Armor: 'Takes 1 less damage from every hit.',
};

// [id, name, faction, cost, atk, hp, type, rarity, glyph, keywords, effect, text]
const RAW = [
  // ---- Ember (Flame): burn, rush, sacrifice-free aggression ----
  ['ember-imp', 'Cinder Imp', 'ember', 1, 2, 1, 'creature', 'common', '♟', ['Rush'], '', 'Rush. A spark with somewhere to be.'],
  ['ember-hound', 'Ash Hound', 'ember', 2, 3, 2, 'creature', 'common', '♞', [], '', 'It fetches embers. And ankles.'],
  ['ember-sprite', 'Kindle Sprite', 'ember', 2, 2, 2, 'creature', 'common', '✦', ['Echo'], '', 'Echo. It applauds itself, twice.'],
  ['ember-lance', 'Pyre Lance', 'ember', 2, 0, 0, 'spell', 'common', '➶', [], 'dmg:3', 'Deal 3 damage to any target.'],
  ['ember-knight', 'Magma Knight', 'ember', 3, 3, 4, 'creature', 'rare', '♜', ['Armor'], '', 'Armor. His armor is still cooling.'],
  ['ember-dancer', 'Flame Dancer', 'ember', 3, 4, 2, 'creature', 'rare', '❀', ['Fury'], '', 'Fury. Two steps, two strikes.'],
  ['ember-burst', 'Ember Burst', 'ember', 3, 0, 0, 'spell', 'rare', '✹', [], 'aoe:2', 'Deal 2 damage to all enemy creatures.'],
  ['ember-forge', 'Heartforge', 'ember', 3, 0, 0, 'relic', 'rare', '⚒', [], 'relic:atk', 'Relic: your creatures have +1 Attack.'],
  ['ember-golem', 'Slag Golem', 'ember', 4, 4, 6, 'creature', 'common', '♖', ['Guard'], '', 'Guard. Built from what the forge rejected.'],
  ['ember-phoenix', 'Ash Phoenix', 'ember', 5, 5, 4, 'creature', 'epic', '🕊', ['Rush', 'Lifesteal'], '', 'Rush, Lifesteal. Death is a revolving door.'],
  ['ember-storm', 'Cinder Storm', 'ember', 5, 0, 0, 'spell', 'epic', '☄', [], 'aoe:4', 'Deal 4 damage to all enemy creatures.'],
  ['ember-dragon', 'Vulkara, Embermaw', 'ember', 8, 8, 8, 'creature', 'legendary', '🐉', ['Rush', 'Pierce'], 'dmg:3', 'Rush, Pierce. Battlecry: deal 3 damage.'],
  ['ember-crown', 'Crown of Coals', 'ember', 4, 0, 0, 'relic', 'epic', '♛', [], 'relic:burn', 'Relic: at end of your turn, deal 1 to the enemy hero.'],
  // ---- Tide (Wave): draw, heal, control ----
  ['tide-minnow', 'Moon Minnow', 'tide', 1, 1, 2, 'creature', 'common', '🐟', ['Echo'], '', 'Echo. Small fish, big family.'],
  ['tide-squire', 'Foam Squire', 'tide', 2, 2, 3, 'creature', 'common', '♟', ['Shield'], '', 'Shield. His bubble has seen things.'],
  ['tide-current', 'Riptide', 'tide', 2, 0, 0, 'spell', 'common', '↩', [], 'bounce', 'Return the strongest enemy creature to its hand.'],
  ['tide-oracle', 'Pearl Oracle', 'tide', 3, 2, 4, 'creature', 'rare', '◎', [], 'draw:1', 'Battlecry: draw a card.'],
  ['tide-turtle', 'Reefback Turtle', 'tide', 3, 1, 7, 'creature', 'common', '🐢', ['Guard', 'Armor'], '', 'Guard, Armor. The reef is load-bearing.'],
  ['tide-surge', 'Deep Surge', 'tide', 3, 0, 0, 'spell', 'rare', '🌊', [], 'draw:2', 'Draw 2 cards.'],
  ['tide-serpent', 'Brine Serpent', 'tide', 4, 4, 5, 'creature', 'rare', '🐍', ['Venom'], '', 'Venom. One drop ends arguments.'],
  ['tide-chanter', 'Wave Chanter', 'tide', 4, 3, 5, 'creature', 'common', '♪', ['Rally'], '', 'Rally. The chorus lifts every blade.'],
  ['tide-spring', 'Moonlit Spring', 'tide', 2, 0, 0, 'relic', 'rare', '♨', [], 'relic:heal', 'Relic: at start of your turn, heal your hero 2.'],
  ['tide-mend', 'Tidal Mend', 'tide', 2, 0, 0, 'spell', 'common', '✚', [], 'heal:6', 'Restore 6 life to your hero.'],
  ['tide-leviathan', 'Kessig Leviathan', 'tide', 7, 7, 9, 'creature', 'epic', '🦑', ['Guard'], 'draw:2', 'Guard. Battlecry: draw 2 cards.'],
  ['tide-queen', 'Nerissa, Tide Queen', 'tide', 8, 6, 8, 'creature', 'legendary', '♕', ['Ward', 'Rally'], 'heal:5', 'Ward, Rally. Battlecry: heal 5.'],
  ['tide-pearl', 'Abyssal Pearl', 'tide', 4, 0, 0, 'relic', 'epic', '●', [], 'relic:draw', 'Relic: at start of your turn, draw a card.'],
  // ---- Thorn (Leaf): growth, thorns, swarms ----
  ['thorn-sprout', 'Briar Sprout', 'thorn', 1, 1, 1, 'creature', 'common', '🌱', ['Echo'], '', 'Echo. Plant one, harvest two.'],
  ['thorn-fox', 'Moss Fox', 'thorn', 2, 2, 2, 'creature', 'common', '🦊', ['Stealth'], '', 'Stealth. The forest keeps its secrets.'],
  ['thorn-bear', 'Bramble Bear', 'thorn', 3, 3, 5, 'creature', 'common', '🐻', ['Thorns'], '', 'Thorns. Hug at your own risk.'],
  ['thorn-growth', 'Wild Growth', 'thorn', 2, 0, 0, 'spell', 'common', '❧', [], 'buff:2:3', 'Give a friendly creature +2/+3.'],
  ['thorn-druid', 'Elder Druid', 'thorn', 3, 2, 3, 'creature', 'rare', '☘', ['Rally'], '', 'Rally. Roots remember every name.'],
  ['thorn-wasp', 'Thorn Wasp', 'thorn', 3, 3, 2, 'creature', 'rare', '🐝', ['Venom', 'Rush'], '', 'Venom, Rush. Small, fast, final.'],
  ['thorn-wall', 'Living Wall', 'thorn', 4, 2, 8, 'creature', 'common', '♜', ['Guard', 'Thorns'], '', 'Guard, Thorns. It grows toward trouble.'],
  ['thorn-rain', 'Seed Rain', 'thorn', 4, 0, 0, 'spell', 'rare', '✿', [], 'summon:thorn-sprout:3', 'Summon three 1/1 Briar Sprouts.'],
  ['thorn-heart', 'Heartwood Idol', 'thorn', 3, 0, 0, 'relic', 'rare', '♣', [], 'relic:thorns', 'Relic: your hero has Thorns.'],
  ['thorn-stag', 'Grove Stag', 'thorn', 5, 5, 6, 'creature', 'epic', '🦌', ['Lifesteal', 'Guard'], '', 'Lifesteal, Guard. Antlers like a cathedral.'],
  ['thorn-wrath', "Nature's Verdict", 'thorn', 5, 0, 0, 'spell', 'epic', '⚖', [], 'destroy', 'Destroy the strongest enemy creature.'],
  ['thorn-mother', 'Sylvaris, Grove Mother', 'thorn', 8, 7, 9, 'creature', 'legendary', '♛', ['Rally', 'Ward'], 'summon:thorn-bear:2', 'Rally, Ward. Battlecry: summon two Bramble Bears.'],
  ['thorn-crown', 'Crown of Antlers', 'thorn', 4, 0, 0, 'relic', 'epic', '♔', [], 'relic:grow', 'Relic: at start of your turn, a random ally gets +1/+1.'],
  // ---- Storm (Bolt): burst, fury, resonance ----
  ['storm-spark', 'Spark Runner', 'storm', 1, 2, 1, 'creature', 'common', 'ϟ', ['Rush'], '', 'Rush. Arrives before the thunder.'],
  ['storm-hawk', 'Gale Hawk', 'storm', 2, 3, 1, 'creature', 'common', '🦅', ['Rush'], '', 'Rush. The wind files a complaint.'],
  ['storm-bolt', 'Chain Bolt', 'storm', 2, 0, 0, 'spell', 'common', '⚡', [], 'dmg:2draw', 'Deal 2 damage. Draw a card.'],
  ['storm-duelist', 'Tempest Duelist', 'storm', 3, 3, 3, 'creature', 'rare', '⚔', ['Fury'], '', 'Fury. Honor, twice per turn.'],
  ['storm-warden', 'Sky Warden', 'storm', 3, 2, 5, 'creature', 'common', '♜', ['Guard', 'Shield'], '', 'Guard, Shield. Holds the high road.'],
  ['storm-surge', 'Mana Surge', 'storm', 1, 0, 0, 'spell', 'rare', '✧', [], 'mana:2', 'Gain 2 mana this turn only.'],
  ['storm-roc', 'Thunder Roc', 'storm', 5, 6, 4, 'creature', 'epic', '🦢', ['Rush', 'Pierce'], '', 'Rush, Pierce. The sky breaks open.'],
  ['storm-choir', 'Storm Choir', 'storm', 4, 3, 4, 'creature', 'rare', '♪', ['Echo'], 'dmg:2', 'Echo. Battlecry: deal 2 damage.'],
  ['storm-rod', 'Lightning Rod', 'storm', 3, 0, 0, 'relic', 'rare', '†', [], 'relic:spell', 'Relic: your spells deal +1 damage.'],
  ['storm-wrath', 'Heavenfall', 'storm', 6, 0, 0, 'spell', 'epic', '☇', [], 'dmg:7', 'Deal 7 damage to any target.'],
  ['storm-titan', 'Galvorn, Storm Titan', 'storm', 9, 9, 9, 'creature', 'legendary', '♚', ['Fury', 'Guard'], 'aoe:3', 'Fury, Guard. Battlecry: 3 damage to all enemies.'],
  ['storm-djinn', 'Cyclone Djinn', 'storm', 4, 4, 4, 'creature', 'common', '🌀', ['Stealth'], '', 'Stealth. You hear it after it leaves.'],
  ['storm-eye', 'Eye of the Gale', 'storm', 4, 0, 0, 'relic', 'epic', '◐', [], 'relic:mana', 'Relic: you have +1 max mana.'],
  // ---- Frost (Shard): freeze, armor, stall ----
  ['frost-wisp', 'Rime Wisp', 'frost', 1, 1, 2, 'creature', 'common', '❄', ['Frostbite'], '', 'Frostbite. A cold shoulder, weaponized.'],
  ['frost-scout', 'Glacier Scout', 'frost', 2, 2, 2, 'creature', 'common', '♟', ['Stealth'], '', 'Stealth. Footprints fill with snow.'],
  ['frost-shard', 'Ice Shard', 'frost', 1, 0, 0, 'spell', 'common', '◆', [], 'dmg:2', 'Deal 2 damage to any target.'],
  ['frost-knight', 'Frost Knight', 'frost', 3, 3, 4, 'creature', 'rare', '♞', ['Shield'], '', 'Shield. His oath froze solid years ago.'],
  ['frost-wall', 'Glacier Wall', 'frost', 3, 0, 7, 'creature', 'common', '▦', ['Guard', 'Armor'], '', 'Guard, Armor. It moves at its own pace.'],
  ['frost-nova', 'Deep Freeze', 'frost', 4, 0, 0, 'spell', 'rare', '✳', [], 'freezeall', 'Freeze all enemy creatures.'],
  ['frost-wolf', 'Winter Wolf', 'frost', 4, 4, 4, 'creature', 'common', '🐺', ['Frostbite'], '', 'Frostbite. The pack hunts in silence.'],
  ['frost-sage', 'Rime Sage', 'frost', 4, 2, 6, 'creature', 'rare', '☾', ['Ward'], 'draw:1', 'Ward. Battlecry: draw a card.'],
  ['frost-aegis', 'Aegis of Rime', 'frost', 3, 0, 0, 'relic', 'rare', '🛡', [], 'relic:armor', 'Relic: at start of your turn, gain 2 Armor.'],
  ['frost-plate', 'Permafrost Plate', 'frost', 2, 0, 0, 'spell', 'common', '⬢', [], 'armor:5', 'Gain 5 Armor.'],
  ['frost-mammoth', 'Elder Mammoth', 'frost', 6, 6, 8, 'creature', 'epic', '🦣', ['Guard', 'Armor'], '', 'Guard, Armor. Older than the arena.'],
  ['frost-queen', 'Isolde, Frost Queen', 'frost', 8, 7, 8, 'creature', 'legendary', '♕', ['Ward', 'Frostbite'], 'freezeall', 'Ward, Frostbite. Battlecry: freeze all enemies.'],
  ['frost-heart', 'Heart of Winter', 'frost', 4, 0, 0, 'relic', 'epic', '❆', [], 'relic:freeze', 'Relic: at start of your turn, freeze a random enemy.'],
  // ---- Void (Rune): drain, secrets of the rune, combo ----
  ['void-acolyte', 'Rune Acolyte', 'void', 1, 1, 1, 'creature', 'common', '◉', ['Echo'], '', 'Echo. The rune repeats itself.'],
  ['void-shade', 'Umbral Shade', 'void', 2, 3, 1, 'creature', 'common', '☽', ['Stealth'], '', 'Stealth. A shadow with a grudge.'],
  ['void-drain', 'Soul Siphon', 'void', 2, 0, 0, 'spell', 'common', '♠', [], 'drain:3', 'Deal 3 to the enemy hero. Heal 3.'],
  ['void-warden', 'Rune Warden', 'void', 3, 2, 5, 'creature', 'rare', '♜', ['Guard', 'Ward'], '', 'Guard, Ward. It reads you first.'],
  ['void-leech', 'Grave Leech', 'void', 3, 3, 3, 'creature', 'rare', '♥', ['Lifesteal'], '', 'Lifesteal. It shares. Reluctantly.'],
  ['void-hex', 'Withering Hex', 'void', 3, 0, 0, 'spell', 'rare', '☠', [], 'hex', 'Destroy a creature with 3 or less Health.'],
  ['void-revenant', 'Rune Revenant', 'void', 4, 4, 3, 'creature', 'common', '♝', ['Rush'], '', 'Rush. Death was only a draft.'],
  ['void-oracle', 'Starless Oracle', 'void', 4, 3, 5, 'creature', 'rare', '✶', [], 'draw:2', 'Battlecry: draw 2 cards.'],
  ['void-altar', 'Altar of Echoes', 'void', 3, 0, 0, 'relic', 'rare', '⌂', [], 'relic:echo', 'Relic: the first card you play each turn echoes.'],
  ['void-rift', 'Rift Collapse', 'void', 6, 0, 0, 'spell', 'epic', '◎', [], 'aoe:5', 'Deal 5 damage to all enemy creatures.'],
  ['void-knight', 'Oathless Knight', 'void', 5, 5, 5, 'creature', 'epic', '♞', ['Pierce', 'Lifesteal'], '', 'Pierce, Lifesteal. His oath is to the void.'],
  ['void-lich', 'Malachar, Rune Lich', 'void', 9, 8, 9, 'creature', 'legendary', '♚', ['Ward', 'Lifesteal'], 'drain:4', 'Ward, Lifesteal. Battlecry: drain 4 from the enemy hero.'],
  ['void-crown', 'Crown of the Hollow', 'void', 5, 0, 0, 'relic', 'epic', '♛', [], 'relic:drain', 'Relic: at end of your turn, drain 1 from the enemy hero.'],
];

export const CARDS = RAW.map(([id, name, faction, cost, atk, hp, type, rarity, glyph, kw, effect, text]) =>
  ({ id, name, faction, cost, atk, hp, type, rarity, glyph, kw, effect, text }));
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const RARITY_ORDER = { common: 0, rare: 1, epic: 2, legendary: 3 };

// Three ready-made 24-card decks, one per play style, plus faction decks for rivals.
export const PRESET_DECKS = [
  { id: 'ember-rush', name: 'Ember Rush', faction: 'ember', blurb: 'Rush creatures and burn. End it before turn eight.',
    cards: ['ember-imp', 'ember-imp', 'ember-hound', 'ember-hound', 'ember-sprite', 'ember-lance', 'ember-lance', 'ember-knight', 'ember-dancer', 'ember-dancer', 'ember-burst', 'ember-forge', 'ember-golem', 'ember-phoenix', 'ember-crown', 'storm-spark', 'storm-spark', 'storm-hawk', 'storm-bolt', 'storm-duelist', 'storm-roc', 'ember-storm', 'ember-dragon', 'storm-wrath'] },
  { id: 'tide-control', name: 'Tide Control', faction: 'tide', blurb: 'Draw, heal, freeze the board, win with queens.',
    cards: ['tide-minnow', 'tide-minnow', 'tide-squire', 'tide-current', 'tide-oracle', 'tide-turtle', 'tide-surge', 'tide-serpent', 'tide-chanter', 'tide-spring', 'tide-mend', 'tide-leviathan', 'tide-queen', 'tide-pearl', 'frost-wisp', 'frost-shard', 'frost-knight', 'frost-nova', 'frost-sage', 'frost-aegis', 'frost-plate', 'frost-mammoth', 'frost-queen', 'frost-heart'] },
  { id: 'thorn-void', name: 'Thorn & Void', faction: 'thorn', blurb: 'Grow a wall of thorns, drain what climbs over.',
    cards: ['thorn-sprout', 'thorn-sprout', 'thorn-fox', 'thorn-bear', 'thorn-bear', 'thorn-growth', 'thorn-druid', 'thorn-wasp', 'thorn-wall', 'thorn-rain', 'thorn-heart', 'thorn-stag', 'thorn-wrath', 'thorn-mother', 'void-acolyte', 'void-shade', 'void-drain', 'void-warden', 'void-leech', 'void-hex', 'void-revenant', 'void-oracle', 'void-altar', 'void-lich'] },
];

export function factionDeck(faction, seedSalt = 0) {
  const pool = CARDS.filter((c) => c.faction === faction);
  const deck = [];
  pool.forEach((c, i) => { deck.push(c.id); if (i % 2 === seedSalt % 2 && c.rarity !== 'legendary') deck.push(c.id); });
  return deck.slice(0, 26);
}
