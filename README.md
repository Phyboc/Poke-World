# Duel of the Martial Forest

A single-player murim (Korean martial-arts fantasy) duel game. You face twenty rivals in a rising trial, reading their techniques and answering with the right counter school inside a six-second window. Everything is original content — no external assets, no network calls, no build step.

## Run it

```bash
cd murim
bun server.js
# http://127.0.0.1:8791
```

The server binds to `127.0.0.1` only. You can also open `murim/index.html` directly from disk — the game is plain HTML/CSS/JS with classic scripts, so no bundler or module server is required.

## How a duel works

1. **One side declares an art.** The defender sees its school and has **6 seconds** to answer.
2. **Counter with the school that beats it** — Sword → Fist → Palm → Finger → Blade → Sword. A correct read takes only **35% damage** and grants **+30 Flow**. During the defence, countering arts are marked **COUNTER** and listed first; non-counter attacks are dimmed. Answering with an attack art that does not counter still lets the strike land in full — and deals nothing to the attacker.
3. **Qi fuels everything.** Damage scales with remaining Qi (55–100%), and an art you cannot pay for fizzles. **Steady Breath** trades your turn for 22 Qi.
4. **Support arts** (breathing, healing, guard, focus) can be used on your turn or as an answer to an incoming strike, where they reduce damage instead of countering.
5. **Flow** charges from repeated schools (+28), school switches (+14) and counters (+30). At **100 Flow**, school ultimates appear above your techniques.
6. **Stances** are chosen before each duel: Aggressive (+15% dealt, +10% taken), Balanced, Guarded (−15% taken, −10% dealt).
7. Techniques gain **mastery ranks** with use (+6% power per rank, up to +3), saved permanently.
8. **Defend instead of answering:** **Guard** (4 Qi) takes 55% less damage and grants +5 Flow; **Dodge** (3 Qi) rolls `12% + 8×your movement score − 5×their movement score`, clamped 5–65%. A clean dodge evades entirely and grants +10 Flow; a failed dodge takes 20% extra damage.
9. **Movement arts** are passive drafts (Light Step, Swallow Skim, Cloud Step, Shadowless Stride). Their rank and tier feed the movement score, so better arts and mastery raise dodge chance against every rival — while a swift rival lowers it.
10. **Coins** drop from every strike that lands, wins pay a purse, and forfeiting a duel costs 15% of your coins.
11. **Cooldowns and proficiency.** Every attack and support art goes on cooldown after use — tier 1 for 2 turns, tier 2 for 3, tier 3 for 4, support arts for 2 and ultimates for 5. Cooldowns tick down at the start of your next turn; a cooling art is dimmed, shows `CD n`, and cannot attack or counter. Guard, Dodge and movement arts have no cooldown. Each use also adds **+2 proficiency** (per art, 0–100, saved permanently); at **40** the art's cooldown drops by one turn and at **80** by two.

### School ultimates

| School | Ultimate | Power | Qi | Effect |
| --- | --- | --- | --- | --- |
| Sword | Ten Thousand Graves | 52 | 23 | bleed |
| Fist | Heaven-Shattering Fist | 50 | 22 | weaken |
| Palm | Buddha Descends | 48 | 22 | drain |
| Finger | Thousand Needle Rain | 46 | 20 | bleed |
| Blade | Executioner's Verdict | 54 | 24 | pierces guard |

Ultimates cannot be drafted or mastered, and a counter only cuts them to 60%.

## Progression

### Experience and minor realms
- Duel wins grant XP (stage wins scale with the rival; losses grant a little).
- The trial has twenty stages. A win pays a purse and XP that climb steeply to stage 10 (65 coins and 350 XP), then by a smaller step to stage 20 (95 coins and 450 XP), so a late stage is worth more than stage 10 but does not out-earn the ladder.
- A full XP bar advances a **minor stage**: Early → Middle → Late.
- Five major realms × three minor stages = 15 realm levels:
  Body Tempering, Meridian Opening, Qi Gathering, Foundation Building, Core Formation.
- Each level raises max HP (+5) and max Qi (+3).

### Major breakthroughs
- At **Late** of a major realm the XP bar stops at a **major gate**.
- Face your **Inner Demon** in a tribulation duel to enter the next major realm.
- Every failed attempt grants **insight**: the demon returns 8% weaker and you deal 10% more damage per attempt, so repeated tries genuinely improve your odds.
- A rare **Heavenly Fate Token** (5% drop from a stage win) bypasses a major gate instantly. It is consumed from the home screen.

## Face, sects and manuals

