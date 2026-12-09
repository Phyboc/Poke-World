# Build Roadmap

Living plan for *Duel of the Martial Forest*. One item is built, verified and committed at a time; finished items keep their `[x]` and a short note on what shipped. The sizes below are measured against the build as it stands, not against the genre.

## Done

- [x] **Core duel loop** — declare, six-second defence window, counter ring, Qi, Flow, stances, guard/dodge.
- [x] **Ten-stage trial** — rivals, bosses with phases, draft of two arts after each win, XP and realms.
- [x] **Face, sects and the peddler** — reputation, permanent sect lessons, rotating manual stock.
- [x] **Movement training yard** — coin drills that add mastery to a chosen movement art.
- [x] **Counter clarity** — countering arts marked and sorted first, beating school named in the defence callout.
- [x] **Procedural pixel sprites** — original 56×64 two-frame avatars, palette swaps, in-game avatar editor.
- [x] **Skill cooldowns and proficiency** — per-art turn cooldowns (tier 1/2/3 = 2/3/4, support 2, ultimate 5), `CD n` chips, dimmed cooling cards, +2 proficiency per use capped at 100, −1 cooldown turn at 40 and −2 at 80, persisted per art.
- [x] **Manual library and study** — the home-screen library lists every owned attack and support art with its cooldown, proficiency bar and cooldown cut; studying costs coins (+4 proficiency per session, price rises with tier and current proficiency), so proficiency can be built between duels and immediately lowers cooldowns at 40/80. Codex and README document it, and proficiency still round-trips through save/export/import.
- [x] **Foundations** — a generic `items` inventory in the save, the home screen split into `js/views.js` behind a `view` field, and a `d.mode` duel mode replacing the breakthrough flag, so the next feature adds data and a file instead of another block inside one function.
- [x] **Manual shelf** — the peddler's stock became a real item rather than an instant art: a bought volume waits unread on the home-screen bookshelf inside the generic `items` map, reading it spends one training session (the yard's currency), and tier 3 volumes only surface for a Respected name (face 40). Legacy saves that carried a `manuals` array still import, since those arts were already learned.
- [x] **Ranking ladder** — a second screen behind the `view` field (with a small view-driven nav), a `ladderRank` save field, and a `"ladder"` branch in `finish()` so ladder rewards never double-dip the trial's XP, purse or drafts. Challengers are generated from the rank and matched to the player's realm, so the board and the duel always agree.
- [x] **The arena: contracts and the bracket** — a third view (`arena`) beside Home and Ladder, three one-duel contracts whose rule is enforced in the engine (`playerDefend` refuses the banned defence, so the console cannot bypass it), and a four-fighter bracket whose progress lives in `save.tournament` and survives a refresh. A rule that bans a defence gives the challenger 80–85% of the player's HP and Qi, so the contract is a harder read rather than a lost fight. Measured on a mid-game save (realm 7, nine arts, two sect lessons) over 40 duels each: Blade Only 100%, No Shield 65%, Swift Kill 80% under a 12-turn limit, bracket semi-final 88%.
- [x] **Sect style branch and master trial** — each sect gains one three-node `style` branch behind a master duel. The master reads wider than one school (three school arts, two from other schools, the style art and two supports) at 115% HP and 110% Qi, so the player cannot counter every strike with the school they share; the same mid-game save wins 80% of master trials against 95% of trial stage 5. Style arts are `sectOnly`, so they never surface in drafts or the peddler, and `masters` migrates.
- [x] **Alchemy and pills** — spirit herbs drop from 45% of wins and the herb basket sells one for 18 coins; three pills (Iron Bone +10 HP, Spirit Gathering +8 Qi, Five Venom +3% damage) brew for coins and herbs with caps of 10 / 10 / 6. `herbs` and `pills` migrate and clamp on import.
- [x] **Meridians and qi deviation** — insight is promoted from the duel to `save.insight` (1 per failed gate attempt up to three, 1 per realm entered) and buys a twelve-node meridian chain at 1 point each. Sect lessons and meridians share one `engine.passiveBonuses()` aggregator, `dmgAll` and `take` join the damage pipeline, and three open meridians unlock an overdraw action (+35% max Qi for the turn, 25% deviation chance) whose deviation persists in the save as −8% max Qi and −5% damage per stack, settled by a win or a training session. Qi above the limit lifts the damage factor (a reference top of +16%), a refill tops the surplus up instead of clamping it, and a new stack narrows max Qi in the same duel.

