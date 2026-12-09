/* Non-duel screens. Every entry in M.views is a function of the app container. */
window.M = window.M || {};
(function () {
  "use strict";
  const M = window.M;
  const views = M.views = {};

  /* ui.js owns the DOM helpers; look them up at call time so load order stays free. */
  const el = function (tag, cls, html) { return M.ui.el(tag, cls, html); };
  const toast = function (msg) { M.ui.toast(msg); };

  /* ---------- home ----------
     The home screen is a dashboard, not a scroll: the path and the next duel
     sit in the main column, and the long management lists fold away. */
  views.home = function (app) {
    const s = M.engine.save;
    const dash = el("div", "dash");
    const main = el("div", "dash-main");
    const side = el("div", "dash-side");
    dash.appendChild(main);
    dash.appendChild(side);
    app.appendChild(dash);

    const hero = el("div", "panel compact hero-panel");
    homeHero(hero, s);
    main.appendChild(hero);
    homeBreakthrough(main, s);
    homeToken(main, s);

    const trial = el("div", "panel compact trial-panel");
    homeTrial(trial, s);
    main.appendChild(trial);
    homeRumor(main, s);
    homeGrudge(main, s);

    const foot = el("div", "foot-row");
    homeFoot(foot, s);
    main.appendChild(foot);

    const record = el("div", "panel compact record-panel");
    homeRecord(record, s);
    side.appendChild(record);

    const open = s.meridians || [];
    fold(side, "Meridians", `${open.length} / ${M.MERIDIAN.nodes.length} · ${s.insight || 0} insight`, body => homeMeridians(body, s));
    fold(side, "Sect", s.sect ? `${M.SECTS[s.sect].name} · ${s.sectPoints || 0} pt` : "not chosen", body => homeSect(body, s));
    fold(side, "Peddler", `${M.engine.manualOffers().length} volumes · ${s.coins || 0} coins`, body => homeShop(body, s));
    const moves = s.learned.filter(id => M.TECH[id] && M.TECH[id].kind === "move");
    if (moves.length) {
      fold(side, "Training yard", `${s.drills || 0} sessions`, body => homeYard(body, s));
      fold(side, "Movement arts", `${moves.length} passive`, body => homeMoves(body, s));
    }
    fold(side, "Alchemy", `${s.herbs || 0} herbs`, body => homeAlchemy(body, s));
    const worn = M.TREASURES.slots.filter(slot => (s.equipped || {})[slot]).length;
    fold(side, "Treasures", `${(s.treasures || []).length} / ${M.TREASURES.items.length} · ${worn} worn`, body => homeTreasures(body, s));
    fold(side, "Library", `${s.learned.length} arts studied`, body => homeLibrary(body, s));
    const shelf = M.engine.manualShelf();
    if (shelf.length) fold(side, "Bookshelf", `${shelf.length} unread`, body => homeShelf(body, s));
  };

  /* A closed fold keeps a long list off the first screen. */
  function fold(parent, title, badge, fill) {
    const d = el("details", "fold");
    const sum = el("summary", "fold-sum");
    sum.innerHTML = `<span class="fold-title">${title}</span>${badge ? `<span class="fold-badge">${badge}</span>` : ""}`;
    d.appendChild(sum);
    const body = el("div", "fold-body");
    d.appendChild(body);
    parent.appendChild(d);
    fill(body);
    return d;
  }

  function homeHero(panel, s) {
    const realm = M.realmAt(s.realmLevel);
    const need = M.xpNeeded(s.realmLevel);
    const maxed = s.realmLevel >= M.MAX_LEVEL;
    const xpPct = maxed ? 100 : Math.min(100, s.xp / need * 100);
    const hero = el("div", "hero");
    hero.innerHTML = `
      <div class="hero-portrait">${M.avatarSVG(M.engine.avatar(), { size: 92 })}</div>
      <div class="hero-info">
        <div class="sub">Your path</div>
        <div class="hero-name">${realm.name}</div>
        <div class="xp-row">
          <div class="bar xp"><i style="width:${xpPct}%"></i></div>
          <div class="xp-text small muted">${maxed ? "Peak of the mortal path" : realm.atGate ? `${s.xp} / ${need} XP · major gate` : `${s.xp} / ${need} XP`}</div>
        </div>
        <div class="muted small">${maxed ? "No further realm remains." : realm.atGate ? "Every minor stage is complete. The major breakthrough is ready." : `Next: ${M.realmAt(s.realmLevel + 1).name} · win duels to gather experience.`}</div>
      </div>
      <div class="hero-side">
        <button class="btn" id="customizeBtn">Customize Avatar</button>
      </div>
    `;
    panel.appendChild(hero);
    hero.querySelector("#customizeBtn").addEventListener("click", openCustomize);
  }

  function homeBreakthrough(panel, s) {
    if (!M.engine.canBreakthrough()) return;
    const next = M.realmAt(s.realmLevel + 1);
    const fails = s.majorFails || 0;
    const bt = el("div", "breakthrough");
    bt.innerHTML = `
      <div>
        <div class="sub">Major breakthrough ready</div>
        <div class="bt-title">${next.majorName} · ${next.minorName}</div>
        <div class="small muted">All minor stages complete. Face your inner demon to enter ${next.majorName}.${fails ? ` Past attempts: ${fails} — demon ${Math.min(48, fails * 8)}% weaker, +${Math.min(50, fails * 10)}% tribulation damage.` : ""}</div>
      </div>
      <button class="btn gold" id="btBtn">Face the Tribulation</button>
    `;
    bt.querySelector("#btBtn").addEventListener("click", () => M.engine.beginBreakthrough());
    panel.appendChild(bt);
  }

  function homeToken(panel, s) {
    if (!((s.tokens || 0) > 0)) return;
    const usable = M.engine.canBreakthrough();
    const tk = el("div", "token-card");
    tk.innerHTML = `
      <div>
        <div class="sub">Rare treasure</div>
        <div class="bt-title">${M.TOKEN.name} ×${s.tokens}</div>
        <div class="small muted">${M.TOKEN.desc}</div>
      </div>
      <button class="btn gold" id="tokenBtn" ${usable ? "" : "disabled"}>Consume Token</button>
    `;
    tk.querySelector("#tokenBtn").addEventListener("click", () => {
      const res = M.engine.useToken();
      if (!res.ok) toast(res.msg);
    });
    panel.appendChild(tk);
  }

  function homeMoves(panel, s) {
    const moves = s.learned.filter(id => M.TECH[id] && M.TECH[id].kind === "move");
    if (!moves.length) return;
    const mv = el("div", "move-card");
    mv.innerHTML = `
      <div class="sub">Movement arts · passive dodge</div>
      <div class="move-list">
        ${moves.map(id => {
          const v = M.engine.techniqueView(id);
          return `<div class="move-row"><span class="move-name">${M.TECH[id].name}</span><span class="move-tier">tier ${M.TECH[id].tier || 1}</span><span class="move-rank">rank ${v.rank}/3</span></div>`;
        }).join("")}
      </div>
      <div class="small muted">Dodge is offered whenever a rival strikes; the chance rises with each art's rank and tier, and falls against swift opponents.</div>`;
    panel.appendChild(mv);
  }

  function homeYard(panel, s) {
    const yardMoves = s.learned.filter(id => M.TECH[id] && M.TECH[id].kind === "move");
    if (!yardMoves.length) return;
    const trainBonus = M.engine.passiveBonuses().moveTrain || 0;
    const yard = el("div", "yard-card");
    yard.innerHTML = `
      <div class="yard-head"><span class="sub">Training yard</span><span class="small muted">${s.drills || 0} sessions · ${s.coins || 0} coins</span></div>
      <div class="small muted">Each drill adds ${1 + trainBonus} mastery to one chosen art — pick the art you actually want to rank. Every victory grants ${M.TRAINING.perWin} sessions.</div>
      <div class="yard-list">${yardMoves.map(id => {
        const v = M.engine.techniqueView(id);
        const maxed = v.rank >= 3;
        const uses = (s.mastery[id] || 0) % 4;
        const cost = M.engine.drillCost(id);
        const can = !maxed && (s.drills || 0) > 0 && (s.coins || 0) >= cost;
        const action = maxed
          ? `<span class="sect-owned">Max rank</span>`
          : `<button class="btn" data-drill="${id}" ${can ? "" : "disabled"}>${cost} coins</button>`;
        return `<div class="yard-row"><div class="yard-body"><div class="yard-name">${M.TECH[id].name}</div>
          <div class="small muted">rank ${v.rank}/3 · ${maxed ? "mastered" : `${uses}/4 to next rank`}</div></div>${action}</div>`;
      }).join("")}</div>`;
    yard.querySelectorAll("[data-drill]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.trainMovement(b.dataset.drill);
      toast(res.ok ? `${res.name}: +${res.gain} mastery${res.rankUp ? ` — rank ${res.rank}` : ""}.` : res.msg);
    }));
    panel.appendChild(yard);
  }

  /* Standing and the trial are the two things a player checks first. */
  function homeRecord(panel, s) {
    const face = s.face || 0;
    const rank = M.engine.faceRank();
    const nextRank = M.FACE_RANKS.find(r => r.at > face);
    panel.innerHTML = `
      <div class="section-head">
        <div><div class="sub">Your standing</div><div class="section-title">${rank.name}</div></div>
        <span class="rank-pill gold">Face ${face}</span>
      </div>
      <div class="pbar flow face-bar"><i style="width:${face}%;background:linear-gradient(90deg,#c9a24a,#f2d98c)"></i></div>
      <div class="small muted face-note">${rank.discount}% manual discount · +${rank.purse}% duel purse${nextRank ? ` · next rank at ${nextRank.at}` : " · the forest knows your name"}</div>
      <div class="rec-grid">
        <div class="rec"><span>Coins</span><b class="gold">${s.coins || 0}</b></div>
        <div class="rec"><span>Trial</span><b>${Math.min(s.unlocked || 1, M.RIVALS.length)} / ${M.RIVALS.length}</b></div>
        <div class="rec"><span>Ladder</span><b>#${(s.ladderRank || 0) + 1}</b></div>
        <div class="rec"><span>Wins</span><b>${s.wins || 0}</b></div>
        <div class="rec"><span>Losses</span><b>${s.losses || 0}</b></div>
        <div class="rec"><span>Arts</span><b>${s.learned.length}</b></div>
      </div>`;
  }

  function homeTrial(panel, s) {
    const total = M.RIVALS.length;
    const cur = Math.min(Math.max(0, (s.unlocked || 1) - 1), total - 1);
    const foe = M.RIVALS[cur];
    const again = (s.unlocked || 1) > total;
    panel.innerHTML = `
      <div class="section-head">
        <div><div class="sub">The trial</div><div class="section-title">Stage ${cur + 1} of ${total}</div></div>
        <span class="rank-pill">${cur} felled</span>
      </div>
      <div class="trial-feature">
        <div class="feature-portrait">${M.avatarSVG(foe.avatar, { size: 72 })}</div>
        <div class="feature-body">
          <div class="feature-name">${foe.name}</div>
          <div class="small muted">${foe.title} · HP ${foe.hp} · Qi ${foe.qi} · ${foe.techs.length} arts</div>
          <div class="small muted feature-intro">${foe.intro}</div>
        </div>
        <button class="btn primary feature-go" id="trialBegin">${again ? "Duel Again" : "Begin Duel"}</button>
      </div>
      <div class="stage-strip" id="stageStrip"></div>
      <div class="small muted stage-hint">Each win unlocks the next stage and grants a draft, face, training sessions and coins.</div>`;
    panel.querySelector("#trialBegin").addEventListener("click", () => openStance(foe, st => M.engine.begin(cur, st)));
    const strip = panel.querySelector("#stageStrip");
    M.RIVALS.forEach((r, i) => {
      const unlocked = i < (s.unlocked || 1);
      const tile = el("button", "stage-tile" + (i === cur ? " cur" : "") + (unlocked ? "" : " locked") + (i < cur ? " done" : ""));
      tile.innerHTML = unlocked
        ? `${M.avatarSVG(r.avatar, { size: 34 })}<span class="tile-no">${i + 1}</span>`
        : `<span class="tile-veil">?</span><span class="tile-no">${i + 1}</span>`;
      tile.title = unlocked ? `${r.name} — ${r.title}` : "Sealed gate";
      tile.disabled = !unlocked;
      if (unlocked) tile.addEventListener("click", () => openStance(r, st => M.engine.begin(i, st)));
      strip.appendChild(tile);
    });
  }

  function homeRumor(panel, s) {
    const r = s.rumor ? M.engine.rumorById(s.rumor.id) : null;
    const meta = s.rumor ? M.RIVALS[s.rumor.stage] : null;
    if (!r || !meta) return;
    const card = el("div", "token-card rumor-card");
    card.innerHTML = `
      <div>
        <div class="sub">A rumor on the road</div>
        <div class="bt-title">${r.name}</div>
        <div class="small muted">${r.text} It holds for <b>stage ${s.rumor.stage + 1}</b> — ${meta.name}.</div>
      </div>
      <span class="rank-pill">one duel</span>`;
    panel.appendChild(card);
  }

  function homeGrudge(panel, s) {
    if (!s.nemesis) return;
    const meta = M.RIVALS[s.nemesis.stage];
    const rival = M.engine.nemesisRival();
    if (!meta || !rival) return;
    const purse = M.NEMESIS.purse + M.NEMESIS.pursePerStage * s.nemesis.stage;
    const hard = Math.round(M.NEMESIS.perBoost * (s.nemesis.boosts || 0) * 100);
    const card = el("div", "token-card grudge-card");
    card.innerHTML = `
      <div>
        <div class="sub">A grudge remains</div>
        <div class="bt-title">${meta.name} · ${meta.title}</div>
        <div class="small muted">This rival left you on the floor at stage ${s.nemesis.stage + 1}.${hard ? ` They have hardened ${hard}% since.` : ""} A win settles it for ${purse} coins, ${M.NEMESIS.face} face and one training session.</div>
      </div>
      <button class="btn gold" id="grudgeBtn">Answer the Grudge</button>`;
    card.querySelector("#grudgeBtn").addEventListener("click", () => openStance(rival, st => M.engine.beginNemesis(st)));
    panel.appendChild(card);
  }

  function homeSect(panel, s) {
    const sect = s.sect ? M.SECTS[s.sect] : null;
    const sectCard = el("div", "sect-card");
    if (!sect) {
      sectCard.innerHTML = `
        <div class="sub">Choose a sect</div>
        <div class="small muted">A sect is a permanent path. Joining grants its opening art and one lesson point; every victory earns another.</div>
        <div class="sect-grid">${Object.keys(M.SECTS).map(id => {
          const st = M.SECTS[id];
          return `<button class="sect-opt" data-sect="${id}">
            <span class="sect-icon">${st.icon}</span>
            <span class="sect-name">${st.name}</span>
            <span class="sect-blurb">${st.blurb}</span>
            <span class="sect-starter">Opening art: ${M.TECH[st.starter].name}</span>
          </button>`;
        }).join("")}</div>`;
      sectCard.querySelectorAll("[data-sect]").forEach(b => b.addEventListener("click", () => {
        const id = b.dataset.sect;
        if (!confirm(`Join the ${M.SECTS[id].name}? Your sect choice is permanent.`)) return;
        const res = M.engine.joinSect(id);
        toast(res.ok ? `You join the ${M.SECTS[id].name}.` : res.msg);
      }));
    } else {
      const owned = s.sectNodes || [];
      sectCard.innerHTML = `
        <div class="sect-head"><span class="sub">${sect.icon} ${sect.name}</span><span class="small muted">${s.sectPoints || 0} lesson point${(s.sectPoints || 0) === 1 ? "" : "s"}</span></div>
        <div class="small muted">${sect.blurb}</div>
        <div class="sect-nodes">${sect.nodes.map((n, i) => {
          const has = owned.includes(n.id);
          const prev = i === 0 || owned.includes(sect.nodes[i - 1].id);
          const avail = !has && prev && (s.sectPoints || 0) > 0;
          const action = has
            ? `<span class="sect-owned">Learned</span>`
            : `<button class="btn" data-node="${n.id}" ${avail ? "" : "disabled"}>${prev ? "1 point" : "Locked"}</button>`;
          return `<div class="sect-node${has ? " owned" : ""}"><div class="sect-node-body"><div class="sect-node-name">${n.name}</div><div class="small muted">${n.desc}</div></div>${action}</div>`;
        }).join("")}</div>
        ${sectStyleHtml(sect, s, owned)}`;
      sectCard.querySelectorAll("[data-node]").forEach(b => b.addEventListener("click", () => {
        const res = M.engine.buySectNode(b.dataset.node);
        toast(res.ok ? `Learned ${res.node.name}.` : res.msg);
      }));
      const masterBtn = sectCard.querySelector("[data-master]");
      if (masterBtn) masterBtn.addEventListener("click", () => {
        openStance(M.engine.masterRival(s.sect), st => {
          const res = M.engine.beginMaster(st);
          if (res && res.ok === false) toast(res.msg);
        });
      });
    }
    panel.appendChild(sectCard);
  }

  /* The style branch sits behind the master trial: four lessons, then the master. */
  function sectStyleHtml(sect, s, owned) {
    if (!sect.style) return "";
    const style = sect.style;
    const baseDone = sect.nodes.every(n => owned.includes(n.id));
    const beaten = M.engine.masterBeaten(s.sect);
    const nodes = style.nodes.map((n, i) => {
      const has = owned.includes(n.id);
      const prev = i === 0 || owned.includes(style.nodes[i - 1].id);
      const avail = beaten && baseDone && prev && !has && (s.sectPoints || 0) > 0;
      const action = has
        ? `<span class="sect-owned">Learned</span>`
        : `<button class="btn" data-node="${n.id}" ${avail ? "" : "disabled"}>${beaten && baseDone && prev ? "1 point" : "Locked"}</button>`;
      return `<div class="sect-node${has ? " owned" : ""}"><div class="sect-node-body"><div class="sect-node-name">${n.name}</div><div class="small muted">${n.desc}</div></div>${action}</div>`;
    }).join("");
    return `
      <div class="style-block">
        <div class="sect-head"><span class="sub">Style · ${style.name}</span>
          <span class="small muted">${beaten ? "open" : baseDone ? "master trial ready" : "four lessons first"}</span></div>
        <div class="small muted">${style.desc}</div>
        ${beaten
          ? `<div class="sect-nodes">${nodes}</div>`
          : baseDone
            ? `<div class="style-gate"><button class="btn gold" data-master="1">Face ${sect.master.name}</button><span class="small muted">Win the trial to open the branch.</span></div>`
            : ""}
      </div>`;
  }

  function homeMeridians(panel, s) {
    const open = s.meridians || [];
    const nodes = M.MERIDIAN.nodes;
    const insight = s.insight || 0;
    const dev = Math.max(0, Math.min(M.DEVIATION.max, s.deviation || 0));
    const card = el("div", "sect-card meridian-card");
    const devRow = dev > 0
      ? `<div class="meridian-deviation">
          <div class="small"><b>Qi deviation ×${dev}</b> — max Qi −${Math.round(M.DEVIATION.qiCut * 100 * dev)}% · damage −${Math.round(M.DEVIATION.dmgCut * 100 * dev)}% until it settles.</div>
          <button class="btn" data-settle ${(s.drills || 0) >= M.DEVIATION.settleDrills ? "" : "disabled"}>Settle the Breath · ${M.DEVIATION.settleDrills} session</button>
        </div>`
      : "";
    card.innerHTML = `
      <div class="sect-head"><span class="sub">Meridians · insight</span><span class="small muted">${insight} insight · ${open.length} / ${nodes.length} open</span></div>
      <div class="small muted">Insight is what a failed tribulation leaves behind: ${M.INSIGHT.perFail} point for each of your first ${M.INSIGHT.failCap} failures at a gate, and ${M.INSIGHT.perRealm} for every realm you enter. Spend ${M.MERIDIAN.cost} to open the next meridian in the chain. ${open.length >= M.MERIDIAN.overdrawAfter ? "Three are open, so you may <b>overdraw</b> qi in a duel." : `Open ${M.MERIDIAN.overdrawAfter} to overdraw qi in a duel.`}</div>
      ${devRow}
      <div class="sect-nodes meridian-grid">${nodes.map((n, i) => {
        const has = open.includes(n.id);
        const prev = i === 0 || open.includes(nodes[i - 1].id);
        const avail = !has && prev && insight >= M.MERIDIAN.cost;
        const action = has
          ? `<span class="sect-owned">Open</span>`
          : `<button class="btn" data-meridian="${n.id}" ${avail ? "" : "disabled"}>${prev ? `${M.MERIDIAN.cost} insight` : "Locked"}</button>`;
        return `<div class="sect-node${has ? " owned" : ""}"><div class="sect-node-body"><div class="sect-node-name">${i + 1}. ${n.name}</div><div class="small muted">${n.desc}</div></div>${action}</div>`;
      }).join("")}</div>`;
    card.querySelectorAll("[data-meridian]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.openMeridian(b.dataset.meridian);
      toast(res.ok ? `${res.node.name} opens.` : res.msg);
    }));
    const settle = card.querySelector("[data-settle]");
    if (settle) settle.addEventListener("click", () => {
      const res = M.engine.settleBreath();
      toast(res.ok ? (res.left ? `One deviation settles — ${res.left} remain.` : "Your qi flows clean again.") : res.msg);
    });
    panel.appendChild(card);
  }

  function homeAlchemy(panel, s) {
    const herbs = s.herbs || 0;
    const card = el("div", "yard-card");
    card.innerHTML = `
      <div class="yard-head"><span class="sub">Alchemy · pills</span><span class="small muted">${herbs} herbs · ${s.coins || 0} coins</span></div>
      <div class="small muted">A pill is a permanent gain: brew it once and the effect stays. Spirit herbs drop from ${Math.round(M.HERB.dropChance * 100)}% of wins, and the herb basket sells one for ${M.HERB.price} coins.</div>
      <div class="yard-list">${M.PILLS.map(p => {
        const taken = M.engine.pillsTaken(p.id);
        const full = taken >= p.max;
        const can = !full && herbs >= p.herbs && (s.coins || 0) >= p.coins;
        return `<div class="yard-row"><div class="yard-body">
            <div class="yard-name">${p.name} <span class="small muted">${taken} / ${p.max}</span></div>
            <div class="small muted">${p.desc} · ${p.coins} coins + ${p.herbs} herbs</div>
          </div><button class="btn" data-pill="${p.id}" ${can ? "" : "disabled"}>${full ? "Full" : "Brew"}</button></div>`;
      }).join("")}</div>
      <div class="style-gate"><button class="btn ghost" id="buyHerb">Buy one herb · ${M.HERB.price} coins</button><span class="small muted">Herbs taste bitter, but they keep.</span></div>`;
    card.querySelectorAll("[data-pill]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.brewPill(b.dataset.pill);
      toast(res.ok ? `${res.name} brewed — ${res.desc}.` : res.msg);
    }));
    card.querySelector("#buyHerb").addEventListener("click", () => {
      const res = M.engine.buyHerb();
      if (!res.ok) toast(res.msg);
    });
    panel.appendChild(card);
  }

  function homeTreasures(panel, s) {
    const owned = M.engine.ownedTreasures();
    const equipped = s.equipped || {};
    const card = el("div", "yard-card treasure-card");
    card.innerHTML = `
      <div class="yard-head"><span class="sub">Treasures · what you wear</span><span class="small muted">${owned.length} / ${M.TREASURES.items.length} found</span></div>
      <div class="small muted">A spirit treasure gives its passive while it is worn. One item fits each slot: weapon, robe and talisman. Each stage that carries one gives it up the first time you win.</div>
      <div class="yard-list">${M.TREASURES.slots.map(slot => {
        const worn = M.engine.treasureById(equipped[slot]);
        const options = owned.filter(it => it.slot === slot);
        const body = worn
          ? `<div class="yard-name" style="color:${M.TREASURES.grades[worn.grade] || "#cfd4e0"}">${worn.name} <span class="small muted">${worn.grade}</span></div><div class="small muted">${worn.desc}</div>`
          : `<div class="yard-name">${M.TREASURES.slotNames[slot]} — empty</div><div class="small muted">${options.length ? "Nothing worn." : "No treasure of this kind yet."}</div>`;
        const picks = options.length
          ? `<div class="treasure-picks">${options.map(it => `<button class="btn ghost" data-wear="${it.id}" ${equipped[slot] === it.id ? "disabled" : ""}>${it.name}</button>`).join("")}</div>`
          : "";
        return `<div class="yard-row"><div class="yard-body">${body}${picks}</div>${worn ? `<button class="btn ghost" data-strip="${slot}">Remove</button>` : ""}</div>`;
      }).join("")}</div>`;
    card.querySelectorAll("[data-wear]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.equipTreasure(b.dataset.wear);
      toast(res.ok ? `${res.item.name} worn.` : res.msg);
    }));
    card.querySelectorAll("[data-strip]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.unequipTreasure(b.dataset.strip);
      if (!res.ok) toast(res.msg);
    }));
    panel.appendChild(card);
  }

  function homeShop(panel, s) {
    const offers = M.engine.manualOffers();
    const rare = (s.face || 0) >= M.MANUAL.rareFace;
    const shop = el("div", "shop-card");
    shop.innerHTML = `
      <div class="shop-head"><span class="sub">Wandering peddler · manuals</span><span class="small muted">Coins ${s.coins || 0}</span></div>
      <div class="small muted">Scarce copies of arts the draft may never offer you. A bought volume waits unread on your shelf until you read it. Stock changes after every victory.${rare ? "" : ` Tier ${M.MANUAL.rareTier} volumes are only offered to a Respected name (face ${M.MANUAL.rareFace}).`}</div>
      <div class="shop-list">
        ${offers.map(o => {
          const t = M.TECH[o.id];
          const c = M.CATS[t.cat];
          const kind = t.kind === "move" ? "movement art" : t.kind && t.kind !== "attack" ? t.kind : `${t.power} pwr`;
          return `<div class="shop-row">
            <div class="shop-meta"><div class="shop-name" style="color:${c.color}">${c.icon} ${t.name}${o.rare ? ` <span class="badge">RARE</span>` : ""}</div>
            <div class="small muted">tier ${t.tier || 1} · ${kind}</div></div>
            <button class="btn" data-buy="${o.id}" ${(s.coins || 0) < o.price ? "disabled" : ""}>${o.price} coins</button>
          </div>`;
        }).join("") || `<div class="small muted">The peddler's mat is bare — every art within reach is already yours.</div>`}
      </div>`;
    shop.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.buyManual(b.dataset.buy);
      toast(res.ok ? `${res.name} bought — the volume joins your shelf.` : (res.msg || "Not enough coins."));
    }));
    panel.appendChild(shop);
  }

  function homeShelf(panel, s) {
    const shelf = M.engine.manualShelf();
    if (!shelf.length) return;
    const canRead = (s.drills || 0) >= M.MANUAL.readDrills;
    const card = el("div", "yard-card library-card");
    card.innerHTML = `
      <div class="yard-head"><span class="sub">Bookshelf · unread volumes</span><span class="small muted">${s.drills || 0} training sessions</span></div>
      <div class="small muted">A bought manual stays unread until you open it. Reading a volume spends ${M.MANUAL.readDrills} training session and teaches the art for good.</div>
      <div class="yard-list">${shelf.map(id => {
        const t = M.TECH[id];
        const c = M.CATS[t.cat];
        const kind = t.kind === "move" ? "movement art" : t.kind && t.kind !== "attack" ? t.kind : `${t.power} pwr`;
        return `<div class="yard-row"><div class="yard-body"><div class="yard-name" style="color:${c.color}">${c.icon} ${t.name} <span class="small muted">tier ${t.tier || 1} · ${kind}</span></div>
          <div class="small muted">unread volume · ${M.MANUAL.readDrills} session to read</div></div>
          <button class="btn" data-read="${id}" ${canRead ? "" : "disabled"}>Read</button></div>`;
      }).join("")}</div>`;
    card.querySelectorAll("[data-read]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.readManual(b.dataset.read);
      toast(res.ok ? `You read ${res.name} — the art is yours.` : res.msg);
    }));
    panel.appendChild(card);
  }

  function homeLibrary(panel, s) {
    const libraryIds = s.learned.filter(id => M.TECH[id] && M.TECH[id].kind !== "move" && !M.TECH[id].ult);
    const library = el("div", "yard-card library-card");
    library.innerHTML = `
      <div class="yard-head"><span class="sub">Library · study manuals</span><span class="small muted">${s.coins || 0} coins</span></div>
      <div class="small muted">Study an art you own to build proficiency without a duel: +${M.STUDY.gain} per session. Higher tiers cost more, and every 10 proficiency raises the price. At 40 and 80 proficiency its cooldown falls.</div>
      <div class="yard-list">${libraryIds.map(id => {
        const t = M.TECH[id];
        const prof = M.engine.techProf(id);
        const maxed = prof >= M.COOLDOWN.max;
        const cost = M.engine.studyCost(id);
        const cd = M.engine.techCooldown(id);
        const cut = prof >= 80 ? "2 turns shorter" : prof >= 40 ? "1 turn shorter" : "full cooldown";
        const action = maxed
          ? `<span class="sect-owned">Mastered</span>`
          : `<button class="btn" data-study="${id}" ${(s.coins || 0) < cost ? "disabled" : ""}>Study · ${cost} coins</button>`;
        return `<div class="yard-row"><div class="yard-body"><div class="yard-name">${t.name} <span class="small muted">tier ${t.tier || 1}</span></div>
          <div class="small muted">CD ${cd} turn${cd === 1 ? "" : "s"} · prof ${prof}/${M.COOLDOWN.max} · ${cut}</div>
          <span class="prof-track" title="Proficiency ${prof}/100"><i style="width:${prof}%"></i></span></div>${action}</div>`;
      }).join("") || `<div class="small muted">No manuals yet — win a draft or buy one from the peddler.</div>`}</div>`;
    library.querySelectorAll("[data-study]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.study(b.dataset.study);
      toast(res.ok ? `${res.name}: +${res.gain} proficiency (${res.prof}/100 · CD ${res.cd}).` : res.msg);
    }));
    panel.appendChild(library);
  }

  function homeFoot(panel, s) {
    const foot = el("div", "home-foot");
    foot.innerHTML = `
      <button class="btn" id="exportBtn">Export Save</button>
      <button class="btn" id="importBtn">Import Save</button>
      <input type="file" id="importFile" accept=".json,application/json" hidden>
      <button class="btn ghost" id="resetBtn">Reset Progress</button>
    `;
    const fileInput = foot.querySelector("#importFile");
    foot.querySelector("#exportBtn").addEventListener("click", () => {
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
      const blob = new Blob([M.engine.exportSave()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `murim-save-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast("Save exported — keep the file somewhere safe.");
    });
    foot.querySelector("#importBtn").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = "";
      if (!file) return;
      file.text().then(text => {
        const res = M.engine.importSave(text);
        toast(res.ok ? "Save imported." : "Import failed: " + res.error);
      });
    });
    foot.querySelector("#resetBtn").addEventListener("click", () => {
      if (confirm("Erase all progress and begin again?")) M.engine.reset();
    });
    panel.appendChild(foot);
  }

  /* ---------- arena: contracts and the bracket ---------- */
  views.arena = function (app) {
    const s = M.engine.save;
    const dash = el("div", "dash");
    const main = el("div", "dash-main");
    const side = el("div", "dash-side");
    dash.appendChild(main);
    dash.appendChild(side);
    app.appendChild(dash);
    const bracket = el("div", "panel compact bracket-panel");
    main.appendChild(bracket);
    bracketPanel(bracket, s);
    const contracts = el("div", "panel compact");
    side.appendChild(contracts);
    contractPanel(contracts, s);
    const note = el("div", "panel compact");
    side.appendChild(note);
    arenaNote(note, s);
  };

  function bracketPanel(panel, s) {
    panel.className = "panel compact bracket-panel";
    const t = M.engine.tournament();
    const purse = Math.round(M.TOURNAMENT.purse * (1 + (M.engine.faceRank().purse || 0) / 100));
    panel.innerHTML = `
      <div class="section-head">
        <div><div class="sub">The arena</div><div class="section-title">Four-fighter bracket</div></div>
        <span class="rank-pill gold">${purse} coins</span>
      </div>
      <div class="small muted">Semi-final, then the final. A loss closes the bracket. Three entrants are drawn from your realm.</div>
      <div id="bracketBody"></div>`;
    const body = panel.querySelector("#bracketBody");

    if (!t) {
      body.innerHTML = `<div class="bracket-empty">
        <button class="btn primary" id="enterBracket">Enter the bracket</button>
        <span class="small muted">The purse pays only if you take both bouts.</span>
      </div>`;
      body.querySelector("#enterBracket").addEventListener("click", () => {
        const res = M.engine.startTournament();
        if (!res.ok) toast(res.msg);
        else M.ui.render();
      });
      return;
    }

    const round = t.round === 1 ? 1 : 0;
    const foe = t.foes[round];
    const rows = [
      { label: "Semi-final", you: round === 0, name: t.foes[0].name, done: round === 1 },
      { label: "Final", you: round === 1, name: t.foes[1].name, done: false }
    ];
    body.innerHTML = `
      <div class="bracket-list">
        ${rows.map(r => `<div class="bracket-row${r.you ? " cur" : ""}${r.done ? " done" : ""}">
          <span class="bracket-round">${r.label}</span>
          <span class="bracket-name">You <em>vs</em> ${r.name}</span>
          <span class="bracket-tag">${r.done ? "won" : r.you ? "next" : "waiting"}</span>
        </div>`).join("")}
      </div>
      <div class="bracket-feature">
        <div class="feature-portrait">${M.avatarSVG(foe.avatar, { size: 72 })}</div>
        <div class="feature-body">
          <div class="feature-name">${foe.name}</div>
          <div class="small muted">HP ${foe.hp} · Qi ${foe.qi} · ${foe.techs.length} arts</div>
          <div class="small muted">${foe.intro}</div>
        </div>
        <button class="btn primary feature-go" id="fightBracket">Fight the ${round === 0 ? "semi-final" : "final"}</button>
      </div>
      <div class="bracket-foot">
        <span class="small muted">${round === 0 ? "Win here and the final opens." : `Win here and the ${purse} coins are yours.`}</span>
        <button class="btn ghost" id="dropBracket">Withdraw</button>
      </div>`;
    body.querySelector("#fightBracket").addEventListener("click", () => openStance(foe, st => M.engine.beginTournament(st)));
    body.querySelector("#dropBracket").addEventListener("click", () => M.engine.abandonTournament());
  }

  function contractPanel(panel, s) {
    panel.className = "panel compact";
    panel.innerHTML = `
      <div class="section-head">
        <div><div class="sub">Contracts</div><div class="section-title">One rule, one bout</div></div>
        <span class="rank-pill">${M.CONTRACTS.length} open</span>
      </div>
      <div class="contract-list" id="contractList"></div>`;
    const list = panel.querySelector("#contractList");
    M.CONTRACTS.forEach(c => {
      const row = el("div", "contract-row");
      row.innerHTML = `
        <div class="contract-body">
          <div class="contract-name">${c.name}</div>
          <div class="small muted">${c.desc}</div>
          <div class="contract-pay"><span class="gold">${c.coins} coins</span> · ${c.xp} XP · face +${c.face}${s.sect ? " · 1 sect point" : ""}</div>
        </div>
        <button class="btn" data-contract="${c.id}">Accept</button>`;
      row.querySelector("[data-contract]").addEventListener("click", () => {
        openStance(M.engine.contractRival(c.id), st => M.engine.beginContract(c.id, st));
      });
      list.appendChild(row);
    });
  }

  function arenaNote(panel, s) {
    panel.className = "panel compact";
    panel.innerHTML = `
      <div class="sub">How the arena pays</div>
      <div class="small muted" style="margin-top:6px;line-height:1.5">Contracts pay coins, XP, face and a sect point when the rule holds. The bracket pays its purse only at the final. Both draw their fighters from your own realm, so they stay a fair bet beside the trial and the ladder.</div>`;
  }

  /* ---------- ladder ---------- */
  views.ladder = function (app) {
    const s = M.engine.save;
    const rank = s.ladderRank || 0;
    const step = M.engine.ladderStep(rank);
    const atCap = step >= M.LADDER.capRank;
    const panel = el("div", "panel ladder-panel");
    const head = el("div", "ladder-head");
    head.innerHTML = `
      <div>
        <div class="sub">Ranking ladder</div>
        <div class="hero-name">Rank ${rank + 1}</div>
        <div class="small muted">${rank ? `${rank} challenger${rank === 1 ? "" : "s"} put down. ` : ""}Every win promotes you one rank. Challengers are generated to match your realm, and their arts sharpen as you climb to <b>rank ${M.LADDER.capRank + 1}</b> — the last rank that changes the fight.</div>
      </div>
      <div class="small muted ladder-purse">Next purse ${M.LADDER.purse + M.LADDER.pursePerRank * step} coins · ${M.LADDER.xp + M.LADDER.xpPerRank * step} XP${atCap ? " · at the ceiling" : ""}</div>
    `;
    panel.appendChild(head);
    panel.appendChild(el("div", "divider"));

    const board = el("div", "ladder-board");
    for (let i = 0; i < M.LADDER.preview; i++) {
      const r = M.engine.ladderRival(rank + i);
      const current = i === 0;
      const row = el("div", "ladder-row" + (current ? " next" : " locked"));
      row.innerHTML = `
        <div class="ladder-rank">#${r.rank + 1}</div>
        <div class="portrait small-portrait">${M.avatarSVG(r.avatar, { size: 64 })}</div>
        <div class="ladder-body">
          <div class="name">${r.name}</div>
          <div class="small muted">${r.title} · HP ${r.hp} · Qi ${r.qi} · ${r.techs.length} arts</div>
          <div class="small muted">${current ? r.intro : "Locked until the rank above falls."}</div>
        </div>
        ${current
          ? `<button class="btn primary" data-ladder="${r.rank}">Challenge</button>`
          : `<span class="sect-owned">Locked</span>`}
      `;
      if (current) {
        row.querySelector("[data-ladder]").addEventListener("click", () => openStance(r, st => M.engine.beginLadder(st)));
      }
      board.appendChild(row);
    }
    panel.appendChild(board);

    const foot = el("div", "small muted", `The board keeps no history: only your rank persists, and the challenger for that rank is always the same. Past rank ${M.LADDER.capRank + 1} the board stops sharpening: the fight and the purse are the same at every rank, so wins raise your standing, not your income. Win duels in the trial for drafts, sect points and fuller rewards.`);
    foot.style.marginTop = "12px";
    panel.appendChild(foot);
    app.appendChild(panel);
  };

  /* ---------- overlays opened from home ---------- */
  function openStance(r, begin) {
    const root = document.querySelector("#overlayRoot");
    root.innerHTML = "";
    const overlay = el("div", "overlay");
    const card = el("div", "panel stance-card");
    card.innerHTML = `
      <div class="sub">Challenge</div>
      <div class="stance-head">
        <div class="stance-avatar">${M.avatarSVG(r.avatar, { size: 88 })}</div>
        <div>
          <div class="stance-vs">${r.name}</div>
          <div class="small muted">${r.title} · HP ${r.hp} · Qi ${r.qi}</div>
          <div class="small muted">${r.intro}</div>
        </div>
      </div>
      <div class="divider"></div>
      <div class="sub">Choose your stance</div>
      <div class="stances" id="stanceOpts"></div>
    `;
    overlay.appendChild(card);
    root.appendChild(overlay);
    const opts = card.querySelector("#stanceOpts");
    Object.keys(M.STANCES).forEach(id => {
      const st = M.STANCES[id];
      const b = el("button", "stance-opt");
      b.innerHTML = `<span class="stance-icon">${st.icon}</span><span class="stance-name">${st.name}</span><span class="stance-desc">${st.desc}</span>`;
      b.addEventListener("click", () => {
        root.innerHTML = "";
        begin(id);
      });
      opts.appendChild(b);
    });
  }

  function openCustomize() {
    const a = M.engine.avatar();
    const root = document.querySelector("#overlayRoot");
    const overlay = el("div", "overlay");
    const card = el("div", "panel customize");
    card.innerHTML = `
      <div class="sub">Your avatar</div>
      <div class="cust-preview" id="custPreview">${M.avatarSVG(a, { size: 140 })}</div>
      <div class="cust-row" data-key="skin"><span>Skin</span><div class="swatches">${M.AVATAR_COLORS.skin.map(c => `<button class="sw" style="background:${c}" data-val="${c}"></button>`).join("")}</div></div>
      <div class="cust-row" data-key="robe"><span>Robe</span><div class="swatches">${M.AVATAR_COLORS.robe.map(c => `<button class="sw" style="background:${c}" data-val="${c}"></button>`).join("")}</div></div>
      <div class="cust-row" data-key="hair"><span>Hair</span><div class="swatches">${M.AVATAR_COLORS.hair.map(c => `<button class="sw" style="background:${c}" data-val="${c}"></button>`).join("")}</div></div>
      <div class="cust-row" data-key="style"><span>Style</span>
        <select id="custStyle">${["topknot", "long", "braid", "wild", "bald", "hood"].map(st => `<option ${a.style === st ? "selected" : ""}>${st}</option>`).join("")}</select>
      </div>
      <div class="cust-row" data-key="accessory"><span>Band</span>
        <select id="custAcc">${["none", "headband", "hat"].map(st => `<option ${a.accessory === st ? "selected" : ""}>${st}</option>`).join("")}</select>
      </div>
      <div class="divider"></div>
      <div class="row" style="justify-content:flex-end">
        <button class="btn" id="custClose">Close</button>
      </div>
    `;
    overlay.appendChild(card);
    root.appendChild(overlay);

    const draft = Object.assign({}, a);
    card.querySelectorAll(".sw").forEach(sw => {
      sw.addEventListener("click", () => {
        const key = sw.closest(".cust-row").dataset.key;
        draft[key] = sw.dataset.val;
        card.querySelector("#custPreview").innerHTML = M.avatarSVG(draft, { size: 140 });
      });
    });
    card.querySelector("#custStyle").addEventListener("change", e => {
      draft.style = e.target.value;
      card.querySelector("#custPreview").innerHTML = M.avatarSVG(draft, { size: 140 });
    });
    card.querySelector("#custAcc").addEventListener("change", e => {
      draft.accessory = e.target.value;
      card.querySelector("#custPreview").innerHTML = M.avatarSVG(draft, { size: 140 });
    });
    card.querySelector("#custClose").addEventListener("click", () => {
      M.engine.save.avatar = draft;
      M.engine.persist();
      overlay.remove();
      M.ui.render();
    });
  }
})();
