// Runebound Arena — the campaign ladder (3 acts, 12 rivals, 3 bosses),
// hero powers, draft relics, lethal puzzles and achievements.

export const HERO_POWERS = {
  ember: { name: 'Ember Bolt', glyph: '♨', cost: 2, text: 'Deal 1 damage to any target.' },
  tide:  { name: 'Healing Tide', glyph: '≋', cost: 2, text: 'Restore 2 life to your hero.' },
  thorn: { name: 'Sow Seeds', glyph: '❧', cost: 2, text: 'Summon a 1/1 Briar Sprout.' },
  storm: { name: 'Static Charge', glyph: 'ϟ', cost: 2, text: 'Deal 1 damage to the enemy hero.' },
  frost: { name: 'Rime Armor', glyph: '❄', cost: 2, text: 'Gain 2 Armor.' },
  void:  { name: 'Rune Drain', glyph: '◉', cost: 2, text: 'Drain 1 from the enemy hero.' },
};

// act, name, title, faction, life, difficulty 1-5, portrait glyph, taunt, boss mechanic
export const RIVALS = [
  { act: 1, name: 'Pippa Kindling', title: 'Arena Novice', faction: 'ember', life: 22, diff: 1, glyph: '♟', taunt: 'I brought matches. And optimism.', boss: '' },
  { act: 1, name: 'Bram Mossbeard', title: 'Gardener of Thorns', faction: 'thorn', life: 24, diff: 1, glyph: '♣', taunt: 'Mind the roses. They mind you.', boss: '' },
  { act: 1, name: 'Suki Wavewalker', title: 'Tide Adept', faction: 'tide', life: 26, diff: 2, glyph: '≋', taunt: 'The tide always collects its due.', boss: '' },
  { act: 1, name: 'Vulkara', title: 'Embermaw, Act I Boss', faction: 'ember', life: 32, diff: 3, glyph: '🐉', taunt: 'Little duelist. Warm-up is over.', boss: 'embermaw' },
  { act: 2, name: 'Fenwick Gale', title: 'Storm Runner', faction: 'storm', life: 28, diff: 2, glyph: 'ϟ', taunt: 'Blink and the duel is history.', boss: '' },
  { act: 2, name: 'Isolde', title: 'Frost Queen in Exile', faction: 'frost', life: 30, diff: 3, glyph: '♕', taunt: 'Kneel, or be preserved kneeling.', boss: '' },
  { act: 2, name: 'Mother Sylvaris', title: 'Voice of the Grove', faction: 'thorn', life: 32, diff: 3, glyph: '♛', taunt: 'The grove has already decided.', boss: '' },
  { act: 2, name: 'Nerissa', title: 'Tide Queen, Act II Boss', faction: 'tide', life: 38, diff: 4, glyph: '🦑', taunt: 'Drown politely, if you please.', boss: 'tidequeen' },
  { act: 3, name: 'The Oathless Knight', title: 'Champion of the Hollow', faction: 'void', life: 34, diff: 4, glyph: '♞', taunt: 'I swore nothing. I keep it perfectly.', boss: '' },
  { act: 3, name: 'Galvorn', title: 'Storm Titan Unbound', faction: 'storm', life: 36, diff: 4, glyph: '♚', taunt: 'The sky itself takes my side.', boss: '' },
  { act: 3, name: 'Isolde Ascendant', title: 'Heart of Winter', faction: 'frost', life: 38, diff: 5, glyph: '❆', taunt: 'Winter is not coming. It is here.', boss: '' },
  { act: 3, name: 'Malachar', title: 'Rune Lich, Final Boss', faction: 'void', life: 46, diff: 5, glyph: '☠', taunt: 'Your name is already carved, champion.', boss: 'runelich' },
];

export const BOSS_MECHANICS = {
  embermaw: 'Boss: at end of her turn, Vulkara deals 1 damage to your hero.',
  tidequeen: 'Boss: Nerissa heals 2 at the start of her turn and starts with a Reefback Turtle.',
  runelich: 'Boss: Malachar drains 1 from you each turn and enrages below 15 life (+1 mana).',
};

