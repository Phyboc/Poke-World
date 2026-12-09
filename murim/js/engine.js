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
      realmLevel: 0,
      xp: 0,
      coins: 40,
      face: 0,
      drills: 0,
      sect: null,
      sectPoints: 0,
      sectNodes: [],
      masters: [],
      herbs: 0,
      pills: {},
      treasures: [],
      equipped: { weapon: null, armor: null, talisman: null },
      nemesis: null,
      rumor: null,
      items: {},
      ladderRank: 0,
      tournament: null,
      shopCycle: -1,
      shopIds: [],
      majorFails: 0,
      tokens: 0,
      insight: 0,
      meridians: [],
      deviation: 0,
      tutorialSeen: false,
      view: "home",
      breakthroughs: 0,
      learned: M.STARTING.slice(),
      mastery: {},
      prof: {},
      avatar: Object.assign({}, M.DEFAULT_AVATAR)
    };
  }

  function clampLevel(n) {
    return Math.max(0, Math.min(M.MAX_LEVEL, n | 0));
  }

  function migrate(raw) {
    const d = defaultSave();
    if (!raw || typeof raw !== "object") return d;
    if (raw.version > 2) return d;
    const out = d;
    if (Number.isFinite(raw.wins)) out.wins = raw.wins;
    if (Number.isFinite(raw.losses)) out.losses = raw.losses;
    if (Number.isFinite(raw.unlocked)) out.unlocked = Math.max(1, Math.min(M.RIVALS.length, raw.unlocked));
    if (Number.isFinite(raw.realmLevel)) out.realmLevel = clampLevel(raw.realmLevel);
    else if (Number.isFinite(raw.realm)) out.realmLevel = clampLevel(Math.round(raw.realm * 1.5));
    else out.realmLevel = clampLevel(((Number.isFinite(raw.unlocked) ? raw.unlocked : 1) - 1) * 1.5);
    if (Number.isFinite(raw.xp)) out.xp = Math.max(0, raw.xp);
    if (Number.isFinite(raw.coins)) out.coins = Math.max(0, Math.floor(raw.coins));
    if (Number.isFinite(raw.face)) out.face = Math.max(0, Math.min(M.FACE.max, Math.floor(raw.face)));
    if (Number.isFinite(raw.drills)) out.drills = Math.max(0, Math.floor(raw.drills));
    if (raw.sect && M.SECTS[raw.sect]) { out.sect = raw.sect; }
    if (Number.isFinite(raw.sectPoints)) out.sectPoints = Math.max(0, Math.floor(raw.sectPoints));
    if (Array.isArray(raw.sectNodes) && out.sect) {
      const known = M.SECTS[out.sect].nodes.map(n => n.id)
        .concat((M.SECTS[out.sect].style ? M.SECTS[out.sect].style.nodes : []).map(n => n.id));
      out.sectNodes = raw.sectNodes.filter(id => known.includes(id));
    }
    if (Array.isArray(raw.masters)) {
      out.masters = raw.masters.filter(id => M.SECTS[id]);
    }
    if (Number.isFinite(raw.herbs)) out.herbs = Math.max(0, Math.floor(raw.herbs));
    if (raw.pills && typeof raw.pills === "object" && !Array.isArray(raw.pills)) {
      for (const p of M.PILLS) {
        const n = Math.floor(raw.pills[p.id] || 0);
        if (n > 0) out.pills[p.id] = Math.min(p.max, n);
      }
    }
    if (Array.isArray(raw.treasures)) {
      out.treasures = raw.treasures.filter(id => treasureById(id)).filter((id, i, all) => all.indexOf(id) === i);
    }
    if (raw.equipped && typeof raw.equipped === "object") {
      for (const slot of M.TREASURES.slots) {
        const id = raw.equipped[slot];
        if (out.treasures.includes(id) && treasureById(id).slot === slot) out.equipped[slot] = id;
      }
    }
    if (raw.nemesis && typeof raw.nemesis === "object") {
      const stage = Math.floor(raw.nemesis.stage);
      if (stage >= 0 && stage < M.RIVALS.length) {
        out.nemesis = { stage, boosts: Math.max(0, Math.min(M.NEMESIS.boosts, Math.floor(raw.nemesis.boosts || 0))) };
      }
    }
    if (raw.rumor && typeof raw.rumor === "object") {
      const stage = Math.floor(raw.rumor.stage);
      if (stage >= 0 && stage < M.RIVALS.length && M.RUMORS.list.some(r => r.id === raw.rumor.id)) {
        out.rumor = { id: raw.rumor.id, stage };
      }
    }
    if (Number.isFinite(raw.ladderRank)) out.ladderRank = Math.max(0, Math.floor(raw.ladderRank));
    if (raw.tournament && typeof raw.tournament === "object" && Array.isArray(raw.tournament.foes)) {
      const foes = raw.tournament.foes.filter(f => f && f.name && Array.isArray(f.techs)).slice(0, 3);
      if (foes.length === 3) out.tournament = { round: raw.tournament.round === 1 ? 1 : 0, foes };
    }
    if (raw.items && typeof raw.items === "object" && !Array.isArray(raw.items)) {
      for (const id of Object.keys(raw.items)) {
        const held = Math.floor(raw.items[id]);
        if (id && Number.isFinite(held) && held > 0) out.items[id] = Math.min(M.ITEM.maxStack, held);
      }
    }
    if (Number.isFinite(raw.shopCycle)) out.shopCycle = raw.shopCycle;
    if (Array.isArray(raw.shopIds)) out.shopIds = raw.shopIds.filter(id => M.TECH[id]);
    if (Number.isFinite(raw.majorFails)) out.majorFails = Math.max(0, raw.majorFails);
    if (Number.isFinite(raw.insight)) out.insight = Math.max(0, Math.floor(raw.insight));
    if (Array.isArray(raw.meridians)) {
      /* Keep the canonical chain order, whatever order the file listed. */
      out.meridians = M.MERIDIAN.nodes.map(n => n.id).filter(id => raw.meridians.includes(id));
    }
    if (Number.isFinite(raw.deviation)) out.deviation = Math.max(0, Math.min(M.DEVIATION.max, Math.floor(raw.deviation)));
    if (Number.isFinite(raw.tokens)) out.tokens = Math.max(0, Math.floor(raw.tokens));
    if (raw.tutorialSeen === true) out.tutorialSeen = true;
    if (M.VIEWS.includes(raw.view)) out.view = raw.view;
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
    if (raw.prof && typeof raw.prof === "object") {
      for (const id of Object.keys(raw.prof)) {
        if (M.TECH[id] && Number.isFinite(raw.prof[id])) {
          out.prof[id] = Math.max(0, Math.min(M.COOLDOWN.max, Math.floor(raw.prof[id])));
        }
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

  /* ---------- cooldown and proficiency ---------- */
  engine.techProf = function (id) {
    return Math.max(0, Math.min(M.COOLDOWN.max, (engine.save.prof || {})[id] || 0));
  };

  function baseCooldown(id) {
    const t = M.TECH[id];
    if (!t || t.kind === "move") return 0;
    if (t.ult) return M.COOLDOWN.ult;
    if ((t.kind || "attack") !== "attack") return M.COOLDOWN.support;
    return M.COOLDOWN.byTier[Math.max(1, Math.min(3, t.tier || 1))];
  }

  /* Proficiency cuts one turn at 40 and a second at 80. */
  engine.techCooldown = function (id) {
    let cd = baseCooldown(id);
    const prof = engine.techProf(id);
    for (const cut of M.COOLDOWN.cuts) if (prof >= cut.at) cd -= cut.by;
    return Math.max(0, cd);
  };

  engine.techReady = function (f, id) {
    return !f || !f.cd || !(f.cd[id] > 0);
  };

  engine.techCdLeft = function (f, id) {
    return f && f.cd && f.cd[id] > 0 ? f.cd[id] : 0;
  };

  engine.techCooldownFor = function (f, id) {
    return f && engine.duel && f === engine.duel.player ? engine.techCooldown(id) : baseCooldown(id);
  };

  function startCooldown(f, id) {
    if (!f || !f.cd) return;
    const cd = engine.techCooldownFor(f, id);
    if (cd > 0) f.cd[id] = cd;
    else delete f.cd[id];
  }

  function gainProficiency(id) {
    const s = engine.save;
    const t = M.TECH[id];
    if (!s || !t || t.kind === "move") return;
    s.prof = s.prof || {};
    s.prof[id] = Math.min(M.COOLDOWN.max, (s.prof[id] || 0) + M.COOLDOWN.gain);
  }

  function beginTurn(f) {
    if (!f || !f.cd) return;
    for (const id of Object.keys(f.cd)) {
      f.cd[id] = Math.max(0, f.cd[id] - 1);
      if (!f.cd[id]) delete f.cd[id];
    }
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
      rank: t.ult ? 0 : rankOf(id),
      cd: baseCooldown(id),
      prof: engine.techProf(id)
    };
  };

  function isSupport(t) { return (t.kind || "attack") !== "attack"; }

  function log(html, cls) {
    engine.duel.log.push({ html, cls: cls || "" });
  }

  /* A refill tops up to the limit and keeps an overdraw's surplus up to its own cap. */
  function gainQi(f, n) {
    const cap = Math.round(f.maxQi * (1 + M.DEVIATION.gain));
    f.qi = f.qi > f.maxQi ? Math.min(cap, f.qi + n) : Math.min(f.maxQi, f.qi + n);
  }

  function makeFighter(name, hp, qi, techs, avatar) {
    return {
      name, hp, maxHp: hp, qi, maxQi: qi,
      techs: techs.slice(), avatar,
      guard: 0, focus: 0, bleed: 0, burn: 0, weaken: 0,
      flow: 0, lastSchool: null, insight: 0, cd: {}
    };
  }

  function useSupport(fighter, id) {
    const t = M.TECH[id];
    if (t.recover) gainQi(fighter, t.recover);
    if (t.heal) {
      const bonus = engine.duel && fighter === engine.duel.player ? engine.passiveBonuses().heal : 0;
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + t.heal + bonus);
    }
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

  /* ---------- realms, xp, breakthroughs ---------- */
  engine.notify = function () {};

  engine.realm = function () {
    return M.realmAt(engine.save.realmLevel);
  };

  engine.faceRank = function (value) {
    const f = value == null ? (engine.save.face || 0) : value;
    let rank = M.FACE_RANKS[0];
    for (const r of M.FACE_RANKS) if (f >= r.at) rank = r;
    return rank;
  };

  function addFace(n) {
    const s = engine.save;
    const before = engine.faceRank().name;
    s.face = Math.max(0, Math.min(M.FACE.max, (s.face || 0) + n));
    if (n > 0 && engine.faceRank().name !== before) {
      engine.notify(`Your name carries weight — ${engine.faceRank().name}.`);
    }
  }

  engine.playerStats = function () {
    const r = engine.realm();
    const b = engine.passiveBonuses();
    const dev = Math.max(0, Math.min(M.DEVIATION.max, engine.save.deviation || 0));
    return {
      hp: r.hp + b.hp,
      qi: Math.max(1, Math.round((r.qi + b.qi) * (1 - M.DEVIATION.qiCut * dev)))
    };
  };

  /* Every permanent passive the save owns: sect lessons and opened meridians share
     one effect shape (hp, qi, dodge, guard, heal, lowHp, moveTrain, take, dmg, dmgAll). */
  engine.passiveBonuses = function () {
    const out = { hp: 0, qi: 0, dodge: 0, guard: 0, heal: 0, lowHp: 0, moveTrain: 0, take: 0, dmgAll: 0, dmg: {} };
    const s = engine.save;
    if (!s) return out;
    const add = e => {
      if (!e) return;
      out.hp += e.hp || 0;
      out.qi += e.qi || 0;
      out.dodge += e.dodge || 0;
      out.guard += e.guard || 0;
      out.heal += e.heal || 0;
      out.lowHp += e.lowHp || 0;
      out.moveTrain += e.moveTrain || 0;
      out.take += e.take || 0;
      out.dmgAll += e.dmgAll || 0;
      for (const c of Object.keys(e.dmg || {})) out.dmg[c] = (out.dmg[c] || 0) + e.dmg[c];
    };
    const sect = M.SECTS[s.sect];
    if (sect) {
      for (const node of sect.nodes) if ((s.sectNodes || []).includes(node.id)) add(node.eff);
      if (sect.style) for (const node of sect.style.nodes) if ((s.sectNodes || []).includes(node.id)) add(node.eff);
    }
    /* Pills are permanent: each one taken adds its effect again, up to its cap. */
    for (const p of M.PILLS) {
      const n = Math.min(p.max, Math.floor((s.pills || {})[p.id] || 0));
      for (let i = 0; i < n; i++) add(p.eff);
    }
    const open = s.meridians || [];
    for (const node of M.MERIDIAN.nodes) if (open.includes(node.id)) add(node.eff);
    /* Worn treasures add their passive in the same shape as a lesson. */
    for (const slot of M.TREASURES.slots) {
      const item = treasureById((s.equipped || {})[slot]);
      if (item && (s.treasures || []).includes(item.id)) add(item.eff);
    }
    return out;
  };

  /* ---------- spirit treasures ---------- */
  function treasureById(id) {
    return M.TREASURES.items.find(t => t.id === id) || null;
  }
  engine.treasureById = treasureById;

  /* Wearing a treasure is permanent until another item takes its slot, so the
     passive is part of the same pool as sect lessons, pills and meridians. */
  engine.equipTreasure = function (id) {
    const s = engine.save;
    const item = treasureById(id);
    if (!item) return { ok: false, msg: "Unknown treasure." };
    if (!s.treasures.includes(id)) return { ok: false, msg: "You do not own that treasure." };
    if (s.equipped[item.slot] === id) return { ok: false, msg: "Already worn." };
    s.equipped[item.slot] = id;
    engine.persist();
    engine.onChange();
    return { ok: true, item };
  };

  engine.unequipTreasure = function (slot) {
    const s = engine.save;
    if (!M.TREASURES.slots.includes(slot) || !s.equipped[slot]) return { ok: false, msg: "That slot is empty." };
    s.equipped[slot] = null;
    engine.persist();
    engine.onChange();
    return { ok: true };
  };

  engine.ownedTreasures = function () {
    return (engine.save.treasures || []).map(treasureById).filter(Boolean);
  };

  engine.joinSect = function (id) {
    const s = engine.save;
    const sect = M.SECTS[id];
    if (!sect) return { ok: false, msg: "Unknown sect." };
    if (s.sect) return { ok: false, msg: "You already walk a sect's path." };
    s.sect = id;
    s.sectNodes = [];
    s.sectPoints = (s.sectPoints || 0) + 1;
    if (sect.starter && !s.learned.includes(sect.starter)) s.learned.push(sect.starter);
    engine.persist();
    engine.onChange();
    return { ok: true };
  };

  engine.masterBeaten = function (sectId) {
    return (engine.save.masters || []).includes(sectId || engine.save.sect);
  };

  /* Lessons form two chains: the open four, and a style branch behind the master. */
  engine.buySectNode = function (nodeId) {
    const s = engine.save;
    const sect = M.SECTS[s.sect];
    if (!sect) return { ok: false, msg: "Choose a sect first." };
    const owned = s.sectNodes || [];
    let node = null;
    const idx = sect.nodes.findIndex(n => n.id === nodeId);
    if (idx >= 0) {
      node = sect.nodes[idx];
      if (owned.includes(nodeId)) return { ok: false, msg: "Already learned." };
      if (idx > 0 && !owned.includes(sect.nodes[idx - 1].id)) {
        return { ok: false, msg: "Learn the earlier lesson first." };
      }
    } else {
      if (!sect.style) return { ok: false, msg: "Unknown lesson." };
      const si = sect.style.nodes.findIndex(n => n.id === nodeId);
      if (si < 0) return { ok: false, msg: "Unknown lesson." };
      node = sect.style.nodes[si];
      if (owned.includes(nodeId)) return { ok: false, msg: "Already learned." };
      if (!sect.nodes.every(n => owned.includes(n.id))) {
        return { ok: false, msg: "Finish the four lessons before the style opens." };
      }
      if (!engine.masterBeaten(s.sect)) {
        return { ok: false, msg: "Beat the sect master to open this style." };
      }
      if (si > 0 && !owned.includes(sect.style.nodes[si - 1].id)) {
        return { ok: false, msg: "Learn the earlier lesson first." };
      }
    }
    if ((s.sectPoints || 0) < 1) return { ok: false, msg: "Win a duel to earn a lesson point." };
    s.sectPoints--;
    s.sectNodes.push(nodeId);
    if (node.art && !s.learned.includes(node.art)) s.learned.push(node.art);
    engine.persist();
    engine.onChange();
    return { ok: true, node };
  };

  engine.nextRealm = function () {
    return engine.save.realmLevel < M.MAX_LEVEL ? M.realmAt(engine.save.realmLevel + 1) : null;
  };

  engine.xpNeededNow = function () {
    return M.xpNeeded(engine.save.realmLevel);
  };

  /* A major breakthrough opens only once every minor stage is finished. */
  engine.canBreakthrough = function () {
    const s = engine.save;
    if (s.realmLevel >= M.MAX_LEVEL) return false;
    if (!M.isMajorGate(s.realmLevel)) return false;
    return s.xp >= engine.xpNeededNow();
  };

  engine.addXp = function (amount) {
    const s = engine.save;
    if (s.realmLevel >= M.MAX_LEVEL || amount <= 0) return;
    s.xp += amount;
    let advanced = false;
    while (s.realmLevel < M.MAX_LEVEL && !M.isMajorGate(s.realmLevel)) {
      const need = M.xpNeeded(s.realmLevel);
      if (s.xp < need) break;
      s.xp -= need;
      s.realmLevel++;
      advanced = true;
    }
    s.xp = Math.min(s.xp, M.xpNeeded(s.realmLevel));
    if (advanced) engine.notify(`Minor breakthrough — ${M.realmAt(s.realmLevel).name}.`);
    engine.persist();
  };

  engine.useToken = function () {
    const s = engine.save;
    if (s.tokens < 1) return { ok: false, msg: "You hold no Heavenly Fate Token." };
    if (!engine.canBreakthrough()) return { ok: false, msg: "A token can only bypass a major realm gate." };
    s.tokens--;
    s.realmLevel = clampLevel(s.realmLevel + 1);
    s.xp = 0;
    s.majorFails = 0;
    engine.persist();
    engine.notify(`Heavenly Fate Token spent — ${engine.realm().name}.`);
    engine.onChange();
    return { ok: true };
  };

  engine.markTutorialSeen = function () {
    engine.save.tutorialSeen = true;
    engine.persist();
  };

  /* ---------- movement, dodge and guard ---------- */
  function rankOfTech(id) { return rankOf(id); }

  function moveScoreOf(f) {
    const isPlayer = engine.duel && f === engine.duel.player;
    let score = 0;
    for (const id of f.techs) {
      const t = M.TECH[id];
      if (!t || t.kind !== "move") continue;
      const rank = isPlayer ? rankOfTech(id) : Math.max(0, (t.tier || 1) - 1);
      score += (0.5 + 0.25 * rank) * (1 + 0.35 * ((t.tier || 1) - 1));
    }
    return score;
  }

  /* Both sides' movement mastery shape the roll. */
  engine.dodgeChance = function (defender, attacker) {
    const ds = moveScoreOf(defender);
    const as = moveScoreOf(attacker);
    let raw = M.DODGE.base + M.DODGE.defWeight * ds - M.DODGE.atkWeight * as;
    if (engine.duel && defender === engine.duel.player) raw += engine.passiveBonuses().dodge;
    return Math.max(M.DODGE.min, Math.min(M.DODGE.max, Math.round(raw)));
  };

  engine.moveArts = function (f) {
    return f.techs.filter(id => M.TECH[id] && M.TECH[id].kind === "move");
  };

  function bestMoveArt(f) {
    let best = null;
    let tier = 0;
    for (const id of f.techs) {
      const t = M.TECH[id];
      if (t && t.kind === "move" && (t.tier || 1) >= tier) { best = id; tier = t.tier || 1; }
    }
    return best;
  }

  engine.drillCost = function (id) {
    const rank = rankOf(id);
    return M.TRAINING.costs[Math.min(M.TRAINING.costs.length - 1, rank)];
  };

  /* Spend a session and coins to train one chosen movement art. */
  engine.trainMovement = function (id) {
    const s = engine.save;
    const t = M.TECH[id];
    if (!t || t.kind !== "move") return { ok: false, msg: "That is not a movement art." };
    if (!s.learned.includes(id)) return { ok: false, msg: "You have not learned that art." };
    if (rankOf(id) >= 3) return { ok: false, msg: "That art is already at rank 3." };
    if ((s.drills || 0) < 1) return { ok: false, msg: "No training sessions — win a duel to earn more." };
    const cost = engine.drillCost(id);
    if ((s.coins || 0) < cost) return { ok: false, msg: `The drill costs ${cost} coins — you need ${cost - (s.coins || 0)} more.` };
    const before = rankOf(id);
    const gain = 1 + (engine.passiveBonuses().moveTrain || 0);
    s.coins -= cost;
    s.drills--;
    s.mastery[id] = (s.mastery[id] || 0) + gain;
    const after = rankOf(id);
    engine.persist();
    engine.onChange();
    return { ok: true, gain, rank: after, rankUp: after > before, name: t.name };
  };

  /* ---------- meridians, insight and qi deviation ---------- */
  engine.meridianOpen = function (id) {
    return (engine.save.meridians || []).includes(id);
  };

  /* Insight buys the chain in order: the next meridian is always the locked one
     right after the last open meridian. */
  engine.openMeridian = function (id) {
    const s = engine.save;
    const nodes = M.MERIDIAN.nodes;
    const i = nodes.findIndex(n => n.id === id);
    if (i < 0) return { ok: false, msg: "Unknown meridian." };
    const open = s.meridians || [];
    if (open.includes(id)) return { ok: false, msg: "That meridian is already open." };
    if (i > 0 && !open.includes(nodes[i - 1].id)) return { ok: false, msg: "Open the meridian before it first." };
    if ((s.insight || 0) < M.MERIDIAN.cost) return { ok: false, msg: `Opening a meridian costs ${M.MERIDIAN.cost} insight.` };
    s.insight -= M.MERIDIAN.cost;
    s.meridians = open.concat(id);
    engine.persist();
    engine.onChange();
    return { ok: true, node: nodes[i] };
  };

  /* ---------- alchemy ---------- */
  engine.pillsTaken = function (id) {
    return Math.floor((engine.save.pills || {})[id] || 0);
  };

  engine.buyHerb = function () {
    const s = engine.save;
    if ((s.coins || 0) < M.HERB.price) return { ok: false, msg: `A ${M.HERB.name.toLowerCase()} costs ${M.HERB.price} coins.` };
    s.coins -= M.HERB.price;
    s.herbs = (s.herbs || 0) + 1;
    engine.persist();
    engine.onChange();
    return { ok: true };
  };

  /* Brewing is the whole recipe: pay coins and herbs, take the pill at once. */
  engine.brewPill = function (id) {
    const p = M.PILLS.find(x => x.id === id);
    if (!p) return { ok: false, msg: "Unknown pill." };
    const s = engine.save;
    s.pills = s.pills || {};
    if (engine.pillsTaken(id) >= p.max) return { ok: false, msg: "You have taken all of this pill." };
    if ((s.herbs || 0) < p.herbs) return { ok: false, msg: `Brewing needs ${p.herbs} ${M.HERB.name.toLowerCase()}${p.herbs === 1 ? "" : "s"}.` };
    if ((s.coins || 0) < p.coins) return { ok: false, msg: `Brewing needs ${p.coins} coins.` };
    s.herbs -= p.herbs;
    s.coins -= p.coins;
    s.pills[id] = engine.pillsTaken(id) + 1;
    engine.persist();
    engine.onChange();
    return { ok: true, name: p.name, desc: p.desc };
  };

  /* Spend a training session to settle one stack of qi deviation. */
  engine.settleBreath = function () {
    const s = engine.save;
    if (!((s.deviation || 0) > 0)) return { ok: false, msg: "Your qi flows clean." };
    if ((s.drills || 0) < M.DEVIATION.settleDrills) return { ok: false, msg: "No training sessions — win a duel to earn more." };
    s.drills -= M.DEVIATION.settleDrills;
    s.deviation--;
    engine.persist();
    engine.onChange();
    return { ok: true, left: s.deviation };
  };

  engine.canOverdraw = function () {
    const d = engine.duel;
    return !!(d && d.phase === "choose" && d.attacker === "player" &&
      (engine.save.meridians || []).length >= M.MERIDIAN.overdrawAfter);
  };

  /* Overdraw: push qi past its limit for one turn. The draw can deviate, and a
     deviation is written to the save, so it outlives the duel. */
  engine.overdraw = function () {
    const d = engine.duel;
    if (!engine.canOverdraw()) return { ok: false, msg: "Open three meridians first." };
    const p = d.player;
    const add = Math.round(p.maxQi * M.DEVIATION.gain);
    p.qi = Math.min(Math.round(p.maxQi * (1 + M.DEVIATION.gain)), p.qi + add);
    log(`You force your meridians open. <span class="good">+${add} Qi</span> — the channels strain.`, "gold");
    const rolled = Math.random() * 100 < M.DEVIATION.chance;
    const stacks = engine.save.deviation || 0;
    let gained = 0;
    if (rolled && stacks < M.DEVIATION.max) {
      engine.save.deviation = stacks + 1;
      /* The stack bites now: the pool narrows and the surplus stays under its cap. */
      p.maxQi = Math.max(1, Math.round(p.maxQi * (1 - M.DEVIATION.qiCut)));
      p.qi = Math.min(p.qi, Math.round(p.maxQi * (1 + M.DEVIATION.gain)));
      p.deviation = engine.save.deviation;
      gained = 1;
      log(`<span class="bad">Qi deviation!</span> Your channels narrow at once — max Qi falls to ${p.maxQi}, and ${Math.round(M.DEVIATION.dmgCut * 100)}% damage per stack is lost until it settles.`, "bad");
      engine.persist();
    } else if (rolled) {
      log(`Your channels hold — the deviation finds no room left to take root.`, "good");
    }
    endTurn();
    return { ok: true, gained, stack: engine.save.deviation || 0 };
  };

  engine.playerDefend = function (action) {
    const d = engine.duel;
    if (!d || d.phase !== "counter" || d.attacker !== "rival") return;
    /* A contract can take one defence off the table for the whole bout. */
    if (action === "guard" && d.contractRule === "noguard") return;
    if (action === "dodge" && d.contractRule === "nododge") return;
    if (action === "guard") {
      if (d.player.qi < M.GUARD.cost) return;
      resolve("__guard");
    } else if (action === "dodge") {
      if (d.player.qi < M.DODGE.cost) return;
      resolve("__dodge");
    }
  };

  engine.forfeit = function () {
    const d = engine.duel;
    if (!d || d.phase === "over") return;
    d.forfeited = true;
    finish("forfeit");
  };

  /* ---------- duel ---------- */
  /* One constructor for every kind of duel; the mode supplies the opponent and its rewards.
     mode: "trial" fights M.RIVALS[index]; "tribulation" a breakthrough demon; "ladder" a ranked challenger.
     A new kind of duel (a contract, a bracket round) adds a mode, not another flag. */
  function rumorById(id) {
    return M.RUMORS.list.find(r => r.id === id) || null;
  }
  engine.rumorById = rumorById;

  function landRumor(index) {
    if (index >= M.RIVALS.length) return;
    const list = M.RUMORS.list;
    const prev = (engine.save.rumor || {}).id;
    const pick = list.filter(r => r.id !== prev);
    const r = (pick.length ? pick : list)[Math.floor(Math.random() * (pick.length || list.length))];
    engine.save.rumor = { id: r.id, stage: index };
  }

  function startDuel(cfg) {
    const ps = engine.playerStats();
    /* A rumor on the road bends the next trial duel, then it is spent. */
    const rumor = cfg.mode === "trial" && engine.save.rumor && engine.save.rumor.stage === cfg.rivalIndex
      ? rumorById(engine.save.rumor.id) : null;
    const foe = Object.assign({}, cfg.rival);
    if (rumor) {
      if (rumor.eff.rivalHp) foe.hp = Math.max(1, Math.round(foe.hp * rumor.eff.rivalHp));
      if (rumor.eff.rivalQi) foe.qi = Math.max(1, Math.round(foe.qi * rumor.eff.rivalQi));
    }
    const d = engine.duel = {
      rivalIndex: cfg.rivalIndex == null ? -1 : cfg.rivalIndex,
      mode: cfg.mode,
      bg: cfg.bg || null,
      insight: cfg.insight || 0,
      contract: cfg.contract || null,
      contractRule: cfg.contractRule || null,
      masterSect: cfg.masterSect || null,
      bracketRound: cfg.bracketRound == null ? null : cfg.bracketRound,
      turns: 0,
      player: makeFighter("You", ps.hp, ps.qi, engine.save.learned, engine.avatar()),
      rival: makeFighter(foe.name, foe.hp, foe.qi, foe.techs, foe.avatar),
      stance: cfg.stance || "balanced",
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
    d.player.stance = d.stance;
    d.rival.stance = (rumor && rumor.eff.rivalStance) || cfg.rival.stance || "balanced";
    if (rumor) {
      if (rumor.eff.playerFlow) d.player.flow = Math.min(100, d.player.flow + rumor.eff.playerFlow);
      if (rumor.eff.playerQi) d.player.qi = Math.min(d.player.maxQi, d.player.qi + rumor.eff.playerQi);
      if (rumor.eff.playerHp) d.player.hp = Math.min(d.player.maxHp, d.player.hp + rumor.eff.playerHp);
      d.rumorUsed = rumor.id;
      engine.save.rumor = null;
    }
    d.rival.phase = 0;
    d.player.insight = d.insight;
    d.player.deviation = engine.save.deviation || 0;
    for (const line of cfg.log || []) log(line[0], line[1]);
    engine.onChange();
    if (d.attacker === "rival") rivalAttack();
    return d;
  }

  /* Trial pay: the first ten stages keep the original steep climb; after that
     the purse and XP rise by a smaller step, so stage 20 pays more than stage
     10 without turning every late win into a fortune. */
  function trialReward(i) {
    const T = M.TRIAL;
    const fast = Math.min(i, T.fastStages - 1);
    const late = Math.max(0, i - (T.fastStages - 1));
    return {
      purse: T.purse + fast * T.purseStep + late * T.latePurseStep,
      xp: T.xp + fast * T.xpStep + late * T.lateXpStep,
      face: Math.min(T.faceCap, T.face + i * T.faceStep)
    };
  }

  engine.begin = function (index, stance) {
    const r = M.RIVALS[index];
    startDuel({
      mode: "trial",
      rivalIndex: index,
      rival: r,
      stance,
      log: [[`The duel begins — <b>${r.name}</b> of ${r.title}.`, "gold"]]
    });
  };

  /* A trial loss leaves a name behind. A second loss to the same rival hardens
     them a little instead of starting a new grudge. */
  function setNemesis(index) {
    const n = engine.save.nemesis;
    if (n && n.stage === index) {
      n.boosts = Math.min(M.NEMESIS.boosts, (n.boosts || 0) + 1);
    } else {
      engine.save.nemesis = { stage: index, boosts: 0 };
    }
  }

  engine.nemesisRival = function () {
    const n = engine.save.nemesis;
    if (!n) return null;
    const meta = M.RIVALS[n.stage];
    if (!meta) return null;
    const mul = 1 + M.NEMESIS.perBoost * (n.boosts || 0);
    return {
      name: meta.name, title: meta.title, bg: meta.bg, intro: meta.intro,
      hp: Math.round(meta.hp * mul), qi: Math.round(meta.qi * mul),
      techs: meta.techs.slice(), stance: meta.stance || "balanced", avatar: meta.avatar
    };
  };

  engine.beginNemesis = function (stance) {
    const n = engine.save.nemesis;
    const rival = engine.nemesisRival();
    if (!n || !rival) return { ok: false, msg: "No grudge stands." };
    startDuel({
      mode: "nemesis",
      rivalIndex: n.stage,
      rival,
      stance,
      log: [
        [`The grudge is answered — <b>${rival.name}</b> remembers the last time.`, "gold"],
        [`Settle it for ${M.NEMESIS.purse + M.NEMESIS.pursePerStage * n.stage} coins and ${M.NEMESIS.face} face.`, ""]
      ]
    });
    return { ok: true };
  };

  /* A rank counts for difficulty and pay only up to the cap, so the endless part is flat. */
  engine.ladderStep = function (n) {
    return Math.min(M.LADDER.capRank, Math.max(0, n | 0));
  };

  /* Ladder challengers are generated from the rank, so the board and the duel agree. */
  engine.ladderRival = function (n) {
    const rank = Math.max(0, n | 0);
    const step = engine.ladderStep(rank);
    const ps = engine.playerStats();
    const hpMult = Math.min(M.LADDER.hpCap, M.LADDER.hpFloor + M.LADDER.hpStep * step);
    const qiMult = Math.min(M.LADDER.qiCap, M.LADDER.qiFloor + M.LADDER.qiStep * step);
    const tier = Math.min(3, 1 + Math.floor(step / M.LADDER.tierEvery));
    const pool = Object.keys(M.TECH).filter(id => {
      const t = M.TECH[id];
      return !t.ult && (t.kind || "attack") === "attack" && (t.tier || 1) <= tier;
    });
    const techs = seededShuffle(pool, (rank + 1) * 41 + 11).slice(0, 5);
    /* The kit always reaches the rank's tier, so the board's promise about sharper arts holds. */
    if (!techs.some(id => (M.TECH[id].tier || 1) >= tier)) {
      const top = pool.filter(id => (M.TECH[id].tier || 1) >= tier);
      if (top.length) techs[techs.length - 1] = seededShuffle(top, (rank + 2) * 23 + 3)[0];
    }
    techs.push(seededShuffle(["turtleneck", "closewounds", "goldenbell"], (rank + 3) * 17 + 5)[0]);
    const pick = (list, mul) => list[(rank * mul) % list.length];
    return {
      rank,
      step,
      name: M.LADDER.names[rank % M.LADDER.names.length],
      title: M.LADDER.titles[Math.floor(rank / M.LADDER.names.length) % M.LADDER.titles.length],
      hp: Math.round(ps.hp * hpMult),
      qi: Math.round(ps.qi * qiMult),
      techs,
      stance: ["balanced", "aggressive", "guarded"][rank % 3],
      bg: M.LADDER.bgs[rank % M.LADDER.bgs.length],
      intro: `Rank ${rank + 1} of the ladder — ${M.LADDER.titles[Math.floor(rank / M.LADDER.names.length) % M.LADDER.titles.length]} who answers your name.`,
      avatar: {
        skin: pick(M.AVATAR_COLORS.skin, 3),
        hair: pick(M.AVATAR_COLORS.hair, 5),
        robe: pick(M.AVATAR_COLORS.robe, 7),
        style: M.LADDER.styles[rank % M.LADDER.styles.length],
        accessory: ["none", "headband", "hat"][rank % 3],
        beard: "none",
        scar: rank % 4 === 1
      }
    };
  };

  engine.beginLadder = function (stance) {
    const r = engine.ladderRival(engine.save.ladderRank || 0);
    startDuel({
      mode: "ladder",
      bg: r.bg,
      rival: r,
      stance,
      log: [[`The ladder calls — <b>${r.name}</b>, ${r.title} (rank ${r.rank + 1}).`, "gold"]]
    });
  };

  /* ---------- the arena: contracts and the bracket ---------- */
  /* Arena fighters are built from the player's own realm, so the arena stays a
     fair side track whatever the trial progress is. */
  function arenaKit(seed) {
    const lv = engine.save.realmLevel || 0;
    const tier = Math.min(3, 1 + Math.floor(lv / 5));
    const pool = Object.keys(M.TECH).filter(id => {
      const t = M.TECH[id];
      return !t.ult && (t.kind || "attack") === "attack" && (t.tier || 1) <= tier;
    });
    const kit = seededShuffle(pool, seed * 53 + 7).slice(0, 6);
    kit.push(seededShuffle(["turtleneck", "closewounds", "goldenbell", "onepoint"], seed * 29 + 3)[0]);
    return kit;
  }

  function arenaFighter(seed, name, title, bg) {
    const ps = engine.playerStats();
    const hpMul = 1 + 0.05 * (seed % 3);
    const qiMul = 1 + 0.03 * (seed % 3);
    const pick = (list, mul) => list[(seed * mul) % list.length];
    return {
      name,
      title,
      hp: Math.round(ps.hp * hpMul),
      qi: Math.round(ps.qi * qiMul),
      techs: arenaKit(seed),
      stance: ["balanced", "aggressive", "guarded"][seed % 3],
      bg,
      intro: `${title} who took the arena's coin for this bout.`,
      avatar: {
        skin: pick(M.AVATAR_COLORS.skin, 3),
        hair: pick(M.AVATAR_COLORS.hair, 5),
        robe: pick(M.AVATAR_COLORS.robe, 7),
        style: M.LADDER.styles[seed % M.LADDER.styles.length],
        accessory: ["none", "headband", "hat"][seed % 3],
        beard: "none",
        scar: seed % 4 === 2
      }
    };
  }

  function arenaSeed(extra) {
    return (engine.save.wins || 0) * 3 + (engine.save.realmLevel || 0) + extra;
  }

  engine.contractRival = function (id) {
    const i = Math.max(0, M.CONTRACTS.findIndex(c => c.id === id));
    const c = M.CONTRACTS[i] || M.CONTRACTS[0];
    const seed = arenaSeed(i * 7 + 2);
    const r = arenaFighter(seed, M.LADDER.names[(seed + 5) % M.LADDER.names.length], "Contract Challenger", c.bg);
    /* A rule that bans a defence is paid for by the challenger, not by the player. */
    const mul = c.rival == null ? 1 : c.rival;
    r.hp = Math.round(r.hp * mul);
    r.qi = Math.round(r.qi * mul);
    r.intro = `The arena set this bout under the ${c.name} rule. ${c.desc}`;
    return r;
  };

  engine.beginContract = function (id, stance) {
    const c = M.CONTRACTS.find(x => x.id === id);
    if (!c) return { ok: false, msg: "Unknown contract." };
    const r = engine.contractRival(c.id);
    startDuel({
      mode: "contract",
      contract: c.id,
      contractRule: c.rule,
      bg: c.bg,
      rival: r,
      stance,
      log: [
        [`The arena calls a contract — <b>${c.name}</b>.`, "gold"],
        [`Rule: ${c.desc}`, ""]
      ]
    });
    return { ok: true };
  };

  engine.tournament = function () {
    return engine.save.tournament || null;
  };

  function makeBracket() {
    const base = arenaSeed(11);
    return {
      round: 0,
      foes: [0, 1, 2].map(i => {
        const seed = base + i * 7 + 1;
        return arenaFighter(
          seed,
          M.LADDER.names[(seed + 2) % M.LADDER.names.length],
          "Tournament Entrant",
          M.LADDER.bgs[seed % M.LADDER.bgs.length]
        );
      })
    };
  }

  engine.startTournament = function () {
    if (engine.save.tournament) return { ok: false, msg: "A bracket is already open." };
    engine.save.tournament = makeBracket();
    engine.persist();
    engine.onChange();
    return { ok: true };
  };

  engine.beginTournament = function (stance) {
    if (!engine.save.tournament) engine.save.tournament = makeBracket();
    const t = engine.save.tournament;
    const round = t.round === 1 ? 1 : 0;
    const r = t.foes[round];
    startDuel({
      mode: "bracket",
      bracketRound: round,
      bg: r.bg,
      rival: r,
      stance,
      log: [
        [`The bracket — <b>${round === 0 ? "semi-final" : "final"}</b> of the arena tournament.`, "gold"],
        [`<b>${r.name}</b> takes the floor.`, ""]
      ]
    });
    return { ok: true };
  };

  engine.abandonTournament = function () {
    engine.save.tournament = null;
    engine.persist();
    engine.onChange();
  };

  /* ---------- the sect master trial and its style branch ---------- */
  engine.masterRival = function (sectId) {
    const sect = M.SECTS[sectId] || M.SECTS[engine.save.sect];
    const ps = engine.playerStats();
    const tier = Math.min(3, 1 + Math.floor((engine.save.realmLevel || 0) / 5));
    const pool = Object.keys(M.TECH).filter(id => {
      const t = M.TECH[id];
      return !t.ult && !t.sectOnly && (t.kind || "attack") === "attack" &&
        t.cat === sect.school && (t.tier || 1) <= tier;
    }).sort((a, b) => M.TECH[b].power - M.TECH[a].power);
    /* Three arts of the school, two of other schools: a master reads wider than one style,
       so the player cannot counter every strike with the school they share. */
    const techs = pool.slice(0, 3);
    const others = Object.keys(M.TECH).filter(id => {
      const t = M.TECH[id];
      return !t.ult && !t.sectOnly && (t.kind || "attack") === "attack" &&
        t.cat !== sect.school && (t.tier || 1) <= tier && !techs.includes(id);
    }).sort((a, b) => M.TECH[b].power - M.TECH[a].power);
    techs.push(...others.slice(0, 2));
    if (sect.style && sect.style.art) techs.push(sect.style.art);
    techs.push("goldenbell", "closewounds");
    return {
      name: sect.master.name,
      title: sect.master.title,
      hp: Math.round(ps.hp * 1.15),
      qi: Math.round(ps.qi * 1.1),
      techs,
      stance: "balanced",
      bg: "temple",
      intro: `The master of the ${sect.name}. Win, and the ${sect.style.name} opens.`,
      avatar: { skin: "#d8b48e", hair: "#d8d8d8", robe: "#2b3d5c", style: "long", accessory: "none", beard: "long", scar: false }
    };
  };

  engine.beginMaster = function (stance) {
    const id = engine.save.sect;
    const sect = M.SECTS[id];
    if (!sect) return { ok: false, msg: "Choose a sect first." };
    if (!sect.style) return { ok: false, msg: "This sect has no style branch." };
    if (engine.masterBeaten(id)) return { ok: false, msg: "You already hold this style." };
    if (!sect.nodes.every(n => (engine.save.sectNodes || []).includes(n.id))) {
      return { ok: false, msg: "Learn all four lessons before you face the master." };
    }
    const r = engine.masterRival(id);
    startDuel({
      mode: "master",
      masterSect: id,
      bg: "temple",
      rival: r,
      stance,
      log: [
        [`The master trial — <b>${r.name}</b>, ${r.title}.`, "gold"],
        [`Beat the master and the <b>${sect.style.name}</b> opens to you.`, ""]
      ]
    });
    return { ok: true };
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
    const nextLevel = engine.save.realmLevel + 1;
    const target = M.realmAt(nextLevel);
    const fails = Math.min(6, engine.save.majorFails || 0);
    const demonHp = Math.round(target.hp * (1 - 0.08 * fails));
    const demonQi = Math.round(target.qi * (1 - 0.03 * fails));
    const lines = [[`The tribulation gathers. To reach <b>${target.name}</b>, you must break your inner demon.`, "gold"]];
    if (fails > 0) lines.push([`Past attempts grant <b>+${fails * 10}% insight</b>. The demon is ${fails * 8}% weaker.`, "good"]);
    startDuel({
      mode: "tribulation",
      bg: "tribulation",
      insight: fails,
      rival: {
        name: "Inner Demon", hp: demonHp, qi: demonQi, techs: tribulationTechs(nextLevel), stance: "balanced",
        avatar: {
          skin: "#9fb4c7", hair: "#dfe8f0", robe: "#1b2b44",
          style: "hood", accessory: "none", beard: "none", scar: true
        }
      },
      log: lines
    });
  };

  engine.playerAttack = function (id) {
    const d = engine.duel;
    if (!d || d.phase !== "choose" || d.attacker !== "player") return;
    d.turns = (d.turns || 0) + 1;
    if (id === "__breath") {
      gainQi(d.player, 22);
      log(`You settle your breathing. <span class="good">+22 Qi</span>`, "good");
      endTurn();
      return;
    }
    const t = M.TECH[id];
    if (!t || d.player.qi < t.cost) return;
    if (t.ult && d.player.flow < 100) return;
    if (!engine.techReady(d.player, id)) return;

    if (isSupport(t)) {
      d.player.qi -= t.cost;
      useSupport(d.player, id);
      bumpMastery(id);
      gainProficiency(id);
      startCooldown(d.player, id);
      log(`You use <b>${t.name}</b> — <span class="good">${supportText(id)}</span>`, "good");
      endTurn();
      return;
    }

    startCooldown(d.player, id);
    d.pending = id;
    d.phase = "counter";
    engine.onChange();
    setTimeout(() => rivalCounter(id), 650);
  };

  engine.playerCounter = function (id) {
    const d = engine.duel;
    if (!d || d.phase !== "counter" || d.attacker !== "rival") return;
    if (!engine.techReady(d.player, id)) return;
    resolve(id);
  };

  engine.timeoutCounter = function () {
    const d = engine.duel;
    if (!d || d.phase !== "counter" || d.attacker !== "rival") return;
    const aff = d.player.techs.filter(id => M.TECH[id].cost <= d.player.qi && engine.techReady(d.player, id));
    const pick = aff.length ? aff[Math.floor(Math.random() * aff.length)] : "__breath";
    log(`Too slow! You lash out with <b>${M.TECH[pick] ? M.TECH[pick].name : "a desperate breath"}</b>.`, "bad");
    resolve(pick);
  };

  function endTurn() {
    const d = engine.duel;
    d.attacker = d.attacker === "player" ? "rival" : "player";
    d.pending = null;
    d.phase = "choose";
    beginTurn(d.attacker === "player" ? d.player : d.rival);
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
      const ults = cats.map(c => M.ULT_BY_CAT[c]).filter(id => id && r.qi >= M.TECH[id].cost && engine.techReady(r, id));
      if (ults.length) {
        const pick = ults[Math.floor(Math.random() * ults.length)];
        startCooldown(r, pick);
        log(`<b>${r.name}</b>'s flow peaks — <span class="gold">${M.TECH[pick].name}</span> is unleashed!`, "gold");
        d.pending = pick;
        d.phase = "counter";
        engine.onChange();
        return;
      }
    }

    /* wounded rivals may stop to heal */
    const healIds = r.techs.filter(id => M.TECH[id].kind === "heal" && r.qi >= M.TECH[id].cost && engine.techReady(r, id));
    if (r.hp < r.maxHp * 0.35 && healIds.length && Math.random() < 0.55) {
      const id = healIds[0];
      r.qi -= M.TECH[id].cost;
      useSupport(r, id);
      startCooldown(r, id);
      log(`<b>${r.name}</b> uses ${M.TECH[id].name} — <span class="good">${supportText(id)}</span>`, "good");
      endTurn();
      return;
    }

    const options = r.techs.filter(id => {
      const t = M.TECH[id];
      return !isSupport(t) && t.cost <= r.qi && engine.techReady(r, id);
    });
    if (!options.length) {
      gainQi(r, 22);
      log(`<b>${r.name}</b> gathers Qi.`, "gold");
      endTurn();
      return;
    }
    const pick = weightedPick(options, id => {
      const t = M.TECH[id];
      return 1 + t.power / 14 - (r.qi < t.cost + 6 ? 0.4 : 0);
    });
    startCooldown(r, pick);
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

    /* movement and guard are always on the table for the rival too */
    if (moveScoreOf(r) > 0 && r.qi >= M.DODGE.cost && Math.random() < 0.3) {
      resolve("__dodge");
      return;
    }
    if (r.qi >= M.GUARD.cost && Math.random() < 0.12) {
      resolve("__guard");
      return;
    }

    const counters = r.techs.filter(id => {
      const t = M.TECH[id];
      return !isSupport(t) && M.BEATS[t.cat] === atk.cat && t.cost <= r.qi && engine.techReady(r, id);
    });
    let pick;
    if (counters.length && Math.random() < 0.72) {
      pick = counters[Math.floor(Math.random() * counters.length)];
    } else {
      const aff = r.techs.filter(id => M.TECH[id].cost <= r.qi && engine.techReady(r, id));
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

    let defTech = defId && defId !== "__breath" && defId !== "__guard" && defId !== "__dodge" ? M.TECH[defId] : null;
    let countered = false;
    let mitigate = 1;
    let special = null;

    if (defId === "__guard" && defender.qi >= M.GUARD.cost) {
      defender.qi -= M.GUARD.cost;
      const guardBonus = defender === d.player ? engine.passiveBonuses().guard : 0;
      mitigate = Math.max(0.2, M.GUARD.mitigate - guardBonus);
      special = "guard";
      defender.flow = Math.min(100, defender.flow + 5);
    } else if (defId === "__dodge") {
      const chance = engine.dodgeChance(defender, attacker);
      const art = bestMoveArt(defender);
      if (defender === d.player && art) bumpMastery(art, 1 + (engine.passiveBonuses().moveTrain || 0));
      if (defender.qi >= M.DODGE.cost) defender.qi -= M.DODGE.cost;

      if (Math.random() * 100 < chance) {
        if (attacker.qi >= atkTech.cost) attacker.qi -= atkTech.cost;
        else attacker.qi = 0;
        defender.flow = Math.min(100, defender.flow + 10);
        if (attacker === d.player) bumpMastery(atkId);
        const acD = M.CATS[atkTech.cat];
        const youA = attacker === d.player;
        const youD = defender === d.player;
        log(`<b>${attacker.name}</b> ${youA ? "strike" : "strikes"} with <span style="color:${acD.color}">${acD.icon} ${atkTech.name}</span> — <b>${defender.name}</b> ${youD ? "slip" : "slips"} aside (${chance}% dodge). The strike misses!`, "good");
        d.lastHit = { side: defender === d.player ? "player" : "rival", amount: 0, kind: "miss" };
        tickStatuses();
        if (defender.hp <= 0 || attacker.hp <= 0) {
          finish(defender.hp <= 0 ? (defender === d.player ? "loss" : "win") : (attacker === d.player ? "loss" : "win"));
          return;
        }
        endTurn();
        return;
      }
      mitigate = 1.2;
      special = "dodgefail";
    }

    if (defTech) {
      if (defender.qi >= defTech.cost) {
        defender.qi -= defTech.cost;
        if (isSupport(defTech)) {
          useSupport(defender, defId);
          mitigate = defTech.mitigate != null ? defTech.mitigate : 1;
          if (defender === d.player) { bumpMastery(defId); gainProficiency(defId); }
          startCooldown(defender, defId);
        } else {
          countered = M.BEATS[defTech.cat] === atkTech.cat;
          if (defender === d.player) { bumpMastery(defId); gainProficiency(defId); }
          startCooldown(defender, defId);
        }
      } else {
        defTech = null;
      }
    }

    if (attacker === d.player) {
      if (!atkTech.ult) bumpMastery(atkId);
      gainProficiency(atkId);
    }

    const guardBreak = atkTech.effect === "guardBreak";
    /* Qi held above the limit is an overdraw: it lifts the factor past 1. */
    const qFactor = attacker.qi / attacker.maxQi;
    const qCap = 1 + M.DEVIATION.gain;
    let dmg, fizzle = false;
    if (attacker.qi < atkTech.cost) {
      dmg = 2; fizzle = true; attacker.qi = 0;
    } else {
      attacker.qi -= atkTech.cost;
      dmg = powerOf(atkId) * (0.55 + 0.45 * Math.max(0, Math.min(qCap, qFactor)));
      if (countered) dmg *= atkTech.ult ? 0.6 : 0.35;
      if (attacker.weaken > 0) dmg *= 0.75;
      if (attacker.focus > 0) { dmg *= 1.5; attacker.focus = 0; }
      if (defender.guard > 0 && !guardBreak) { dmg *= 0.45; defender.guard = 0; }
      const sa = M.STANCES[attacker.stance] || M.STANCES.balanced;
      const sd = M.STANCES[defender.stance] || M.STANCES.balanced;
      dmg *= sa.deal * sd.take;
      const sb = engine.passiveBonuses();
      if (attacker === d.player) {
        dmg *= 1 + (sb.dmg[atkTech.cat] || 0) + (sb.dmgAll || 0);
        dmg *= 1 - M.DEVIATION.dmgCut * Math.min(M.DEVIATION.max, d.player.deviation || 0);
      }
      if (defender === d.player) {
        dmg *= 1 - (sb.take || 0);
        if (sb.lowHp && d.player.hp / d.player.maxHp < 0.4) dmg *= 1 - sb.lowHp;
      }
      if (d.mode === "tribulation" && attacker === d.player && d.player.insight > 0) {
        dmg *= 1 + 0.1 * Math.min(5, d.player.insight);
      }
      dmg *= mitigate;
      dmg = Math.max(1, Math.round(dmg));
    }

    defender.hp = Math.max(0, defender.hp - dmg);
    gainQi(defender, 6);
    if (attacker === d.player && !fizzle) {
      engine.save.coins = (engine.save.coins || 0) + Math.max(1, Math.round(dmg / 5));
    }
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
    } else if (special === "guard") {
      line += `<b>${defender.name}</b> ${youDef ? "guard" : "guards"} — <span class="good">${dmg} dmg.</span>`;
    } else if (special === "dodgefail") {
      line += `<b>${defender.name}</b> ${youDef ? "stumble" : "stumbles"} mid-dodge — <span class="bad">${dmg} dmg.</span>`;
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
    if (defender === d.rival) maybeBossPhase();

    if (defender.hp <= 0 || attacker.hp <= 0) {
      finish(defender.hp <= 0 ? (defender === d.player ? "loss" : "win") : (attacker === d.player ? "loss" : "win"));
      return;
    }

    endTurn();
  }

  /* Bosses cross thresholds and change how they fight. */
  function maybeBossPhase() {
    const d = engine.duel;
    if (!d || d.mode !== "trial") return;
    const meta = M.RIVALS[d.rivalIndex];
    const phases = meta && meta.phases;
    if (!phases) return;
    const r = d.rival;
    const p = phases[r.phase || 0];
    if (!p || r.hp <= 0 || r.hp > r.maxHp * p.at) return;
    r.phase = (r.phase || 0) + 1;
    if (p.name) r.name = p.name;
    if (p.maxQi) { r.maxQi += p.maxQi; r.qi += p.maxQi; }
    if (p.qi) r.qi = Math.min(r.maxQi, r.qi + p.qi);
    if (p.stance) r.stance = p.stance;
    if (p.techs) for (const id of p.techs) if (M.TECH[id] && !r.techs.includes(id)) r.techs.push(id);
    log(p.line || `<b>${r.name}</b> enters a new phase.`, "gold");
    engine.notify(`${r.name} enters a new phase.`);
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

  function bumpMastery(id, amount) {
    if (M.TECH[id] && M.TECH[id].ult) return;
    engine.save.mastery[id] = (engine.save.mastery[id] || 0) + (amount || 1);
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
      !M.TECH[id].sectOnly &&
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

    const faceBefore = engine.save.face || 0;

    /* A victory steadies the breath and settles one stack of qi deviation. */
    if (result === "win" && (engine.save.deviation || 0) > 0) {
      engine.save.deviation--;
      d.deviationEased = true;
    }

    if (result === "forfeit") {
      const penalty = Math.round((engine.save.coins || 0) * 0.15);
      engine.save.coins = Math.max(0, (engine.save.coins || 0) - penalty);
      d.penalty = penalty;
      addFace(-M.FACE.forfeit);
    }

    /* A win turns up a spirit herb now and then, whatever the mode. */
    if (result === "win" && Math.random() < M.HERB.dropChance) {
      engine.save.herbs = (engine.save.herbs || 0) + 1;
      d.herbGain = 1;
    }

    if (d.mode === "nemesis") {
      const stage = d.rivalIndex >= 0 ? d.rivalIndex : 0;
      if (result === "win") {
        engine.save.wins++;
        const purse = Math.round((M.NEMESIS.purse + M.NEMESIS.pursePerStage * stage) * (1 + (engine.faceRank().purse || 0) / 100));
        engine.save.coins = (engine.save.coins || 0) + purse;
        d.coinsGain = purse;
        engine.save.drills = (engine.save.drills || 0) + 1;
        d.drillsGain = 1;
        engine.addXp(M.NEMESIS.xp + M.NEMESIS.xpPerStage * stage);
        addFace(M.NEMESIS.face);
        engine.save.nemesis = null;
        d.grudgeSettled = true;
      } else {
        engine.save.losses++;
        if (result !== "forfeit") { engine.addXp(10); addFace(-M.FACE.loss); }
      }
      d.faceGain = (engine.save.face || 0) - faceBefore;
      engine.persist();
      engine.onChange();
      return;
    }

    if (d.mode === "tribulation") {
      if (result === "win") {
        engine.save.realmLevel = clampLevel(engine.save.realmLevel + 1);
        engine.save.xp = 0;
        engine.save.majorFails = 0;
        engine.save.breakthroughs++;
        engine.save.coins = (engine.save.coins || 0) + 30;
        engine.save.insight = (engine.save.insight || 0) + M.INSIGHT.perRealm;
        d.insightGained = M.INSIGHT.perRealm;
        addFace(M.FACE.breakthrough);
        if (engine.save.sect) { engine.save.sectPoints = (engine.save.sectPoints || 0) + 1; d.sectPoint = 1; }
        d.newRealm = M.realmAt(engine.save.realmLevel).name;
      } else {
        engine.save.losses++;
        /* A forfeit never faced the demon, so it neither weakens it nor teaches. */
        if (result !== "forfeit") {
          engine.save.majorFails = (engine.save.majorFails || 0) + 1;
          if (engine.save.majorFails <= M.INSIGHT.failCap) {
            engine.save.insight = (engine.save.insight || 0) + M.INSIGHT.perFail;
            d.insightGained = M.INSIGHT.perFail;
          }
          addFace(-4);
        }
      }
      d.faceGain = (engine.save.face || 0) - faceBefore;
      engine.persist();
      engine.onChange();
      return;
    }

    if (d.mode === "ladder") {
      if (result === "win") {
        engine.save.wins++;
        engine.save.ladderRank = (engine.save.ladderRank || 0) + 1;
        const rank = engine.save.ladderRank;
        /* Pay follows the same cap as the fight: past capRank every purse is the same. */
        const step = engine.ladderStep(rank - 1);
        d.rank = rank;
        d.coinsGain = Math.round((M.LADDER.purse + M.LADDER.pursePerRank * step) * (1 + (engine.faceRank().purse || 0) / 100));
        engine.save.coins = (engine.save.coins || 0) + d.coinsGain;
        engine.save.drills = (engine.save.drills || 0) + M.LADDER.drills;
        d.drillsGain = M.LADDER.drills;
        engine.addXp(M.LADDER.xp + M.LADDER.xpPerRank * step);
        addFace(M.FACE.winBase + Math.min(5, rank) * 2);
        if (engine.save.sect) {
          engine.save.sectPoints = (engine.save.sectPoints || 0) + M.SECT_POINTS_PER_WIN;
          d.sectPoint = M.SECT_POINTS_PER_WIN;
        }
      } else {
        engine.save.losses++;
        if (result !== "forfeit") { engine.addXp(10); addFace(-M.FACE.loss); }
      }
      d.faceGain = (engine.save.face || 0) - faceBefore;
      engine.persist();
      engine.onChange();
      return;
    }

    if (d.mode === "master") {
      const sectId = d.masterSect || engine.save.sect;
      if (result === "win") {
        engine.save.wins++;
        if (!(engine.save.masters || []).includes(sectId)) {
          engine.save.masters = (engine.save.masters || []).concat(sectId);
          d.masterBeaten = true;
        }
        engine.save.coins = (engine.save.coins || 0) + 40;
        d.coinsGain = 40;
        engine.save.sectPoints = (engine.save.sectPoints || 0) + 1;
        d.sectPoint = 1;
        engine.addXp(40);
        addFace(8);
      } else {
        engine.save.losses++;
        if (result !== "forfeit") { engine.addXp(10); addFace(-4); }
      }
      d.faceGain = (engine.save.face || 0) - faceBefore;
      engine.persist();
      engine.onChange();
      return;
    }

    if (d.mode === "contract") {
      const c = M.CONTRACTS.find(x => x.id === d.contract) || M.CONTRACTS[0];
      if (result === "win") {
        engine.save.wins++;
        /* The swift contract is won only if the fight ended in time. */
        const slow = c.rule === "swift" && (d.turns || 0) > c.turns;
        if (slow) {
          d.contractFailed = true;
          engine.addXp(8);
          addFace(-2);
        } else {
          const purse = Math.round(c.coins * (1 + (engine.faceRank().purse || 0) / 100));
          engine.save.coins = (engine.save.coins || 0) + purse;
          d.coinsGain = purse;
          engine.save.drills = (engine.save.drills || 0) + (c.drills || 1);
          d.drillsGain = c.drills || 1;
          engine.addXp(c.xp);
          addFace(c.face);
          if (engine.save.sect) {
            engine.save.sectPoints = (engine.save.sectPoints || 0) + M.SECT_POINTS_PER_WIN;
            d.sectPoint = M.SECT_POINTS_PER_WIN;
          }
        }
      } else {
        engine.save.losses++;
        if (result !== "forfeit") { engine.addXp(10); addFace(-M.FACE.loss); }
      }
      d.faceGain = (engine.save.face || 0) - faceBefore;
      engine.persist();
      engine.onChange();
      return;
    }

    if (d.mode === "bracket") {
      const t = engine.save.tournament;
      if (result === "win") {
        engine.save.wins++;
        const final = !t || t.round >= 1;
        if (final) {
          /* The final pays the whole purse; the semi only advances the run. */
          engine.save.tournament = null;
          const purse = Math.round(M.TOURNAMENT.purse * (1 + (engine.faceRank().purse || 0) / 100));
          engine.save.coins = (engine.save.coins || 0) + purse;
          d.coinsGain = purse;
          engine.save.drills = (engine.save.drills || 0) + M.TOURNAMENT.drills;
          d.drillsGain = M.TOURNAMENT.drills;
          engine.addXp(M.TOURNAMENT.xp);
          addFace(M.TOURNAMENT.face);
          if (engine.save.sect) {
            engine.save.sectPoints = (engine.save.sectPoints || 0) + M.SECT_POINTS_PER_WIN;
            d.sectPoint = M.SECT_POINTS_PER_WIN;
          }
          d.champion = true;
        } else {
          t.round = 1;
          d.nextFoe = t.foes[1].name;
          engine.addXp(M.TOURNAMENT.xpRound);
        }
      } else {
        engine.save.losses++;
        engine.save.tournament = null;
        if (result !== "forfeit") { engine.addXp(10); addFace(-M.FACE.loss); }
      }
      d.faceGain = (engine.save.face || 0) - faceBefore;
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
      const reward = trialReward(d.rivalIndex);
      engine.addXp(reward.xp);
      engine.save.drills = (engine.save.drills || 0) + M.TRAINING.perWin;
      d.drillsGain = M.TRAINING.perWin;
      const purse = Math.round(reward.purse * (1 + (engine.faceRank().purse || 0) / 100));
      d.coinsGain = purse;
      engine.save.coins = (engine.save.coins || 0) + purse;
      addFace(reward.face);
      if (engine.save.sect) {
        const gain = M.SECT_POINTS_PER_WIN + (M.RIVALS[d.rivalIndex].phases ? 1 : 0);
        engine.save.sectPoints = (engine.save.sectPoints || 0) + gain;
        d.sectPoint = gain;
      }
      if (Math.random() < M.TOKEN.dropChance) {
        engine.save.tokens = (engine.save.tokens || 0) + 1;
        engine.notify(`${M.TOKEN.name} obtained — it can bypass a major breakthrough.`);
      }
      /* A stage can carry one spirit treasure; the first win takes it. */
      const drop = M.RIVALS[d.rivalIndex].treasure;
      if (drop && !engine.save.treasures.includes(drop)) {
        const item = treasureById(drop);
        if (item) {
          engine.save.treasures.push(drop);
          d.treasureGain = drop;
          engine.notify(`${item.grade} treasure obtained — ${item.name}.`);
        }
      }
      /* The road ahead offers one new rumor. */
      landRumor(d.rivalIndex + 1);
    } else {
      engine.save.losses++;
      if (result !== "forfeit") { engine.addXp(10); addFace(-M.FACE.loss); setNemesis(d.rivalIndex); }
    }
    d.faceGain = (engine.save.face || 0) - faceBefore;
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

  /* ---------- manuals, the shelf and the peddler ---------- */
  function seededShuffle(list, seed) {
    const arr = list.slice();
    let x = (seed | 0) || 1;
    for (let i = arr.length - 1; i > 0; i--) {
      x = (x * 1103515245 + 12345) & 0x7fffffff;
      const j = x % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function manualItemId(techId) { return M.ITEM.manualPrefix + techId; }
  engine.manualItemId = manualItemId;

  /* Unread volumes live in the generic inventory, so the shelf needs no save field of its own. */
  engine.manualShelf = function () {
    const items = engine.save.items || {};
    return Object.keys(items)
      .filter(key => key.indexOf(M.ITEM.manualPrefix) === 0 && items[key] > 0)
      .map(key => key.slice(M.ITEM.manualPrefix.length))
      .filter(id => M.TECH[id])
      .sort((a, b) => (M.TECH[a].tier || 1) - (M.TECH[b].tier || 1) || M.TECH[a].name.localeCompare(M.TECH[b].name));
  };

  function manualPrice(id) {
    const t = M.TECH[id];
    const tier = t.tier || 1;
    let price = M.MANUAL.basePrice + (tier - 1) * M.MANUAL.tierPrice;
    if (t.kind === "move") price += M.MANUAL.moveExtra;
    price = Math.round(price * (1 - (engine.faceRank().discount || 0) / 100));
    return price;
  }

  function isRareManual(id) { return (M.TECH[id].tier || 1) >= M.MANUAL.rareTier; }

  /* Rare volumes only reach a name the forest knows: tier 3 waits for Respected face. */
  function rareStockOpen() { return (engine.save.face || 0) >= M.MANUAL.rareFace; }

  function manualOnMat(id) {
    const s = engine.save;
    return !s.learned.includes(id)
      && engine.itemCount(manualItemId(id)) < 1
      && (!isRareManual(id) || rareStockOpen());
  }

  /* Stock is deterministic per victory count, so it only turns over after you win. */
  engine.manualOffers = function () {
    const s = engine.save;
    if (s.shopCycle !== s.wins) {
      const cap = Math.min(3, Math.floor((s.unlocked - 1) / 3) + 1);
      const pool = Object.keys(M.TECH).filter(id => {
        const t = M.TECH[id];
        return !t.ult && !t.sectOnly && manualOnMat(id) && (t.tier || 1) <= cap;
      });
      const seed = (s.wins + 1) * 97 + s.realmLevel * 13 + engine.manualShelf().length * 7;
      s.shopCycle = s.wins;
      s.shopIds = seededShuffle(pool, seed).slice(0, M.MANUAL.slots);
      engine.persist();
    }
    return s.shopIds
      .filter(manualOnMat)
      .map(id => ({ id, price: manualPrice(id), rare: isRareManual(id) }));
  };

  /* Buying leaves the art unlearned: the volume sits on the shelf until it is read. */
  engine.buyManual = function (id) {
    const s = engine.save;
    const offer = engine.manualOffers().find(o => o.id === id);
    if (!offer) return { ok: false, msg: "That manual is no longer on the mat." };
    if ((s.coins || 0) < offer.price) return { ok: false, msg: `You need ${offer.price - (s.coins || 0)} more coins.` };
    s.coins -= offer.price;
    engine.addItem(manualItemId(id), 1);
    engine.persist();
    engine.onChange();
    return { ok: true, name: M.TECH[id].name, price: offer.price };
  };

  /* Reading spends training sessions and teaches the art permanently. */
  engine.readManual = function (id) {
    const s = engine.save;
    const t = M.TECH[id];
    if (!t) return { ok: false, msg: "That is not a manual." };
    if (engine.itemCount(manualItemId(id)) < 1) return { ok: false, msg: "That volume is not on your shelf." };
    if ((s.drills || 0) < M.MANUAL.readDrills) {
      return { ok: false, msg: `Reading a volume takes ${M.MANUAL.readDrills} training session — win a duel to earn more.` };
    }
    const taken = engine.takeItem(manualItemId(id), 1);
    if (!taken.ok) return taken;
    s.drills -= M.MANUAL.readDrills;
    if (!s.learned.includes(id)) s.learned.push(id);
    engine.persist();
    engine.onChange();
    return { ok: true, name: t.name, drills: s.drills };
  };

  /* ---------- library and study ---------- */
  engine.studyCost = function (id) {
    const t = M.TECH[id];
    if (!t) return 0;
    const tier = Math.max(1, Math.min(3, t.tier || 1));
    return M.STUDY.costByTier[tier] + Math.floor(engine.techProf(id) / 10) * M.STUDY.perTenProf;
  };

  /* Coins buy proficiency without a duel; the price climbs with tier and current proficiency. */
  engine.study = function (id) {
    const s = engine.save;
    const t = M.TECH[id];
    if (!t) return { ok: false, msg: "That art does not exist." };
    if (!s.learned.includes(id)) return { ok: false, msg: "You have not learned that art." };
    if (t.kind === "move") return { ok: false, msg: "Movement arts are drilled in the training yard, not studied." };
    if (t.ult) return { ok: false, msg: "Ultimates cannot be studied." };
    const before = engine.techProf(id);
    if (before >= M.COOLDOWN.max) return { ok: false, msg: "That art is already fully proficient." };
    const cost = engine.studyCost(id);
    if ((s.coins || 0) < cost) return { ok: false, msg: `A study session costs ${cost} coins — you need ${cost - (s.coins || 0)} more.` };
    s.coins -= cost;
    s.prof = s.prof || {};
    s.prof[id] = Math.min(M.COOLDOWN.max, before + M.STUDY.gain);
    engine.persist();
    engine.onChange();
    return { ok: true, name: t.name, gain: s.prof[id] - before, prof: s.prof[id], cost, cd: engine.techCooldown(id) };
  };

  /* ---------- items ---------- */
  /* The inventory is a plain map of item id → count; ids belong to the system that issues them. */
  engine.itemCount = function (id) {
    const held = (engine.save.items || {})[id];
    return Number.isFinite(held) ? Math.max(0, Math.floor(held)) : 0;
  };

  engine.addItem = function (id, count) {
    const s = engine.save;
    const n = Math.floor(count == null ? 1 : count);
    if (!id || !Number.isFinite(n) || n <= 0) return 0;
    s.items = s.items || {};
    const before = engine.itemCount(id);
    s.items[id] = Math.min(M.ITEM.maxStack, before + n);
    engine.persist();
    return s.items[id] - before;
  };

  /* Returns { ok, left }; nothing is removed when the count is short. */
  engine.takeItem = function (id, count) {
    const s = engine.save;
    const n = Math.floor(count == null ? 1 : count);
    const held = engine.itemCount(id);
    if (!id || !Number.isFinite(n) || n <= 0) return { ok: false, msg: "Nothing to take." };
    if (held < n) return { ok: false, msg: `You hold ${held} of that item.` };
    s.items = s.items || {};
    s.items[id] = held - n;
    if (!s.items[id]) delete s.items[id];
    engine.persist();
    return { ok: true, left: s.items[id] || 0 };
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