- **Face** is reputation, 0–100. Wins raise it (more for later stages), losses and forfeits lower it. Each rank — Noticed, Respected, Renowned, Living Legend — adds a manual discount and a larger victory purse.
- **Sects** are a permanent choice of three: Sword Pavilion, Cloud Palm Sect or Iron Fist Temple. Joining grants the sect's opening art and one lesson point; every win earns another (bosses earn two). Each sect has four passive lessons (HP/Qi, school damage, guard, healing, dodge or a low-health defence); the final lesson is a **Qinggong** node that adds dodge and makes every movement dodge and yard drill grant +1 extra mastery.
- The **training yard** turns victories into movement training: every win grants 2 sessions, and each session spends coins (10/15/25 by current rank) to add mastery to a movement art you choose. This is the only way to rank a lower-tier art once a higher-tier one is known.
- The **Wandering Peddler** sells three manuals for coins. Stock is fixed until your next victory, each manual can be bought once, and prices rise with tier. Movement-art manuals cost extra. The stock pool is limited by the stages you have unlocked, and **tier 3 volumes are only offered to a Respected name** (face 40).
- Buying a manual does not teach the art: the copy becomes an unread **volume** on your bookshelf, held in the save's item inventory.

### Library and study

- A bought manual waits on the home-screen **bookshelf** as an unread volume. **Read** it to spend **1 training session** and learn the art for good — the same sessions the training yard spends, so a purchase is a claim on your drills, not a free art.
- Every attack and support art you own appears in the home-screen **library**, with its current cooldown, proficiency bar and how many turns proficiency has cut.
- **Style branches** sit behind each sect's master. Finish all four lessons to face the **sect master**; a win opens that sect's style: three more lessons and the style's own art (`swordfall`, `palmdrop`, `fistquake`), bought with lesson points. Style arts never appear in a draft or at the peddler, and the master record lives in `save.masters`.
- **Study** an art between duels for coins to add **4 proficiency** per session. Higher tiers cost more, and the price rises as that art's proficiency grows, so a study session is a shortcut for coins rather than a free path to mastery.
- Study follows the combat thresholds: at 40 proficiency the art's cooldown drops by one turn, and at 80 by two.
- Movement arts have no proficiency; rank them in the **training yard** instead.

## Rivals

Ten stages, each with a distinct school and portrait: Bandit Scout, Rogue Blade, Iron Monk, Silent Fingers, Twin Palm Adept, Crimson Swordsman, Shadow Blade, Venom Sage, Sword Saint, and the Demon Cult Elder. Defeating a stage unlocks the next and offers a draft of two new arts.

Four rivals are **multi-phase bosses** (Iron Monk, Crimson Swordsman, Sword Saint, Demon Cult Elder; the Elder has two extra phases). Crossing a health threshold shifts their stance, restores Qi and adds techniques, shown by phase pips on their plate and a red enrage aura.

## The ranking ladder