// Six lethal puzzles: a set board, a set hand, one turn to find the kill.
export const PUZZLES = [
  { name: 'Puzzle I — First Blood', hint: 'Rush plus burn is exactly lethal.', enemyLife: 7, enemyBoard: [], yourBoard: [['ember-hound', 3, 2]], hand: ['ember-imp', 'ember-lance'], mana: 3 },
  { name: 'Puzzle II — Through the Wall', hint: 'Pierce carries the excess home.', enemyLife: 5, enemyBoard: [['frost-wall', 0, 3]], yourBoard: [['storm-roc', 6, 4]], hand: ['storm-bolt'], mana: 2 },
  { name: 'Puzzle III — The Quiet Knife', hint: 'Stealth ignores the Guard. So does a spell.', enemyLife: 8, enemyBoard: [['thorn-wall', 2, 8]], yourBoard: [['void-shade', 3, 1]], hand: ['void-drain', 'frost-shard'], mana: 3 },
  { name: 'Puzzle IV — Double Step', hint: 'Fury attacks twice. Count both steps.', enemyLife: 9, enemyBoard: [['tide-turtle', 1, 7]], yourBoard: [['ember-dancer', 4, 2]], hand: ['ember-lance'], mana: 2 },
  { name: 'Puzzle V — Storm Arithmetic', hint: 'Resonance makes the second spell sing.', enemyLife: 11, enemyBoard: [], yourBoard: [['storm-duelist', 3, 3]], hand: ['storm-bolt', 'storm-wrath'], mana: 8 },
  { name: 'Puzzle VI — The Lich Answers', hint: 'Drain, burn, and a revenant walk into a throne room.', enemyLife: 13, enemyBoard: [['void-warden', 2, 5]], yourBoard: [['void-knight', 5, 5]], hand: ['void-drain', 'ember-lance', 'void-revenant'], mana: 8 },
];

// Draft Arena relics: run-long passives chosen between battles.
export const DRAFT_RELICS = [
  { id: 'dr-whetstone', name: 'Whetstone of Dawn', glyph: '⚔', text: 'Your creatures have +1 Attack.' },
  { id: 'dr-chalice', name: 'Chalice of Tides', glyph: '♨', text: 'Heal 3 after every victory.' },
  { id: 'dr-rod', name: 'Storm Rod', glyph: 'ϟ', text: 'Your spells deal +1 damage.' },
  { id: 'dr-seed', name: 'Seed of the Grove', glyph: '❧', text: 'Start each battle with a Briar Sprout.' },
  { id: 'dr-aegis', name: 'Rime Aegis', glyph: '❄', text: 'Start each battle with 4 Armor.' },
  { id: 'dr-rune', name: 'Hollow Rune', glyph: '◉', text: 'Draw an extra card each battle.' },
  { id: 'dr-crown', name: 'Crown of Coals', glyph: '♛', text: 'Deal 1 to the enemy hero each turn.' },
  { id: 'dr-pearl', name: 'Abyssal Pearl', glyph: '●', text: 'Draw a card at the start of your turn.' },
];

export const ACHIEVEMENTS = [
  { id: 'first-win', name: 'First Blood', glyph: '⚔', text: 'Win any duel.' },
  { id: 'act1', name: 'Act I Cleared', glyph: '♨', text: 'Defeat Vulkara, the Embermaw.' },
  { id: 'act2', name: 'Act II Cleared', glyph: '≋', text: 'Defeat Nerissa, Tide Queen.' },
  { id: 'champion', name: 'Runebound Champion', glyph: '♛', text: 'Defeat Malachar, the Rune Lich.' },
  { id: 'draft5', name: 'Arena Regular', glyph: 'ϟ', text: 'Win 5 Draft Arena battles in one run.' },
  { id: 'puzzle-all', name: 'Lethal Vision', glyph: '◉', text: 'Solve all six puzzles.' },
  { id: 'collector', name: 'Grand Collector', glyph: '❧', text: 'Collect 40 different cards.' },
  { id: 'combo', name: 'Resonance Master', glyph: '❄', text: 'Trigger elemental resonance 10 times.' },
  { id: 'wave5', name: 'Wave Breaker', glyph: '🌊', text: 'Clear 5 Endless Waves.' },
  { id: 'daily', name: 'Daily Duelist', glyph: '☀', text: 'Win a Daily Duel.' },
];
