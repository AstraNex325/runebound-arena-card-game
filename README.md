[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/AstraNex325/runebound-arena-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/AstraNex325/runebound-arena-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# Runebound Arena

A complete card-duelling game that plays offline in desktop Chrome with
keyboard and mouse. Two heroes, growing mana, hands of rune-carved cards,
a board of summoned creatures, hero powers, relics and elemental resonance:
reduce the rival hero to 0 life before yours falls. Everything is procedural
— DOM/CSS art and WebAudio oscillator sound, no network requests, no
external assets.

Open `game/index.html` in a browser (or serve `game/` with any static
server) and play. `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to `out/` and writes `out/dossier.json`.

## Six modes

- **Campaign Ladder** — 3 acts, 12 named rivals, 3 bosses with real boss
  mechanics (Embermaw scorches you every turn, the Tide Queen heals and
  starts behind a turtle, the Rune Lich drains and enrages). Earn up to
  3 stars per rival, unlock the next and collect their faction's cards.
- **Draft Arena** — a roguelike run: pick 1 of 3 fifteen times (mana curve
  and faction mix shown while you pick), choose relics, then fight through
  battle / rest / shop nodes. Three losses end the run; nine wins crown you.
- **Daily Duel** — a date-seeded rival and deck, identical for every
  duelist on a given day.
- **Endless Waves** — escalating rivals with a running score; surviving a
  wave heals you into the next.
- **Puzzle Duels** — six lethal puzzles: a set board, a set hand, one turn
  to find the exact kill.
- **Two-Player Hotseat** — pass-and-play on one keyboard, with a pass
  screen hiding each hand between turns.

Plus a **Card Codex** (all 78 cards with collection status), achievements,
career stats and `localStorage` progress.

## Card pool

78 original cards across six factions/suits — Ember (Flame), Tide (Wave),
Thorn (Leaf), Storm (Bolt), Frost (Shard) and Void (Rune) — each with a
readable mana cost, attack, health, rarity gem (common / rare / epic /
legendary gold foil), unique glyph and rules text. Three card types:
creatures, spells and persistent relics. Fourteen keyword abilities:
Guard, Rush, Shield, Venom, Lifesteal, Pierce, Thorns, Ward, Echo, Fury,
Stealth, Rally, Frostbite and Armor. Six hero powers, one per faction.

**Elemental Resonance** is the combo system: play two or more cards of the
same faction in one turn and your spells and effects gain +1 power, with a
live combo meter on the table.

## Controls

- Mouse: click a glowing hand card to play it, click a ready creature then
  a target to attack, click the round hero-power button, End Turn button.
- Keyboard: `1`–`9` play a hand card, `Space` hero power, `Enter` end
  turn, `C` codex, `H` help, `Esc` cancel/close.

## Screenshots

`screenshots/` holds four real renders: the final-boss battle mid-game
(both hands, boards, life, mana, hero powers, relics, resonance meter and
battle log), the arena lobby (6 modes, 12-rival ladder, legendary wall,
deck choice, collection and achievements), a Draft Arena pick (three
legendaries, current deck, relics, run record, mana curve), and the
victory result screen — which shows both verdicts side by side, VICTORY
for the winner and DEFEAT for the fallen rival, with stars, the unlocked
card and surviving champions. The defeat screen is the same result screen
with the verdicts swapped (concede or lose any duel to see it).

## Structure

- `game/src/cards.js` — the 78-card pool, factions, keywords, preset decks
- `game/src/rivals.js` — 12 rivals, boss mechanics, puzzles, relics, achievements
- `game/src/engine.js` — battle engine: turns, combat, keywords, resonance
- `game/src/ai.js` — rival AI, five difficulty tiers, lethal and trade logic
- `game/src/render.js` — lobby, battle table, draft, result, codex, help
- `game/src/main.js` — mode flow, input, save data, AI turn pacing
- `game/src/audio.js` — procedural WebAudio sound effects
- `game/styles.css` — arena table, rune cards, faction colours, gold foil
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in program
