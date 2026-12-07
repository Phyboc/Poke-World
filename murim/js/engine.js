/* Duel rules, save data and AI. */
window.M = window.M || {};
(function () {
  "use strict";
  const M = window.M;
  const SAVE_KEY = "murim_duel_v2";
  const COUNTER_SECONDS = 6;

  const engine = M.engine = {
    save: null,
    duel: null,
    onChange: function () {},
    COUNTER_SECONDS
  };

  /* ---------- save ---------- */
  function defaultSave() {
    return {
      version: 2,
      wins: 0, losses: 0,
      unlocked: 1,
      realm: 0,
      breakthroughs: 0,
      learned: M.STARTING.slice(),
      mastery: {},
      avatar: Object.assign({}, M.DEFAULT_AVATAR)
    };
  }

  function clampRealm(n) {
    return Math.max(0, Math.min(M.REALMS.length - 1, n));
  }

  function migrate(raw) {
    const d = defaultSave();
    if (!raw || typeof raw !== "object") return d;
    if (raw.version > 2) return d;
    const out = d;
    if (Number.isFinite(raw.wins)) out.wins = raw.wins;
    if (Number.isFinite(raw.losses)) out.losses = raw.losses;
    if (Number.isFinite(raw.unlocked)) out.unlocked = Math.max(1, Math.min(M.RIVALS.length, raw.unlocked));
    if (Number.isFinite(raw.realm)) out.realm = clampRealm(raw.realm);
    else out.realm = clampRealm((Number.isFinite(raw.unlocked) ? raw.unlocked : 1) - 1);
    if (Number.isFinite(raw.breakthroughs)) out.breakthroughs = raw.breakthroughs;
    if (Array.isArray(raw.learned)) {
      out.learned = raw.learned.filter(id => M.TECH[id]);
      for (const id of M.STARTING) if (!out.learned.includes(id)) out.learned.push(id);
    }
    if (raw.mastery && typeof raw.mastery === "object") {
      for (const id of Object.keys(raw.mastery)) {
        if (M.TECH[id] && Number.isFinite(raw.mastery[id])) out.mastery[id] = raw.mastery[id];
      }
    }
    if (raw.avatar && typeof raw.avatar === "object") {
      out.avatar = Object.assign({}, M.DEFAULT_AVATAR, raw.avatar);
    }
    return out;
  }

  engine.load = function () {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      engine.save = migrate(raw ? JSON.parse(raw) : null);
    } catch (e) {
      engine.save = defaultSave();
    }
    return engine.save;
  };

  engine.persist = function () {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(engine.save)); } catch (e) {}
  };

  engine.reset = function () {
    engine.save = defaultSave();
    engine.persist();
    engine.onChange();
  };

  engine.avatar = function () {
    return Object.assign({}, M.DEFAULT_AVATAR, engine.save.avatar);
  };

  /* ---------- technique helpers ---------- */
  function rankOf(id) {
    const uses = engine.save.mastery[id] || 0;
    return Math.min(3, Math.floor(uses / 4));
  }

  function powerOf(id) {
    const t = M.TECH[id];
    if (!t || !t.power) return 0;
    if (t.ult) return t.power;
    return t.power * (1 + 0.06 * rankOf(id));
  }

  engine.techniqueView = function (id) {
    const t = M.TECH[id];
    return {
      id,
      name: t.name,
      cat: t.cat,
      kind: t.kind || "attack",
      cost: t.cost,
      power: Math.round(powerOf(id)),
      recover: t.recover || 0,
      heal: t.heal || 0,
      effect: t.effect || null,
      ult: !!t.ult,
      rank: t.ult ? 0 : rankOf(id)
    };
  };

  function isSupport(t) { return (t.kind || "attack") !== "attack"; }

  function log(html, cls) {
    engine.duel.log.push({ html, cls: cls || "" });
  }

  function makeFighter(name, hp, qi, techs, avatar) {
    return {
      name, hp, maxHp: hp, qi, maxQi: qi,
      techs: techs.slice(), avatar,
      guard: 0, focus: 0, bleed: 0, burn: 0, weaken: 0,
      flow: 0, lastSchool: null
    };
  }

  function useSupport(fighter, id) {
    const t = M.TECH[id];
    if (t.recover) fighter.qi = Math.min(fighter.maxQi, fighter.qi + t.recover);
    if (t.heal) fighter.hp = Math.min(fighter.maxHp, fighter.hp + t.heal);
    if (t.guard) fighter.guard = Math.max(fighter.guard, t.guard);
    if (t.focus) fighter.focus = 1;
    if (t.cleanse) { fighter.bleed = 0; fighter.burn = 0; }
  }

  function supportText(id) {
    const t = M.TECH[id];
    const bits = [];
    if (t.recover) bits.push(`+${t.recover} Qi`);
    if (t.heal) bits.push(`+${t.heal} HP`);
    if (t.guard) bits.push("brace for the next blow");
    if (t.focus) bits.push("next strike empowered");
    if (t.cleanse) bits.push("debuffs cleansed");
    return bits.join(" · ");
  }

  /* ---------- realms ---------- */
  engine.realm = function () {
    return M.REALMS[clampRealm(engine.save.realm)];
  };

  engine.playerStats = function () {
    const r = engine.realm();
    return { hp: r.hp, qi: r.qi };
  };

  engine.nextRealm = function () {
    return engine.save.realm < M.REALMS.length - 1 ? M.REALMS[engine.save.realm + 1] : null;
  };

  /* A breakthrough opens after each stage clear, up to one realm behind the gate. */
  engine.canBreakthrough = function () {
    const cap = Math.min(engine.save.unlocked - 1, M.REALMS.length - 1);
    return engine.save.realm < cap;
  };

  /* ---------- duel ---------- */
  engine.begin = function (index, stance) {
    const r = M.RIVALS[index];
    const ps = engine.playerStats();
    engine.duel = {
      rivalIndex: index,
      breakthrough: false,
      player: makeFighter("You", ps.hp, ps.qi, engine.save.learned, engine.avatar()),
      rival: makeFighter(r.name, r.hp, r.qi, r.techs, r.avatar),
      stance: stance || "balanced",
      attacker: "player",
      phase: "choose",
      pending: null,
      deadline: 0,
      log: [],
      result: null,
      choices: null,
      chosen: null,
      newRealm: null,
      lastHit: null
    };
    engine.duel.player.stance = engine.duel.stance;
    engine.duel.rival.stance = r.stance || "balanced";
    log(`The duel begins — <b>${r.name}</b> of ${r.title}.`, "gold");
    engine.onChange();
    if (engine.duel.attacker === "rival") rivalAttack();
  };

  function tribulationTechs(realmIndex) {
    const maxTier = Math.min(3, 1 + Math.floor(realmIndex / 3));
    const pool = Object.keys(M.TECH).filter(id => {
      const t = M.TECH[id];
      return !t.ult && (t.kind || "attack") === "attack" && (t.tier || 1) <= maxTier;
    });
    return shuffle(pool).slice(0, 5);
  }

  engine.beginBreakthrough = function () {
    if (!engine.canBreakthrough()) return;
    const target = M.REALMS[engine.save.realm + 1];
    const ps = engine.playerStats();
    engine.duel = {
      rivalIndex: -1,
      breakthrough: true,
      player: makeFighter("You", ps.hp, ps.qi, engine.save.learned, engine.avatar()),
      rival: makeFighter("Inner Demon", target.hp, target.qi, tribulationTechs(engine.save.realm + 1), {
        skin: "#9fb4c7", hair: "#dfe8f0", robe: "#1b2b44",
        style: "hood", accessory: "none", beard: "none", scar: true
      }),
      stance: "balanced",
      attacker: "player",
      phase: "choose",
      pending: null,
      deadline: 0,
      log: [],
      result: null,
      choices: null,
      chosen: null,
      newRealm: null,
      lastHit: null
    };
    engine.duel.player.stance = "balanced";
    engine.duel.rival.stance = "balanced";
    log(`The tribulation gathers. To reach <b>${target.name}</b>, you must break your inner demon.`, "gold");
    engine.onChange();
  };

  engine.playerAttack = function (id) {
    const d = engine.duel;
    if (!d || d.phase !== "choose" || d.attacker !== "player") return;
    if (id === "__breath") {
      d.player.qi = Math.min(d.player.maxQi, d.player.qi + 22);
      log(`You settle your breathing. <span class="good">+22 Qi</span>`, "good");
      endTurn();
      return;
    }
    const t = M.TECH[id];
    if (!t || d.player.qi < t.cost) return;
    if (t.ult && d.player.flow < 100) return;

    if (isSupport(t)) {
      d.player.qi -= t.cost;
      useSupport(d.player, id);
      bumpMastery(id);
      log(`You use <b>${t.name}</b> — <span class="good">${supportText(id)}</span>`, "good");
      endTurn();
      return;
    }

    d.pending = id;
    d.phase = "counter";
    engine.onChange();
    setTimeout(() => rivalCounter(id), 650);
  };

  engine.playerCounter = function (id) {
    const d = engine.duel;
    if (!d || d.phase !== "counter" || d.attacker !== "rival") return;
    resolve(id);
  };

  engine.timeoutCounter = function () {
    const d = engine.duel;
    if (!d || d.phase !== "counter" || d.attacker !== "rival") return;
    const aff = d.player.techs.filter(id => M.TECH[id].cost <= d.player.qi);
    const pick = aff.length ? aff[Math.floor(Math.random() * aff.length)] : "__breath";
    log(`Too slow! You lash out with <b>${M.TECH[pick] ? M.TECH[pick].name : "a desperate breath"}</b>.`, "bad");
    resolve(pick);
  };

  function endTurn() {
    const d = engine.duel;
    d.attacker = d.attacker === "player" ? "rival" : "player";
    d.pending = null;
    d.phase = "choose";
    engine.persist();
    engine.onChange();
    if (d.attacker === "rival") setTimeout(rivalAttack, 600);
  }

  function rivalAttack() {
    const d = engine.duel;
    if (!d || d.phase !== "choose" || d.attacker !== "rival") return;
    const r = d.rival;

    /* unleash a school ultimate when charged */
    if (r.flow >= 100) {
      const cats = Array.from(new Set(r.techs.map(id => M.TECH[id].cat).filter(c => c && c !== "inner")));
      const ults = cats.map(c => M.ULT_BY_CAT[c]).filter(id => id && r.qi >= M.TECH[id].cost);
      if (ults.length) {
        const pick = ults[Math.floor(Math.random() * ults.length)];
        log(`<b>${r.name}</b>'s flow peaks — <span class="gold">${M.TECH[pick].name}</span> is unleashed!`, "gold");
        d.pending = pick;
        d.phase = "counter";
        engine.onChange();
        return;
      }
    }

    /* wounded rivals may stop to heal */
    const healIds = r.techs.filter(id => M.TECH[id].kind === "heal" && r.qi >= M.TECH[id].cost);
    if (r.hp < r.maxHp * 0.35 && healIds.length && Math.random() < 0.55) {
      const id = healIds[0];
      r.qi -= M.TECH[id].cost;
      useSupport(r, id);
      log(`<b>${r.name}</b> uses ${M.TECH[id].name} — <span class="good">${supportText(id)}</span>`, "good");
      endTurn();
      return;
    }

    const options = r.techs.filter(id => {
      const t = M.TECH[id];
      return !isSupport(t) && t.cost <= r.qi;
    });
    if (!options.length) {
      r.qi = Math.min(r.maxQi, r.qi + 22);
      log(`<b>${r.name}</b> gathers Qi.`, "gold");
      endTurn();
      return;
    }
    const pick = weightedPick(options, id => {
      const t = M.TECH[id];
      return 1 + t.power / 14 - (r.qi < t.cost + 6 ? 0.4 : 0);
    });
    d.pending = pick;
    d.phase = "counter";
    engine.onChange();
  }

  function rivalCounter(atkId) {
    const d = engine.duel;
    if (!d || d.phase !== "counter" || d.attacker !== "player") return;
    if (atkId === "__breath") { endTurn(); return; }
    const atk = M.TECH[atkId];
    const r = d.rival;

    const counters = r.techs.filter(id => {
      const t = M.TECH[id];
      return !isSupport(t) && M.BEATS[t.cat] === atk.cat && t.cost <= r.qi;
    });
    let pick;
    if (counters.length && Math.random() < 0.72) {
      pick = counters[Math.floor(Math.random() * counters.length)];
    } else {
      const aff = r.techs.filter(id => M.TECH[id].cost <= r.qi);
      pick = aff.length ? aff[Math.floor(Math.random() * aff.length)] : "__breath";
    }
    resolve(pick);
  }

  function resolve(defId) {
    const d = engine.duel;
    if (!d) return;
    const atkId = d.pending;
    const atkTech = M.TECH[atkId];
    const attacker = d.attacker === "player" ? d.player : d.rival;
    const defender = d.attacker === "player" ? d.rival : d.player;
    d.phase = "resolve";
    d.lastHit = null;

    let defTech = defId && defId !== "__breath" ? M.TECH[defId] : null;
    let countered = false;
    let mitigate = 1;

    if (defTech) {
      if (defender.qi >= defTech.cost) {
        defender.qi -= defTech.cost;
        if (isSupport(defTech)) {
          useSupport(defender, defId);
          mitigate = defTech.mitigate != null ? defTech.mitigate : 1;
          if (defender === d.player) bumpMastery(defId);
        } else {
          countered = M.BEATS[defTech.cat] === atkTech.cat;
          if (defender === d.player) bumpMastery(defId);
        }
      } else {
        defTech = null;
      }
    }

    if (attacker === d.player && !atkTech.ult) bumpMastery(atkId);

    const guardBreak = atkTech.effect === "guardBreak";
    const qFactor = attacker.qi / attacker.maxQi;
    let dmg, fizzle = false;
    if (attacker.qi < atkTech.cost) {
      dmg = 2; fizzle = true; attacker.qi = 0;
    } else {
      attacker.qi -= atkTech.cost;
      dmg = powerOf(atkId) * (0.55 + 0.45 * Math.max(0, Math.min(1, qFactor)));
      if (countered) dmg *= atkTech.ult ? 0.6 : 0.35;
      if (attacker.weaken > 0) dmg *= 0.75;
      if (attacker.focus > 0) { dmg *= 1.5; attacker.focus = 0; }
      if (defender.guard > 0 && !guardBreak) { dmg *= 0.45; defender.guard = 0; }
      const sa = M.STANCES[attacker.stance] || M.STANCES.balanced;
      const sd = M.STANCES[defender.stance] || M.STANCES.balanced;
      dmg *= sa.deal * sd.take;
      dmg *= mitigate;
      dmg = Math.max(1, Math.round(dmg));
    }

    defender.hp = Math.max(0, defender.hp - dmg);
    defender.qi = Math.min(defender.maxQi, defender.qi + 6);
    d.lastHit = {
      side: defender === d.player ? "player" : "rival",
      amount: dmg,
      kind: countered ? "counter" : fizzle ? "fizzle" : "hit"
    };

    /* flow charge: repeated schools build faster than switching */
    if (!fizzle) {
      if (atkTech.ult) {
        attacker.flow = 0;
      } else {
        attacker.flow = Math.min(100, attacker.flow + (attacker.lastSchool === atkTech.cat ? 28 : 14));
        attacker.lastSchool = atkTech.cat;
      }
    }
    if (countered && defTech) {
      defender.flow = Math.min(100, defender.flow + 30);
      defender.lastSchool = defTech.cat;
    }

    /* on-hit effects */
    if (!fizzle) {
      if (atkTech.effect === "bleed") defender.bleed = Math.max(defender.bleed, 3);
      if (atkTech.effect === "burn") defender.burn = Math.max(defender.burn, 3);
      if (atkTech.effect === "weaken") defender.weaken = Math.max(defender.weaken, 3);
      if (atkTech.effect === "drain") attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(dmg * 0.35));
    }

    const ac = M.CATS[atkTech.cat];
    const youAtk = attacker === d.player;
    const youDef = defender === d.player;
    let line = `<b>${attacker.name}</b> ${youAtk ? "strike" : "strikes"} with <span style="color:${ac.color}">${ac.icon} ${atkTech.name}</span>${atkTech.ult ? ' <span class="gold">(ultimate)</span>' : ""} — `;
    if (fizzle) {
      line += `<span class="bad">Qi spent! Fizzled for ${dmg}.</span>`;
    } else if (defTech && isSupport(defTech)) {
      line += `<b>${defender.name}</b> ${youDef ? "brace" : "braces"} with ${defTech.name} (${supportText(defId)}) — <span class="bad">${dmg} dmg.</span>`;
    } else if (countered) {
      const dc = M.CATS[defTech.cat];
      line += `<b>${defender.name}</b> ${youDef ? "read" : "reads"} it with <span style="color:${dc.color}">${dc.icon} ${defTech.name}</span> — <span class="good">countered! ${dmg} dmg.</span>`;
    } else {
      line += defTech
        ? `<b>${defender.name}</b> ${youDef ? "answer" : "answers"} with ${defTech.name}, but it is not a counter — <span class="bad">${dmg} dmg.</span>`
        : `<span class="bad">${dmg} dmg.</span>`;
    }
    log(line, "");

    tickStatuses();

    if (defender.hp <= 0 || attacker.hp <= 0) {
      finish(defender.hp <= 0 ? (defender === d.player ? "loss" : "win") : (attacker === d.player ? "loss" : "win"));
      return;
    }

    endTurn();
  }

  function tickStatuses() {
    const d = engine.duel;
    for (const f of [d.player, d.rival]) {
      if (f.hp <= 0) continue;
      if (f.bleed > 0) { f.hp = Math.max(0, f.hp - 4); f.bleed--; log(`<b>${f.name}</b> bleeds for <span class="bad">4</span>.`, "bad"); }
      if (f.burn > 0) { f.hp = Math.max(0, f.hp - 5); f.burn--; log(`<b>${f.name}</b> burns for <span class="bad">5</span>.`, "bad"); }
      if (f.weaken > 0) f.weaken--;
    }
  }

  function bumpMastery(id) {
    if (M.TECH[id] && M.TECH[id].ult) return;
    engine.save.mastery[id] = (engine.save.mastery[id] || 0) + 1;
  }

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function draftChoices(n) {
    const maxTier = Math.min(3, Math.floor((engine.save.unlocked - 1) / 3) + 1);
    const pool = shuffle(Object.keys(M.TECH).filter(id =>
      !M.TECH[id].ult &&
      !engine.save.learned.includes(id) &&
      !M.STARTING.includes(id) &&
      (M.TECH[id].tier || 1) <= maxTier
    ));
    const picks = [];

    const have = new Set();
    for (const id of engine.save.learned) {
      const t = M.TECH[id];
      if (t && (t.kind || "attack") === "attack") have.add(t.cat);
    }
    const missing = Object.keys(M.CATS).filter(c => c !== "inner" && !have.has(c));
    if (missing.length) {
      const cat = missing[Math.floor(Math.random() * missing.length)];
      const cand = pool.find(id => M.TECH[id].cat === cat && (M.TECH[id].kind || "attack") === "attack");
      if (cand) picks.push(cand);
    }

    for (const id of pool) {
      if (picks.length >= n) break;
      if (!picks.includes(id)) picks.push(id);
    }
    return picks.slice(0, n);
  }

  function finish(result) {
    const d = engine.duel;
    d.result = result;
    d.phase = "over";

    if (d.breakthrough) {
      if (result === "win") {
        engine.save.realm = clampRealm(engine.save.realm + 1);
        engine.save.breakthroughs++;
        d.newRealm = M.REALMS[engine.save.realm].name;
      } else {
        engine.save.losses++;
      }
      engine.persist();
      engine.onChange();
      return;
    }

    if (result === "win") {
      engine.save.wins++;
      if (d.rivalIndex + 1 >= engine.save.unlocked && d.rivalIndex + 1 < M.RIVALS.length) {
        engine.save.unlocked = Math.max(engine.save.unlocked, d.rivalIndex + 2);
      }
      d.choices = draftChoices(2);
    } else {
      engine.save.losses++;
    }
    engine.persist();
    engine.onChange();
  }

  engine.chooseLearn = function (id) {
    const d = engine.duel;
    if (!d || !d.choices || !d.choices.includes(id)) return;
    if (!engine.save.learned.includes(id)) engine.save.learned.push(id);
    d.chosen = id;
    engine.persist();
    engine.onChange();
  };

  /* ---------- save transfer ---------- */
  engine.exportSave = function () {
    const payload = Object.assign({}, engine.save, { exportedAt: new Date().toISOString() });
    return JSON.stringify(payload, null, 2);
  };

  engine.importSave = function (text) {
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { ok: false, error: "That file is not valid JSON." }; }
    if (!raw || typeof raw !== "object") return { ok: false, error: "That file is not a save." };
    if (Number.isFinite(raw.version) && raw.version > 2) {
      return { ok: false, error: `Save version ${raw.version} is newer than this build supports.` };
    }
    if (!Array.isArray(raw.learned) && !Number.isFinite(raw.wins)) {
      return { ok: false, error: "That does not look like a Murim save file." };
    }
    engine.save = migrate(raw);
    engine.persist();
    engine.onChange();
    return { ok: true };
  };

  engine.leaveDuel = function () {
    engine.duel = null;
    engine.onChange();
  };

  function weightedPick(list, weightFn) {
    const weights = list.map(weightFn);
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < list.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return list[i];
    }
    return list[list.length - 1];
  }
})();