## Sized against the current code

Sized against the build as it stands: `index.html`, `styles.css` (390 lines, 260 rules), `js/data.js` (296), `js/engine.js` (1110), `js/ui.js` (925), `js/avatar.js` (274). No build step, no framework, no tests — every surface is DOM built by string templates, saved to one `localStorage` object.

### Three facts that set every estimate

**1. One save object with an allowlist migrator.** `defaultSave()` plus `migrate()` in `engine.js` lists every field by hand. Any feature that persists state pays a ~10-line tax in two places; a field without a `migrate()` branch is silently dropped on import. `SAVE_KEY` is already `v2`, so a third version bump means writing the migration path, not just appending keys.

**2. `engine.onChange → ui.render` re-renders the whole app**, and home was one 267-line function (`renderHome`) that appended card after card. A new panel is easy; a new *screen* is not. Anything with navigation (map, faction standings, bracket view) needs the view layer hit first.

**3. The duel engine already accepts arbitrary opponents, but `finish()` hardcodes progression.** The tribulation creates a synthetic rival ("Inner Demon", `tribulationTechs`) through the same `resolve()` loop. So new *kinds* of duel are nearly free to build; the cost lands in `finish()`, which owns XP, purse, Face, sect points, drafts, and `unlocked` — plus the fact that **`engine.duel` is memory-only** (only `engine.save` persists). A multi-duel structure like a bracket cannot survive a refresh mid-duel; it needs its own progress field in the save.

### Revised table

| # | Feature | Original size | Sized to this code | Real delta |
|---|---------|---------------|--------------------|------------|
| 1 | Manual library + study | Small–Medium | **Small — mostly shipped** | shelf as items, session cost, rare gate (3–5 h) |
| 2 | Ranking ladder / contracts | Medium | **Medium (cheapest Medium)** | procedural rivals + a board view (1–2 d) |
| 3 | Meridians & qi deviation | Medium | **Medium** | persistent insight + 2 combat hooks (1.5–2.5 d) |
| 4 | Sect missions & tournament | Medium | **Done** | arena view, contracts, bracket state in the save |
| 5 | Weapon styles & master | Medium | **Done** | one style branch per sect behind a master duel |
| 6 | Alchemy / pills | Medium–Large | **Done (pills)** | herbs, three capped pills, herb basket; gathering still waits on the map |
| 7 | Faction reputation & war | Large | **Large, leaning XL** | second standing axis + tagged rivals + endings (4–6 d) |
| 8 | Open city/jianghu map | Large | **XL** | needs the view layer before a line of content (1–2 wk) |

Two revisions worth calling out: **feature 1 was already in the build**, and **feature 6 is bigger than listed** because there was no item or buff system at all.

## Feature sizing

### 1 · Manual library + study — already built, the rest is a delta

The peddler exists (`manualOffers()`: stock seeded by `wins` so it turns over only on victory, three slots, Face discount) and the library exists (`study()`, `studyCost()`: coins → `prof` → cooldown cuts at 40/80). The codex even states the current design out loud: *"a 'book' is a shop purchase rather than an item you carry and read."*

So the remaining work is three small edits: stop `buyManual()` from pushing straight into `learned`, render `manuals[]` as unread volumes, and gate reading behind a session. Sessions already exist as `save.drills` (spent by `trainMovement`), so reusing them costs nothing; a separate `reads` counter costs one save field. "Rare volumes need insight" is the only genuinely new mechanic: **insight is currently duel-scoped** (`player.insight`, reset to 0 in `begin()`, set from `majorFails` in `beginBreakthrough()`), so it must be promoted to the save to be spendable. That promotion is also feature 3's prerequisite.

Effort: 3–5 h once the item inventory exists. Without it, ~6 h and a `manuals` shape change that `migrate()` has to upgrade.

