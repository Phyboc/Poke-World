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
      learned: ["slash", "ironfist", "palmstrike"],
      mastery: {},
      avatar: Object.assign({}, M.DEFAULT_AVATAR)
    };
  }

  function migrate(raw) {
    const d = defaultSave();
    if (!raw || typeof raw !== "object") return d;
    if (raw.version > 2) return d;
    const out = d;
    if (Number.isFinite(raw.wins)) out.wins = raw.wins;
    if (Number.isFinite(raw.losses)) out.losses = raw.losses;
    if (Number.isFinite(raw.unlocked)) out.unlocked = Math.max(1, Math.min(M.RIVALS.length, raw.unlocked));
    if (Array.isArray(raw.learned)) {
      out.learned = raw.learned.filter(id => M.TECH[id]);
      if (!out.learned.includes("slash")) out.learned.unshift("slash");
      if (!out.learned.includes("ironfist")) out.learned.push("ironfist");
      if (!out.learned.includes("palmstrike")) out.learned.push("palmstrike");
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

  /* ---------- helpers ---------- */
  function powerOf(id) {
    const t = M.TECH[id];
    if (!t) return 0;
    const uses = engine.save.mastery[id] || 0;
    const rank = Math.min(3, Math.floor(uses / 4));
    return t.power * (1 + 0.06 * rank);
  }

  function techniqueView(id) {
    const t = M.TECH[id];
    const uses = engine.save.mastery[id] || 0;
    return {
      id, name: t.name, cat: t.cat, cost: t.cost,
      power: Math.round(powerOf(id)),
      rank: Math.min(3, Math.floor(uses / 4))
    };
  }
  engine.techniqueView = techniqueView;

  function log(html, cls) {
    engine.duel.log.push({ html, cls: cls || "" });
  }

  function makeFighter(name, hp, qi, techs, avatar) {
    return {
      name, hp, maxHp: hp, qi, maxQi: qi,
      techs: techs.slice(), avatar,
      guard: 0, focus: 0, bleed: 0, burn: 0, weaken: 0
    };
  }

  /* ---------- duel ---------- */
  engine.begin = function (index) {
    const r = M.RIVALS[index];
    engine.duel = {
      rivalIndex: index,
      player: makeFighter("You", 100, 100, engine.save.learned, engine.avatar()),
      rival: makeFighter(r.name, r.hp, r.qi, r.techs, r.avatar),
      attacker: "player",
      phase: "choose",
      pending: null,
      deadline: 0,
      log: [],
      result: null,
      learned: null
    };
    log(`The duel begins — <b>${r.name}</b> of ${r.title}.`, "gold");
    engine.onChange();
    if (engine.duel.attacker === "rival") rivalAttack();
  };

  engine.playerAttack = function (id) {
    const d = engine.duel;
    if (!d || d.phase !== "choose" || d.attacker !== "player") return;
    if (id === "__breath") {
      d.player.qi = Math.min(d.player.maxQi, d.player.qi + 22);
      log(`You settle your breathing. <span class="good">+22 Qi</span>`, "good");
      d.attacker = "rival"; d.phase = "choose";
      engine.onChange();
      setTimeout(rivalAttack, 500);
      return;
    }
    const t = M.TECH[id];
    if (!t || d.player.qi < t.cost) return;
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

  function rivalAttack() {
    const d = engine.duel;
    if (!d || d.phase !== "choose" || d.attacker !== "rival") return;
    const r = d.rival;
    const options = r.techs.filter(id => M.TECH[id].cost <= r.qi);
    if (!options.length) {
      r.qi = Math.min(r.maxQi, r.qi + 22);
      log(`<b>${r.name}</b> gathers Qi.`, "gold");
      d.attacker = "player"; d.phase = "choose";
      engine.onChange();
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
    if (atkId === "__breath") { d.attacker = "rival"; d.phase = "choose"; engine.onChange(); return; }
    const atk = M.TECH[atkId];
    const r = d.rival;
    const counters = r.techs.filter(id => M.BEATS[M.TECH[id].cat] === atk.cat && M.TECH[id].cost <= r.qi);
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

    let defTech = defId && defId !== "__breath" ? M.TECH[defId] : null;
    let countered = false;
    if (defTech) {
      if (defender.qi >= defTech.cost) {
        defender.qi -= defTech.cost;
        countered = M.BEATS[defTech.cat] === atkTech.cat;
      } else {
        defTech = null;
      }
    }

    /* track mastery for the player */
    if (d.attacker === "player") {
      engine.save.mastery[atkId] = (engine.save.mastery[atkId] || 0) + 1;
    }
    if (defId && defId !== "__breath" && d.attacker === "rival" && defender === d.player) {
      engine.save.mastery[defId] = (engine.save.mastery[defId] || 0) + 1;
    }

    const qFactor = attacker.qi / attacker.maxQi;
    let dmg, fizzle = false;
    if (attacker.qi < atkTech.cost) {
      dmg = 2; fizzle = true; attacker.qi = 0;
    } else {
      attacker.qi -= atkTech.cost;
      dmg = powerOf(atkId) * (0.55 + 0.45 * Math.max(0, Math.min(1, qFactor)));
      if (countered) dmg *= 0.35;
      if (attacker.weaken > 0) dmg *= 0.75;
      if (attacker.focus > 0) { dmg *= 1.5; attacker.focus = 0; }
      if (defender.guard > 0) { dmg *= 0.45; defender.guard = 0; }
      dmg = Math.max(1, Math.round(dmg));
    }

    defender.hp = Math.max(0, defender.hp - dmg);
    defender.qi = Math.min(defender.maxQi, defender.qi + 6);

    const ac = M.CATS[atkTech.cat];
    let line = `<b>${attacker.name}</b> strikes with <span style="color:${ac.color}">${ac.icon} ${atkTech.name}</span> — `;
    if (fizzle) {
      line += `<span class="bad">Qi spent! Fizzled for ${dmg}.</span>`;
    } else if (countered) {
      const dc = M.CATS[defTech.cat];
      line += `<b>${defender.name}</b> reads it with <span style="color:${dc.color}">${dc.icon} ${defTech.name}</span> — <span class="good">countered! ${dmg} dmg.</span>`;
    } else {
      line += defTech
        ? `<b>${defender.name}</b> answers with ${defTech.name}, but it is not a counter — <span class="bad">${dmg} dmg.</span>`
        : `<span class="bad">${dmg} dmg.</span>`;
    }
    log(line, "");

    if (defender.hp <= 0 || attacker.hp <= 0) {
      finish(defender.hp <= 0 ? (defender === d.player ? "loss" : "win") : (attacker === d.player ? "loss" : "win"));
      return;
    }

    d.attacker = d.attacker === "player" ? "rival" : "player";
    d.pending = null;
    d.phase = "choose";
    engine.persist();
    engine.onChange();
    if (d.attacker === "rival") setTimeout(rivalAttack, 700);
  }

  function finish(result) {
    const d = engine.duel;
    d.result = result;
    d.phase = "over";
    if (result === "win") {
      engine.save.wins++;
      let learned = null;
      for (const id of M.LEARN_ORDER) {
        if (!engine.save.learned.includes(id)) { engine.save.learned.push(id); learned = id; break; }
      }
      if (d.rivalIndex + 1 >= engine.save.unlocked && d.rivalIndex + 1 < M.RIVALS.length) {
        engine.save.unlocked = Math.max(engine.save.unlocked, d.rivalIndex + 2);
      }
      engine.save.mastery = engine.save.mastery || {};
      d.learned = learned;
    } else {
      engine.save.losses++;
    }
    engine.persist();
    engine.onChange();
  }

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
