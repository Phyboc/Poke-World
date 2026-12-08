# Build Roadmap

Living plan for *Duel of the Martial Forest*. One item is built, verified and committed at a time; finished items keep their `[x]` and a short note on what shipped.

## Done

- [x] **Core duel loop** — declare, six-second defence window, counter ring, Qi, Flow, stances, guard/dodge.
- [x] **Ten-stage trial** — rivals, bosses with phases, draft of two arts after each win, XP and realms.
- [x] **Face, sects and the peddler** — reputation, permanent sect lessons, rotating manual stock.
- [x] **Movement training yard** — coin drills that add mastery to a chosen movement art.
- [x] **Counter clarity** — countering arts marked and sorted first, beating school named in the defence callout.
- [x] **Procedural pixel sprites** — original 56×64 two-frame avatars, palette swaps, in-game avatar editor.
- [x] **Skill cooldowns and proficiency** — per-art turn cooldowns (tier 1/2/3 = 2/3/4, support 2, ultimate 5), `CD n` chips, dimmed cooling cards, +2 proficiency per use capped at 100, −1 cooldown turn at 40 and −2 at 80, persisted per art.

## Next

- [ ] **Manual library and study** — every manual you own lives in a Library screen; you can study one between duels to build proficiency with that art, and inspect arts you have not learned yet.
  - *Acceptance:* home-screen Library lists owned manuals and learned arts with proficiency bars; studying costs coins and adds proficiency without needing a duel; an art at 40/80 proficiency immediately shows one/two turns less cooldown; save/export/import still round-trips the new state; Codex gains a short section.

## Later

- [ ] **Post-duel summary** — a short recap of damage, counters, proficiency gained and coins earned.
- [ ] **Rival adaptivity** — rivals remember which school you favour and shift their answers after a few reads.
- [ ] **Accessibility pass** — keyboard-only defence selection, reduced-motion option, clearer colour contrast on dimmed cards.
- [ ] **Balance sweep** — re-run the headless simulation after cooldowns land and retune rival stats.

## Rules of the build

1. Everything stays local and offline: no build step, no network calls, no external assets.
2. One item at a time: implement, verify in the browser, commit, then start the next.
3. Each item leaves the save format backwards-compatible (migrate on load, never reject an older save).
4. New mechanics go into the Codex and README in the same commit.