### 2 · Ranking ladder / duel contracts — the best value on the list

Everything needed already exists in pieces. `tribulationTechs(realmIndex)` generates a legal 5-art kit from the tier pool; `M.AVATAR_COLORS` plus `avatar.js` produce portraits for anyone. So a numbered-rank opponent is ~15 lines of generator, and `begin()` already runs on any rival object.

The work is decoupling from the trial: `save.unlocked` is Trial-only gating today and `finish()` reads `d.rivalIndex` for XP (`80 + 30 × index`), purse (`20 + 5 × index`), Face, and draft tier (`draftChoices` caps by `unlocked`). A ladder needs its own `rank` field and a `finish()` branch, or the two systems will double-dip rewards. Second piece: "challengers who seek you out" is a home-screen trigger — cheap, since home is already a stack of sections. Recommended first feature after the foundations: it reuses the most and teaches the least new machinery.

Effort: 1–2 d, plus balancing passes on generated kits.

### 3 · Meridians & qi deviation — cheap mechanically, because the hooks exist

`powerOf()` (rank scaling), `resolve()` (damage pipeline: qi factor, focus, guard, stances, school bonus, low-HP defence) and `sectBonuses()` (aggregates `eff` objects from a node list) are the three places a meridian tree plugs in. A `meridians` save field, an insight cost, and two new terms in the damage pipeline gets you 80% of the feature.

The risk side is nearly free for the same reason: "fizzle" already exists (`qi < cost` → 2 damage, qi zeroed), so overcharge is a matter of letting max Qi be exceeded and widening the existing fizzle condition. Deviation as a debuff is a save-persisted status applied in `begin()` — which is also the persistent-buff primitive feature 6 needs, built once.

The real cost is UX: twelve numbered meridians need a table or diagram surface, not a card on home. Small if it follows the sect-card pattern; Medium if it is a diagram.

Effort: 1.5–2.5 d, of which ~half is the panel.

### 4 · Sect missions & tournament — Medium, plus one refactor you cannot skip

The duel engine supports modifiers better than expected: `M.STANCES`, `phases` (threshold-triggered tech/stance/qi changes with log lines), and objective-free combat. A contract modifier ("no dodging", "under 6 turns") is a check in `finish()` — the same place rewards already live.

What is missing was a **mode concept**; with the duel mode field in place, trial and tribulation are already distinguished by `d.mode` instead of a boolean plus `rivalIndex === -1`. A tournament is a third mode (`"contract"`, `"bracket"`), which is why that field landed in the foundations rather than inside this item.

Second cost, easy to miss: an 8-fighter bracket is 7 duels for the player (or 3 if rounds are single-opponent). `engine.duel` does not persist, so bracket progress must be its own save field and the bracket screen must be re-enterable between fights. Also: 3 contracts × 3 sects = 9 objective definitions, and the sect card already proves the node-tree UI pattern.

Effort: 2–3 d.

### 5 · Weapon styles & master/apprentice — a data job wearing a code costume

`M.TECH` is ~50 flat entries (`cat`, `tier`, `power`, `cost`, optional `effect`/`kind`), so "weapon-specific art trees" is authoring, not engineering. The code side is one addition: `SECTS` nodes are a single linear 4-node chain with generic `eff` objects already summed by `sectBonuses()` — branching means relaxing `buySectNode`'s previous-node requirement to a per-branch parent, and `sectBonuses()` keeps working untouched.

The master trial is a duel with a reward (an unlocked branch), covered by the mode field. Budget honestly: the listed "300+ arts" is genre flavour, not scope. Six arms × two branches × three nodes ≈ 36 new arts, and each new arm has to be placed in `M.BEATS` or it silently bypasses the counter ring — that is the one real design trap.

Effort: 2–3 d, roughly 70% authoring and balance.

### 6 · Alchemy / pills — the one estimate that should go up

There was no item anywhere in the codebase: `tokens` is an integer, `manuals` is an array of ids that immediately become `learned`. There is no persistent buff either: `guard`/`focus`/`bleed`/`burn`/`weaken` are duel-scoped and tick down each turn inside `tickStatuses()`, and nothing carries between duels.