- Beside the twenty-stage trial sits an endless **ladder** of ranked challengers. A new save starts at rank 1, beating the challenger for your rank promotes you one step, and the board shows the next four ranks — the rest stay sealed.
- Challengers are **generated from the rank**, so a given rank always fields the same fighter. Their HP and Qi are matched to your realm: 90% of yours at the bottom, rising to 115%.
- Their kits start at tier 1 arts and reach a higher tier every 4 ranks, always including at least one art of that tier; they carry five attacks and one support art.
- **Difficulty and pay plateau at rank 9.** Past `M.LADDER.capRank` (8, so rank #9) the challenger's HP, Qi and art tier stop rising, and the purse stops growing with them: every rank above 9 is the same fight for the same base 54 coins and 156 XP. The ladder then measures standing, not income — the trial stays the better place to earn.
- A ladder win pays coins, XP, one training session and Face, but never a draft or a sect point. A loss costs a little Face. Only your rank persists — a duel in progress is not saved.
- The header shows your rank, and the **Ladder** tab beside **Home** opens the board.

## The arena

- **Contracts** are single duels under one rule: Blade Only (no dodge), No Shield (no guard) and Swift Kill (win within 12 of your turns). A clean win pays coins, XP, face, training sessions and a sect point; Swift Kill pays nothing if the fight runs long.
- A rule that takes a defence away also takes strength off the challenger: No Shield fields 80% of your HP and Qi, Swift Kill 85%. The contract is a harder read, not a lost fight.
- **The bracket** is four fighters in two rounds: semi-final, then final. The purse pays only at the final, and a loss closes the run. Bracket progress lives in the save (`tournament`), so a refresh between bouts keeps it.
- Both tracks draw their fighters from your own realm, so they stay fair beside the trial and the ladder.

## Grudges

- A **trial loss leaves a name behind**. The rival who beat you waits on the home screen as a **grudge**: a rematch for 30 coins plus 6 per stage, 10 face and one training session. A win clears it; a forfeit keeps it but does not harden it.
- Each further loss to the same rival makes that rival **6% stronger**, up to 3 times. The grudge never blocks the trial, and it lives in `save.nemesis` (`stage`, `boosts`), which migrates on load.

## Road rumors

- Each trial win turns up one **rumor** for the stage ahead: a beggar names an old wound (the rival starts at 90% HP), a drummer lends Flow (+25 at the start), a guard reports a rival who fights angry (their stance is Aggressive), or a drunk monk points out a short Qi pool (the rival starts at 85% Qi).
- A rumor is free, holds for one duel at that stage, and is spent when the duel begins. It lives in `save.rumor` (`id`, `stage`) and migrates on load. Only the trial reads it; the ladder, arena and grudges are untouched.

## Alchemy and pills

- **Spirit herbs** drop from 45% of wins, whatever the mode, and the home-screen herb basket sells one for 18 coins.
- **Pills** are permanent gains: pay coins and herbs, brew once, and the effect stays. Iron Bone (+10 max HP), Spirit Gathering (+8 max Qi) and Five Venom (+3% damage with every art).
- Each pill has a cap (10 / 10 / 6), so coins buy a floor of power rather than a runaway. Pills feed the same passive pool as sect lessons and meridians, and both fields migrate with the save.

## Spirit treasures

- Ten treasures wait in the trial: a weapon, a robe and a talisman slot, and one item worn in each. A worn treasure is a permanent passive — school damage, HP, Qi, dodge, healing or damage taken — and it joins the same pool as pills, sect lessons and meridians.
- Each stage that carries one drops it on the first win there. The result screen names it, and the home-screen **Treasures** fold shows every item you own, with a button to wear or remove it per slot.
- `save.treasures` holds the owned ids and `save.equipped` holds one id per slot. Both migrate on load: unknown ids are dropped, and an item must be owned to be worn.

## Meridians and qi deviation

- **Insight persists in the save.** A failed tribulation leaves 1 insight point for each of the first 3 attempts at a gate, and entering a new realm leaves 1 more. A clean run gathers 4 points; a struggling one gathers up to 16.
- Insight buys the **twelve meridians**, an ordered chain on the home screen at 1 point each. Every meridian is a permanent passive: HP, Qi, all-art damage, healing, dodge or damage taken. They fold into `engine.passiveBonuses()` beside the sect lessons, so one aggregator feeds every passive in a duel.
- With **3 meridians open** you may **overdraw** in a duel: spend the turn to push Qi 35% past its limit, with a 25% chance of a **qi deviation**. Qi above the limit raises the Qi damage factor, so an overcharged art hits up to 16% harder; a breath or a hit refund tops the surplus up instead of clamping it away. A new stack narrows max Qi in the same duel, and each stack cuts 5% of damage, up to 3. A won duel settles one stack, and so does 1 training session on the meridian card.
- `save.insight`, `save.meridians` and `save.deviation` round-trip through export and import.

## Saves

- Progress lives in `localStorage` under `murim_duel_v2`.
- **Export Save** downloads a timestamped JSON file; **Import Save** validates and migrates it (rejects invalid files and newer versions).
- Transfers include realm level, XP, major attempts, tokens, insight, open meridians, qi deviation stacks, learned arts, mastery, avatar, coins, face, sect lessons, unread manual volumes and the rest of the item inventory.

## In-game help

- **Codex** (header button) explains the counter ring, guard/dodge, movement arts and the training yard, cooldowns and proficiency, the library, shelf and study, the ranking ladder, meridians and qi deviation, Flow, ultimates, sects, face, Qi, stances, realms and tokens.
- A **first-duel tutorial** appears once on a new save and covers the same ground in four short steps.

## Roadmap

The build plan lives in [ROADMAP.md](ROADMAP.md): finished systems, the item in progress and the ones queued behind it, each with acceptance criteria.

## Project structure

```
murim/
  index.html      entry point
  styles.css      theme and layout
  server.js       tiny Bun static server (127.0.0.1:8791)
  js/data.js      schools, 50 techniques (incl. 5 ultimates and 4 movement arts), 20 rivals, sects, realms, palettes
  js/avatar.js    procedural pixel sprites (56×64, 2-frame idle, palette swaps)
  js/engine.js    duel rules, flow, statuses, XP/realms, items, save/migrate, AI
  js/views.js     home screen in sections, ladder board, stance picker, avatar editor
  js/ui.js        render dispatch, duel, results, codex, tutorial
  js/main.js      boot, tutorial trigger
```

## Development notes

- No build, dependencies or network requests. Edit the files and reload.
- To add a technique, append it to `M.TECH` in `js/data.js` with `power`, `cost`, `tier` and optional `effect` or support fields (`kind`, `recover`, `heal`, `guard`, `focus`, `cleanse`).
- To add a rival, append to `M.RIVALS` with stats, techs, stance and an avatar preset. Presets drive the shared 56×64 pixel sprite: skin, hair, robe, hair style, headband/hat, beard and scar.
- Sprites are drawn to a canvas at runtime, outlined, packed as a two-frame sheet and cached per palette, so the avatar editor's colour and style choices remain instant palette swaps.
- Balance was tuned with a headless simulation of the real engine across 80 full playthroughs; later rivals ramp from ~90% first-try wins down to the final boss at roughly one win in three.

## Content note

All creature-free, original martial arts, schools, realms and characters are written for this project. No Pokémon, manhwa or other licensed assets are included.