The inventory primitive in the foundations removes the first half of that cost. What remains is a save-persisted effect applied at `begin()`/`powerOf()` time. Split the feature: **pills as a coin sink with permanent stat gains = Medium (2 d)**; herb gathering stays blocked behind the map (feature 8).

Ingredients bought from the peddler (whose stock already rotates on `wins`) get you the recipes-and-brewing feel for a fraction of the work, and `M.TOKEN`'s drop mechanism is a working precedent for a rare reagent.

Effort: 2 d (pills only) / 4–5 d (with a real gathering loop).

### 7 · Faction reputation & sect war — Large, and it collides with the trial

`face` is a single 0–100 number with five ranks that already gate prices and purses (`M.FACE_RANKS`, consumed by `manualPrice()` and `finish()`). Standing is not a layer you add beside it — it is a second axis, and every rival has to be tagged (their titles reference sects — Cloud Sect, Poison Hall, Blood Plum Blossom — but that is prose, not data).

Three structural problems beyond the tagging: the trial is strictly linear and gated by `unlocked`, so branching outcomes mean reworking completion states; there is no ending at all today (win stage ten and the game simply stops offering drafts); and shop stock is keyed by a `wins`-seeded shuffle, so standing has to enter that seed or be applied as a filter.

Recommendation: do it after features 2–4 have established modes and multi-track progression, so standing can hang off a system that already supports parallel paths.

Effort: 4–6 d.

### 8 · Open city/jianghu map — XL, and it needed a prerequisite

The only item that requires architecture rather than content. There was no router, no view module, no navigation state: `ui.render()` branched on `engine.duel` and otherwise called `renderHome`, with every card appended to one panel. That prerequisite is the view layer in the foundations; a map with locations, travel, random events and inheritance sites now means adding a view, a `view` id in the save, and a nav surface.

On top of it the map is content-heavy: location data, event tables, encounter generation (reuse `tribulationTechs`), and a travel resource loop competing with coins and sessions.

Effort: 1–2 weeks after the split.

## Suggested order

1. **Foundations** — inventory in the save, the home screen split into `js/views.js` with a `view` field, `d.mode` replacing the `breakthrough` boolean. Do this first: it makes every item below cheaper.
2. **Manual shelf delta (0.5 d)** — finishes a feature that already exists, and proves the inventory primitive.
3. **Ranking ladder (1–2 d)** — highest value per line, because generated rivals already exist.
4. **Meridians (1.5–2.5 d)** — establishes persistent insight and the save-persisted buff that pills need.
5. ~~**Tournament arc (2–3 d)**~~ — **done**: the arena view, three contracts and the bracket.
6. ~~**Weapon trees (2–3 d)**~~ — **done**: one style branch per sect behind the master trial.
7. ~~**Pills (2 d)**~~ — **done**: herbs, three capped pills and the herb basket.
8. **Factions (4–6 d)** → **Map (1–2 wk)** — the two that change the shape of the game, last.

Rationale: 1 through 3 make the codebase cheaper for everything after them; 4 and 6 share the buff and tree machinery; 7 reuses 1 and 4; 8 depends on 2–5 existing so it can attach to parallel progression instead of replacing the trial.

## Cross-cutting risk, once per feature

- **Adding a save field without touching `migrate()`** makes imports silently lose it. The migrator's per-field allowlist is the most likely source of "my progress vanished" bugs in this project.
- **New combat arts must be placed in `M.BEATS`.** A school outside the counter ring is either unbeatable or bypasses the game's core read-and-answer loop. This is the trap in weapon trees and in pills that grant arts.
- **`finish()` is where every reward and gate converges.** Features that touch it deserve a manual pass through win, loss, forfeit and tribulation before moving on.

## Rules of the build

1. Everything stays local and offline: no build step, no network calls, no external assets.
2. One item at a time: implement, verify in the browser, commit, then start the next.
3. Each item leaves the save format backwards-compatible (migrate on load, never reject an older save).
4. New mechanics go into the Codex and README in the same commit.
