/* Rendering and input wiring. */
window.M = window.M || {};
(function () {
  "use strict";
  const M = window.M;
  const ui = M.ui = {};
  let timer = null;

  const $ = sel => document.querySelector(sel);

  function el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function toast(msg) {
    const root = $("#toastRoot");
    root.innerHTML = "";
    const t = el("div", "toast", msg);
    root.appendChild(t);
    setTimeout(() => { if (t.parentNode) t.remove(); }, 2600);
  }
  ui.toast = toast;

  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function renderStats() {
    const s = M.engine.save;
    $("#stats").innerHTML = `
      <div class="chip">Realm<b>${M.realmAt(s.realmLevel).name}</b></div>
      <div class="chip">Wins<b>${s.wins}</b></div>
      <div class="chip">Losses<b>${s.losses}</b></div>
      <div class="chip">Techniques<b>${s.learned.length}</b></div>
      <div class="chip">Coins<b>${s.coins || 0}</b></div>
      <div class="chip">Face<b>${s.face || 0} · ${M.engine.faceRank().name}</b></div>
      <div class="chip">Trial<b>${Math.min(s.unlocked, M.RIVALS.length)} / ${M.RIVALS.length}</b></div>
    `;
  }

  ui.render = function () {
    stopTimer();
    renderStats();
    const app = $("#app");
    app.innerHTML = "";
    if (M.engine.duel) renderDuel(app);
    else renderHome(app);
  };

  /* ---------- home ---------- */
  function renderHome(app) {
    const s = M.engine.save;
    const panel = el("div", "panel home-panel");

    const realm = M.realmAt(s.realmLevel);
    const need = M.xpNeeded(s.realmLevel);
    const maxed = s.realmLevel >= M.MAX_LEVEL;
    const xpPct = maxed ? 100 : Math.min(100, s.xp / need * 100);
    const hero = el("div", "hero");
    hero.innerHTML = `
      <div class="hero-portrait">${M.avatarSVG(M.engine.avatar(), { size: 116 })}</div>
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
    panel.appendChild(el("div", "divider"));

    if(M.engine.canBreakthrough()){
      const next = M.realmAt(s.realmLevel + 1);
      const fails = s.majorFails || 0;
      const bt = el("div", "breakthrough");
      bt.innerHTML = `
        <div>
          <div class="sub">Major breakthrough ready</div>
          <div class="bt-title">${next.majorName} · ${next.minorName}</div>
          <div class="small muted">All minor stages complete. Face your inner demon to enter ${next.majorName}.${fails ? ` Past attempts: ${fails} — demon ${Math.min(48, fails * 8)}% weaker, +${Math.min(50, fails * 10)}% insight.` : ""}</div>
        </div>
        <button class="btn gold" id="btBtn">Face the Tribulation</button>
      `;
      bt.querySelector("#btBtn").addEventListener("click", () => M.engine.beginBreakthrough());
      panel.appendChild(bt);
    }

    if((s.tokens || 0) > 0){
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
        if(!res.ok) toast(res.msg);
      });
      panel.appendChild(tk);
    }

    const moves = s.learned.filter(id => M.TECH[id] && M.TECH[id].kind === "move");
    if (moves.length) {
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

    const yardMoves = s.learned.filter(id => M.TECH[id] && M.TECH[id].kind === "move");
    if (yardMoves.length) {
      const trainBonus = M.engine.sectBonuses().moveTrain || 0;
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

    const face = s.face || 0;
    const faceRank = M.engine.faceRank();
    const nextRank = M.FACE_RANKS.find(r => r.at > face);
    const faceCard = el("div", "face-card");
    faceCard.innerHTML = `
      <div class="face-head"><span class="sub">Face · ${faceRank.name}</span><span class="small muted">${face} / ${M.FACE.max}</span></div>
      <div class="pbar flow face-bar"><i style="width:${face}%;background:linear-gradient(90deg,#c9a24a,#f2d98c)"></i></div>
      <div class="small muted">${faceRank.discount}% manual discount · +${faceRank.purse}% duel purse${nextRank ? ` · next rank at ${nextRank.at}` : " · the forest knows your name"}</div>`;
    panel.appendChild(faceCard);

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
        }).join("")}</div>`;
      sectCard.querySelectorAll("[data-node]").forEach(b => b.addEventListener("click", () => {
        const res = M.engine.buySectNode(b.dataset.node);
        toast(res.ok ? `Learned ${res.node.name}.` : res.msg);
      }));
    }
    panel.appendChild(sectCard);

    const offers = M.engine.manualOffers();
    const shop = el("div", "shop-card");
    shop.innerHTML = `
      <div class="shop-head"><span class="sub">Wandering peddler · manuals</span><span class="small muted">Coins ${s.coins || 0}</span></div>
      <div class="small muted">Scarce copies of arts the draft may never offer you. Stock changes after every victory.</div>
      <div class="shop-list">
        ${offers.map(o => {
          const t = M.TECH[o.id];
          const c = M.CATS[t.cat];
          const kind = t.kind === "move" ? "movement art" : t.kind && t.kind !== "attack" ? t.kind : `${t.power} pwr`;
          return `<div class="shop-row">
            <div class="shop-meta"><div class="shop-name" style="color:${c.color}">${c.icon} ${t.name}</div>
            <div class="small muted">tier ${t.tier || 1} · ${kind}</div></div>
            <button class="btn" data-buy="${o.id}" ${(s.coins || 0) < o.price ? "disabled" : ""}>${o.price} coins</button>
          </div>`;
        }).join("") || `<div class="small muted">The peddler's mat is bare — every art within reach is already yours.</div>`}
      </div>`;
    shop.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => {
      const res = M.engine.buyManual(b.dataset.buy);
      toast(res.ok ? `Learned ${res.name}.` : (res.msg || "Not enough coins."));
    }));
    panel.appendChild(shop);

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

    const list = el("div", "rivals");
    M.RIVALS.forEach((r, i) => {
      const unlocked = i < s.unlocked;
      const defeated = i < s.unlocked - 1;
      const next = i === s.unlocked - 1;
      const card = el("div", "rival" + (unlocked ? "" : " locked") + (next ? " next" : ""));
      card.innerHTML = `
        <div class="portrait">${unlocked ? M.avatarSVG(r.avatar, { size: 92 }) : `<div class="portrait-veil">?</div>`}</div>
        <div class="rival-body">
          <div class="stage">STAGE ${i + 1}</div>
          <div class="name">${unlocked ? r.name : "Sealed Gate"}</div>
          <div class="title">${unlocked ? r.title : "Defeat the prior foe"}</div>
          <div class="small muted">HP ${unlocked ? r.hp : "—"} · Qi ${unlocked ? r.qi : "—"} · ${unlocked ? r.techs.length : "?"} arts</div>
          ${defeated ? `<div class="badge">DEFEATED</div>` : ""}
          <div class="go">
            <button class="btn ${next ? "primary" : ""}" ${unlocked ? "" : "disabled"} data-rival="${i}">
              ${defeated ? "Duel Again" : next ? "Begin Duel" : "Locked"}
            </button>
          </div>
        </div>
      `;
      const btn = card.querySelector("button");
      if (unlocked) btn.addEventListener("click", () => openStance(i));
      list.appendChild(card);
    });
    panel.appendChild(list);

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
    app.appendChild(panel);

    hero.querySelector("#customizeBtn").addEventListener("click", openCustomize);
  }

  function openStance(index) {
    const r = M.RIVALS[index];
    const root = $("#overlayRoot");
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
      const s = M.STANCES[id];
      const b = el("button", "stance-opt");
      b.innerHTML = `<span class="stance-icon">${s.icon}</span><span class="stance-name">${s.name}</span><span class="stance-desc">${s.desc}</span>`;
      b.addEventListener("click", () => {
        root.innerHTML = "";
        M.engine.begin(index, id);
      });
      opts.appendChild(b);
    });
  }

  function openCustomize() {
    const a = M.engine.avatar();
    const root = $("#overlayRoot");
    const overlay = el("div", "overlay");
    const card = el("div", "panel customize");
    card.innerHTML = `
      <div class="sub">Your avatar</div>
      <div class="cust-preview" id="custPreview">${M.avatarSVG(a, { size: 140 })}</div>
      <div class="cust-row" data-key="skin"><span>Skin</span><div class="swatches">${M.AVATAR_COLORS.skin.map(c => `<button class="sw" style="background:${c}" data-val="${c}"></button>`).join("")}</div></div>
      <div class="cust-row" data-key="robe"><span>Robe</span><div class="swatches">${M.AVATAR_COLORS.robe.map(c => `<button class="sw" style="background:${c}" data-val="${c}"></button>`).join("")}</div></div>
      <div class="cust-row" data-key="hair"><span>Hair</span><div class="swatches">${M.AVATAR_COLORS.hair.map(c => `<button class="sw" style="background:${c}" data-val="${c}"></button>`).join("")}</div></div>
      <div class="cust-row" data-key="style"><span>Style</span>
        <select id="custStyle">${["topknot", "long", "braid", "wild", "bald", "hood"].map(s => `<option ${a.style === s ? "selected" : ""}>${s}</option>`).join("")}</select>
      </div>
      <div class="cust-row" data-key="accessory"><span>Band</span>
        <select id="custAcc">${["none", "headband", "hat"].map(s => `<option ${a.accessory === s ? "selected" : ""}>${s}</option>`).join("")}</select>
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
      ui.render();
    });
  }

  /* ---------- duel ---------- */
  function renderDuel(app) {
    const d = M.engine.duel;
    const meta = d.breakthrough ? { bg: "tribulation" } : (M.RIVALS[d.rivalIndex] || { bg: "pass" });
    const stage = el("div", "battle-stage bg-" + (meta.bg || "pass"));
    if (!d.breakthrough && d.rival.phase > 0) stage.classList.add("enraged");

    stage.innerHTML = `
      <div class="bg-moon"></div>
      <div class="bg-ridge far"></div>
      <div class="bg-ridge near"></div>
      <button class="battle-forfeit" id="forfeitBtn">Forfeit</button>
      <div class="arena">
        <div class="unit foe">
          ${plateHtml(d.rival, "foe")}
          ${spriteHtml(d.rival, "foe", d.lastHit)}
        </div>
        <div class="unit ally">
          ${spriteHtml(d.player, "ally", d.lastHit)}
          ${plateHtml(d.player, "ally")}
        </div>
      </div>
      <div class="battle-hud">
        <div class="hud-log" id="hudLog"></div>
        <div class="hud-menu" id="hudMenu"></div>
      </div>
    `;

    const hudLog = stage.querySelector("#hudLog");
    hudLog.innerHTML = d.log.slice(-30).reverse().map(l => `<p class="${l.cls}">${l.html}</p>`).join("");
    hudLog.scrollTop = 0;

    buildMenu(stage.querySelector("#hudMenu"), d);

    stage.querySelector("#forfeitBtn").addEventListener("click", () => {
      if (confirm("Forfeit this duel? You lose 15% of your coins.")) M.engine.forfeit();
    });

    app.innerHTML = "";
    app.appendChild(stage);

    if (d.phase === "over") showResult(d);
    d.lastHit = null;
  }

  function spriteHtml(f, side, lastHit) {
    const hit = lastHit && lastHit.side === side;
    const hurt = f.hp / f.maxHp < 0.35;
    const down = f.hp <= 0 ? " down" : "";
    const pop = hit
      ? (lastHit.kind === "miss"
          ? `<div class="dmg-pop miss" style="right:auto;left:50%;top:24px">MISS</div>`
          : `<div class="dmg-pop" style="right:auto;left:50%;top:24px">-${lastHit.amount}${lastHit.kind === "counter" ? " <em>counter</em>" : ""}</div>`)
      : "";
    return `<div class="sprite-box ${side}${hit ? " hit" : ""}${down}">
      ${pop}
      <div class="sprite-shadow"></div>
      ${M.avatarSVG(f.avatar, { size: side === "foe" ? 148 : 158, mood: hurt ? "hurt" : "normal" })}
    </div>`;
  }

  function plateHtml(f, side) {
    const hpPct = Math.max(0, f.hp / f.maxHp * 100);
    const qiPct = Math.max(0, f.qi / f.maxQi * 100);
    const stance = M.STANCES[f.stance] || M.STANCES.balanced;
    const realm = side === "ally" && !M.engine.duel.breakthrough ? M.engine.realm().name : "";
    const flowColor = f.lastSchool && M.CATS[f.lastSchool] ? M.CATS[f.lastSchool].color : "#56b8c9";
    const duel = M.engine.duel;
    const meta = side === "foe" && !duel.breakthrough ? M.RIVALS[duel.rivalIndex] : null;
    const totalPhases = meta && meta.phases ? meta.phases.length : 0;
    const phase = f.phase || 0;
    const pips = totalPhases
      ? `<span class="phasepips">${Array.from({ length: totalPhases }, (_, i) => `<i class="${i < phase ? "lit" : ""}"></i>`).join("")}</span>`
      : "";
    return `<div class="plate ${side}-plate">
      <div class="plate-head"><span class="pname">${f.name} ${pips}</span><span class="pstance">${stance.icon}</span></div>
      ${realm ? `<div class="prealm">${realm}</div>` : ""}
      <div class="pbar hp"><i style="width:${hpPct}%"></i></div>
      <div class="pbar qi"><i style="width:${qiPct}%"></i></div>
      <div class="pbar flow"><i style="width:${f.flow}%;background:${flowColor}"></i></div>
      <div class="pnums">HP ${f.hp}/${f.maxHp} · Qi ${f.qi}/${f.maxQi} · Flow ${f.flow}</div>
      <div class="statuses">${statusRow(f)}</div>
    </div>`;
  }

  function buildMenu(menu, d) {
    if (d.phase === "choose" && d.attacker === "player") {
      menu.innerHTML = `<div class="menu-head"><span class="sub">Your turn · strike</span><span class="menu-hint">Qi scales every art</span></div>`;
      menu.appendChild(techniqueGrid(d.player, id => M.engine.playerAttack(id), true));
    } else if (d.phase === "counter" && d.attacker === "rival") {
      const t = M.TECH[d.pending];
      const c = M.CATS[t.cat];
      const school = Object.keys(M.BEATS).find(k => M.BEATS[k] === t.cat);
      const cs = M.CATS[school];
      const ownsCounter = d.player.techs.some(id => M.TECH[id] && (M.TECH[id].kind || "attack") === "attack" && M.TECH[id].cat === school);
      menu.innerHTML = `
        <div class="incoming">
          <div class="inc-top"><span class="sub">Incoming</span><span class="inc-timer"><span id="timerText">${M.engine.COUNTER_SECONDS}</span>s</span></div>
          <div class="inc-name" style="color:${c.color}">${c.icon} ${t.name}</div>
          <div class="inc-sub">${catBadge(t.cat)} · counter with ${counterHint(t.cat)}</div>
          <div class="inc-callout"><b style="color:${cs.color}">${cs.icon} ${cs.name}</b> beats ${c.name}. ${ownsCounter ? "Use a <b>COUNTER</b>-marked art — any other attack takes full damage." : `You hold no ${cs.name} art — Guard or Dodge instead.`}</div>
          <div class="timer"><i id="timerFill"></i></div>
        </div>`;

      const actions = el("div", "defend-actions");
      const guard = el("button", "btn", `🛡 Guard · ${M.GUARD.cost} Qi`);
      guard.disabled = d.player.qi < M.GUARD.cost;
      guard.title = `Take ${Math.round((1 - M.GUARD.mitigate) * 100)}% less damage`;
      guard.addEventListener("click", () => M.engine.playerDefend("guard"));

      const chance = M.engine.dodgeChance(d.player, d.rival);
      const dodge = el("button", "btn", `💨 Dodge · ${chance}% · ${M.DODGE.cost} Qi`);
      dodge.disabled = d.player.qi < M.DODGE.cost;
      dodge.title = "Evade entirely; a failed dodge takes extra damage";
      dodge.addEventListener("click", () => M.engine.playerDefend("dodge"));

      actions.appendChild(guard);
      actions.appendChild(dodge);
      menu.appendChild(actions);
      menu.appendChild(techniqueGrid(d.player, id => M.engine.playerCounter(id), false, t.cat));
      startTimer();
    } else if (d.phase === "counter") {
      menu.innerHTML = `<div class="menu-wait">Your rival studies your move…</div>`;
    } else {
      menu.innerHTML = `<div class="menu-wait">…</div>`;
    }
  }

  function counterHint(cat) {
    const school = Object.keys(M.BEATS).find(k => M.BEATS[k] === cat) || cat;
    const b = M.CATS[school];
    return `<b style="color:${b.color}">${b.icon} ${b.name}</b>`;
  }

  function catBadge(cat) {
    const c = M.CATS[cat];
    return `<span class="dot" style="background:${c.color}"></span> ${c.icon} ${c.name}`;
  }

  function statusRow(f) {
    const items = [];
    if (f.guard > 0) items.push(`<span class="status guard">Guard</span>`);
    if (f.focus > 0) items.push(`<span class="status focus">Focus</span>`);
    if (f.bleed > 0) items.push(`<span class="status bleed">Bleed ${f.bleed}</span>`);
    if (f.burn > 0) items.push(`<span class="status burn">Burn ${f.burn}</span>`);
    if (f.weaken > 0) items.push(`<span class="status weaken">Weakened ${f.weaken}</span>`);
    return items.join("");
  }

  function fighterCard(f, side, active, lastHit) {
    const hit = lastHit && lastHit.side === side;
    const hurt = f.hp / f.maxHp < 0.35;
    const card = el("div", "fighter grow" + (active ? " active" : "") + (hit ? " got-hit" : ""));
    const hpPct = Math.max(0, f.hp / f.maxHp * 100);
    const qiPct = Math.max(0, f.qi / f.maxQi * 100);
    const stance = M.STANCES[f.stance] || M.STANCES.balanced;
          const pop = hit
      ? (lastHit.kind === "miss"
          ? `<div class="dmg-pop miss">MISS</div>`
          : `<div class="dmg-pop ${lastHit.kind}">-${lastHit.amount}${lastHit.kind === "counter" ? " <em>counter</em>" : ""}</div>`)
      : "";
    card.innerHTML = `
      ${pop}
      <div class="fhead">
        <div class="portrait small-portrait">${M.avatarSVG(f.avatar, { size: 62, mood: hurt ? "hurt" : "normal" })}</div>
        <div class="fmeta">
          <div class="fname">${f.name}</div>
          <div class="fsub">${side === "player" ? "Challenger" : "Rival"}</div>
          <div class="statuses"><span class="status stance-chip">${stance.icon} ${stance.name}</span>${statusRow(f)}</div>
        </div>
        ${active ? `<div class="badge acting">ACTING</div>` : ""}
      </div>
      <div class="barlabel"><span>HP</span><span>${f.hp} / ${f.maxHp}</span></div>
      <div class="bar hp"><i style="width:${hpPct}%"></i></div>
      <div class="barlabel"><span>Qi</span><span>${f.qi} / ${f.maxQi}</span></div>
      <div class="bar qi"><i style="width:${qiPct}%"></i></div>
      <div class="barlabel"><span>Flow</span><span>${f.flow} / 100${f.flow >= 100 ? " · READY" : ""}</span></div>
      <div class="bar flow"><i style="width:${f.flow}%;background:linear-gradient(90deg,#2f6e8e,${f.lastSchool && M.CATS[f.lastSchool] ? M.CATS[f.lastSchool].color : "#56b8c9"})"></i></div>
    `;
    return card;
  }

  const FX_LABEL = { bleed: "bleed", burn: "burn", weaken: "weaken", drain: "drain", guardBreak: "pierces guard" };

  function fxLabel(fx) { return FX_LABEL[fx] || fx; }

  function techniqueGrid(fighter, onPick, showUltimate, counterCat) {
    const grid = el("div", "techniques");
    const counterSchool = counterCat ? Object.keys(M.BEATS).find(k => M.BEATS[k] === counterCat) : null;

    if(showUltimate && fighter.flow >= 100){
      const cats = Array.from(new Set(fighter.techs.map(id => M.TECH[id].cat).filter(c => c && c !== "inner")));
      cats.forEach(cat => {
        const uid = M.ULT_BY_CAT[cat];
        if(!uid) return;
        const t = M.TECH[uid];
        const c = M.CATS[cat];
        const b = el("button", "tech ult");
        const cdLeft = M.engine.techCdLeft(fighter, uid);
        b.disabled = fighter.qi < t.cost || cdLeft > 0;
        if (cdLeft > 0) b.classList.add("cooling");
        b.innerHTML = `
          <span class="tname" style="color:${c.color}">${c.icon} ${t.name} <span class="ult-tag">ULTIMATE</span> <span class="cd-chip${cdLeft ? " hot" : ""}">${cdLeft ? `CD ${cdLeft}` : `CD ${M.engine.techCooldownFor(fighter, uid)}`}</span></span>
          <span class="tmeta">${c.name} · ${t.cost} Qi · ${t.power} pwr</span>
        `;
        b.addEventListener("click", () => onPick(uid));
        grid.appendChild(b);
      });
    }

    const ids = fighter.techs.filter(id => M.TECH[id] && M.TECH[id].kind !== "move");
    if (counterCat) {
      const weight = id => {
        const v = M.engine.techniqueView(id);
        if (v.kind !== "attack") return 2;
        return M.BEATS[v.cat] === counterCat ? 0 : 1;
      };
      ids.sort((a, b) => weight(a) - weight(b));
    }

    ids.forEach(id => {
      const v = M.engine.techniqueView(id);
      const support = v.kind !== "attack";
      const c = M.CATS[v.cat];
      const isCounter = !!counterSchool && !support && v.cat === counterSchool;
      const cdLeft = M.engine.techCdLeft(fighter, id);
      const cdFor = M.engine.techCooldownFor(fighter, id);
      const isPlayer = !!(M.engine.duel && fighter === M.engine.duel.player);
      const b = el("button", "tech" + (support ? " support-tech" : "") + (isCounter ? " counter-option" : "") + (counterCat && !support && !isCounter ? " no-counter" : "") + (cdLeft > 0 ? " cooling" : ""));
      b.disabled = fighter.qi < v.cost || cdLeft > 0;
      const titleBits = [];
      if (counterCat) titleBits.push(isCounter ? `Counter — reduces incoming ${M.CATS[counterCat].name} damage to 35%` : support ? "Support art — does not counter" : "Does not counter this incoming art — full damage");
      titleBits.push(`Cooldown ${cdFor} turns · proficiency ${isPlayer ? v.prof : 0}/100 — 1 turn shorter at 40, 2 at 80`);
      b.title = titleBits.join(" · ");

      let meta;
      if (support) {
        const bits = [];
        if (v.recover) bits.push(`+${v.recover} Qi`);
        if (v.heal) bits.push(`+${v.heal} HP`);
        if (v.kind === "guard") bits.push("guard");
        if (v.kind === "focus") bits.push("empower");
        meta = `<span class="kind">${v.kind}</span> <span>· ${v.cost} Qi · ${bits.join(" · ")}</span>`;
      } else {
        meta = `${catBadge(v.cat)} <span>· ${v.cost} Qi · ${v.power} pwr</span>${v.effect ? ` <span class="fx">${fxLabel(v.effect)}</span>` : ""}`;
      }

      b.innerHTML = `
        <span class="tname" style="color:${c.color}">${c.icon} ${v.name}${v.rank ? ` <span class="rank">+${v.rank}</span>` : ""}${isCounter ? ` <span class="counter-tag">COUNTER</span>` : ""} <span class="cd-chip${cdLeft ? " hot" : ""}">${cdLeft ? `CD ${cdLeft}` : `CD ${cdFor}`}</span></span>
        <span class="tmeta">${meta}</span>
        ${isPlayer ? `<span class="prof-track" title="Proficiency ${v.prof}/100"><i style="width:${v.prof}%"></i></span>` : ""}
      `;
      b.addEventListener("click", () => onPick(id));
      grid.appendChild(b);
    });
    const breath = el("button", "tech breath-tech");
    breath.innerHTML = `
      <span class="tname" style="color:#9fe8c9">🌬 Steady Breath</span>
      <span class="tmeta">Recover 22 Qi · no damage</span>`;
    breath.addEventListener("click", () => onPick("__breath"));
    grid.appendChild(breath);
    return grid;
  }

  function logBox(d) {
    const box = el("div", "log");
    box.innerHTML = d.log.slice(-40).reverse().map(l => `<p class="${l.cls}">${l.html}</p>`).join("");
    box.scrollTop = 0;
    return box;
  }

  function startTimer() {
    const d = M.engine.duel;
    d.deadline = Date.now() + M.engine.COUNTER_SECONDS * 1000;
    const fill = document.querySelector("#timerFill");
    const text = document.querySelector("#timerText");
    stopTimer();
    timer = setInterval(() => {
      const dd = M.engine.duel;
      if (!dd || dd.phase !== "counter" || dd.attacker !== "rival") { stopTimer(); return; }
      const left = Math.max(0, dd.deadline - Date.now());
      if (fill) fill.style.width = (left / (M.engine.COUNTER_SECONDS * 1000) * 100) + "%";
      if (text) text.textContent = (left / 1000).toFixed(1);
      if (left <= 0) { stopTimer(); M.engine.timeoutCounter(); }
    }, 80);
  }

  /* ---------- result ---------- */
  function techniqueChoice(id, onClick) {
    const v = M.engine.techniqueView(id);
    const c = M.CATS[v.cat];
    const support = v.kind !== "attack";
    const bits = [];
    if (support) {
      if (v.recover) bits.push(`+${v.recover} Qi`);
      if (v.heal) bits.push(`+${v.heal} HP`);
      if (v.kind === "guard") bits.push("guard");
      if (v.kind === "focus") bits.push("empower");
    } else {
      bits.push(`${v.power} pwr`, `${v.cost} Qi`);
      if (v.effect) bits.push(fxLabel(v.effect));
    }
    const b = el("button", "choice");
    b.innerHTML = `
      <span class="choice-name" style="color:${c.color}">${c.icon} ${v.name}</span>
      <span class="choice-meta">${support ? v.kind : c.name} · ${bits.join(" · ")}</span>
    `;
    b.addEventListener("click", onClick);
    return b;
  }

  function showResult(d) {
    const root = $("#overlayRoot");
    root.innerHTML = "";
    const win = d.result === "win";
    const showDraft = win && !d.breakthrough && d.choices && d.choices.length && !d.chosen;
    const chosen = d.chosen ? M.engine.techniqueView(d.chosen) : null;
    const overlay = el("div", "overlay");
    const card = el("div", "panel result-card");
    let heading = win ? "The Duel Is Yours" : "You Have Fallen";
    let body = win
      ? `You bested <b>${d.rival.name}</b>. The martial forest takes note.`
      : `<b>${d.rival.name}</b> proved the stronger this day. Your path continues.`;
    if(d.breakthrough){
      heading = win ? "Realm Advanced" : (d.result === "forfeit" ? "You Yield" : "The Tribulation Endures");
      body = win
        ? `Your meridians open. You now stand in the <b>${d.newRealm}</b> realm.`
        : d.result === "forfeit"
          ? `You withdraw from the tribulation. The demon remembers, and <b>${d.penalty || 0} coins</b> are forfeit.`
          : `The inner demon breaks your guard. Your foundation holds — face the tribulation again when ready.`;
    } else if(d.result === "forfeit"){
      heading = "You Yield";
      body = `You leave the field. The martial forest remembers, and <b>${d.penalty || 0} coins</b> are forfeit.`;
    }
    card.innerHTML = `
      <div class="result-seal">${win ? "勝" : "負"}</div>
      <div class="sub">${d.result === "forfeit" ? "Forfeit" : d.breakthrough ? (win ? "Breakthrough" : "Tribulation") : (win ? "Victory" : "Defeat")}</div>
      <div class="result-title" style="color:${win ? "var(--gold)" : "#e6897f"}">
        ${heading}
      </div>
      <div class="muted" style="line-height:1.6">
        ${body}
        ${d.faceGain ? `<div class="small" style="margin-top:6px;color:${d.faceGain > 0 ? "var(--gold)" : "#e6897f"}">Face ${d.faceGain > 0 ? "+" : ""}${d.faceGain}</div>` : ""}
        ${d.sectPoint ? `<div class="small" style="margin-top:4px;color:#8ee6a8">Sect lesson +${d.sectPoint}</div>` : ""}
        ${d.drillsGain ? `<div class="small" style="margin-top:4px;color:#9fd8e8">Training sessions +${d.drillsGain}</div>` : ""}
      </div>
    `;

    if (showDraft) {
      const box = el("div", "draft");
      box.innerHTML = `<div class="divider"></div><div class="sub">Choose one art to learn</div>`;
      const grid = el("div", "choices");
      d.choices.forEach(id => grid.appendChild(techniqueChoice(id, () => M.engine.chooseLearn(id))));
      box.appendChild(grid);
      card.appendChild(box);
    } else if (chosen) {
      const box = el("div", "draft");
      box.innerHTML = `<div class="divider"></div>
        <div class="small muted">Technique learned</div>
        <div class="learned" style="color:${M.CATS[chosen.cat].color}">${M.CATS[chosen.cat].icon} ${chosen.name}</div>
        <div class="small muted">${catBadge(chosen.cat)} · ${chosen.kind === "attack" ? `power ${chosen.power} · ${chosen.cost} Qi` : `${chosen.kind} · ${chosen.cost} Qi`}</div>`;
      card.appendChild(box);
    } else if (win && !d.breakthrough) {
      const box = el("div", "draft");
      box.innerHTML = `<div class="divider"></div><div class="small muted">Every art within your reach is already known.</div>`;
      card.appendChild(box);
    }

    const foot = el("div", "divider");
    card.appendChild(foot);
    const cont = el("button", "btn primary", "Return to the Trial");
    cont.id = "continueBtn";
    if (showDraft) cont.disabled = true;
    cont.addEventListener("click", () => {
      root.innerHTML = "";
      M.engine.leaveDuel();
    });
    card.appendChild(cont);

    overlay.appendChild(card);
    root.appendChild(overlay);
  }

  /* ---------- codex & tutorial ---------- */
  function modal(title, bodyHtml) {
    const root = $("#overlayRoot");
    root.innerHTML = "";
    const overlay = el("div", "overlay");
    const card = el("div", "panel codex");
    card.innerHTML = `
      <div class="codex-head">
        <div class="sub">${title}</div>
        <button class="btn ghost" id="codexClose">Close</button>
      </div>
      <div class="codex-body">${bodyHtml}</div>
    `;
    overlay.appendChild(card);
    root.appendChild(overlay);
    overlay.addEventListener("click", e => { if (e.target === overlay) root.innerHTML = ""; });
    card.querySelector("#codexClose").addEventListener("click", () => { root.innerHTML = ""; });
    return card;
  }

  function ringHtml() {
    const order = ["sword", "fist", "palm", "finger", "blade"];
    let html = "";
    order.forEach((c, i) => {
      if (i) html += '<span class="ring-arrow">→</span>';
      const cat = M.CATS[c];
      html += `<span class="ring-chip" style="border-color:${cat.color};color:${cat.color}">${cat.icon} ${cat.name}</span>`;
    });
    html += '<span class="ring-arrow">→</span>';
    html += `<span class="ring-chip" style="border-color:${M.CATS.sword.color};color:${M.CATS.sword.color}">⚔ Sword</span>`;
    return html;
  }

  ui.openCodex = function () {
    const realm = M.engine.realm();
    const next = M.engine.nextRealm();
    const ults = Object.keys(M.ULT_BY_CAT).map(cat => {
      const t = M.TECH[M.ULT_BY_CAT[cat]];
      const c = M.CATS[cat];
      return `<tr><td style="color:${c.color}">${c.icon} ${c.name}</td><td>${t.name}</td><td>${t.power}</td><td>${t.cost} Qi</td></tr>`;
    }).join("");
    const body = `
      <section class="codex-section">
        <h3>The counter ring</h3>
        <p>When a rival declares an art you see its school and have <b>${M.engine.COUNTER_SECONDS} seconds</b> to answer. Pick an art from the school that beats it: you take only <b>35% damage</b> and gain <b>+30 Flow</b>. Any other answer takes full damage.</p>
        <div class="ring">${ringHtml()}</div>
        <p class="small muted">Arrows point at what the school beats: <b>Sword → Fist</b> means Sword beats Fist, so answer a <b>Fist</b> art with <b>Sword</b>. The blade closes the ring on the sword. During a defence, countering arts are marked <b>COUNTER</b> and listed first; if you own none, Guard or Dodge.</p>
      </section>
      <section class="codex-section">
        <h3>Learning arts, manuals and books</h3>
        <p>Every art is learned permanently; there are three ways to obtain one:</p>
        <ul>
          <li><b>Draft after a win</b> — choose 1 of 2 offered arts. The pool excludes starting arts and ultimates, and its maximum tier rises as you unlock later stages (tier ${Math.min(3, Math.floor((M.engine.save.unlocked - 1) / 3) + 1)} now).</li>
          <li><b>Wandering peddler</b> — ${M.MANUAL.slots} rotating manuals on the home screen, bought with coins. Each can be bought once, the stock turns over after every victory, and prices rise with tier (movement manuals cost ${M.MANUAL.moveExtra} extra). Face rank discounts the price.</li>
          <li><b>Joining a sect</b> — grants that sect's opening art and a lesson point; further lessons are permanent passives, not new arts.</li>
        </ul>
        <p>Bought manuals are learned immediately, so a "book" is a shop purchase rather than an item you carry and read. Movement arts are passive and follow the same paths. <b>Ultimates are never learned or drafted</b> — they appear at 100 Flow for schools you already know.</p>
        <p>Every art you own also sits in the <b>library</b> on the home screen. Between duels you can <b>study</b> an art for coins: each session adds ${M.STUDY.gain} proficiency. Higher tiers cost more, and the price rises as the art's proficiency grows. A study session follows the same cuts as combat use — one turn shorter at 40 proficiency, two at 80.</p>
      </section>
      <section class="codex-section">
        <h3>Cooldowns and proficiency</h3>
        <p>Every attack and support art has a <b>turn cooldown</b> after use: tier 1 ${M.COOLDOWN.byTier[1]} turns, tier 2 ${M.COOLDOWN.byTier[2]}, tier 3 ${M.COOLDOWN.byTier[3]}, support ${M.COOLDOWN.support}, ultimates ${M.COOLDOWN.ult}. Cooldowns tick down at the start of your next turn. A cooling art is dimmed, cannot attack or counter, and shows <b>CD n</b>; Guard, Dodge and movement arts have no cooldown.</p>
        <p>Each use also adds <b>+${M.COOLDOWN.gain} proficiency</b> (0–100). At <b>40</b> proficiency the art's cooldown drops by 1 turn, and at <b>80</b> by 2 — every technique card shows its cooldown and a proficiency bar. Proficiency is per art and permanent across duels.</p>
      </section>
      <section class="codex-section">
        <h3>Guard, dodge and movement arts</h3>
        <p>When a rival strikes you may answer with an art, or defend:</p>
        <ul>
          <li><b>🛡 Guard</b> — ${M.GUARD.cost} Qi, take <b>${Math.round((1 - M.GUARD.mitigate) * 100)}% less damage</b> and gain <b>+5 Flow</b>.</li>
          <li><b>💨 Dodge</b> — ${M.DODGE.cost} Qi, evade completely on success (+10 Flow); a failed dodge takes <b>20% extra</b> damage.</li>
        </ul>
        <p>Dodge chance is <b>${M.DODGE.base}% + ${M.DODGE.defWeight}× your movement score − ${M.DODGE.atkWeight}× their movement score</b>, kept between ${M.DODGE.min}% and ${M.DODGE.max}%. Movement score grows with each movement art's <b>rank</b> (mastery earned in duels) and its tier. Answering with an attack art while defending still lets the strike land in full — only a true counter cuts it.</p>
        <p class="small muted">Movement arts are passive: learn them through the draft and they never appear as attack buttons. Only the highest-tier art gains mastery from a duel dodge, so use the <b>training yard</b> on the home screen to drill a specific art — each victory grants ${M.TRAINING.perWin} sessions, and drills cost coins. Movement arts normally need 4 uses per rank (maximum rank 3).</p>
        <p class="small muted">Every strike that lands earns coins, winning pays a purse, and forfeiting costs 15% of your coins.</p>
      </section>
      <section class="codex-section">
        <h3>Sects and face</h3>
        <p><b>Face</b> is your reputation. Wins raise it, losses and forfeits lower it. Each rank up gives a manual discount and a larger winning purse; the peddler offers up to <b>25% off</b> at Living Legend.</p>
        <p>A <b>sect</b> is chosen once and never changed. Joining grants its opening art and one lesson point, and every victory (bosses grant two) earns another point for its three-lesson tree. Lessons are permanent passives: extra HP or Qi, school damage, guard, healing, dodge or a low-health defence.</p>
      </section>
      <section class="codex-section">
        <h3>Flow and school ultimates</h3>
        <ul>
          <li>Attack with the <b>same school</b> as your last attack: <b>+28 Flow</b>. Switch schools: <b>+14</b>.</li>
          <li><b>Counter</b> an incoming art: <b>+30 Flow</b>, tagged with the counter's school — counter then attack that same school for <b>+58</b>.</li>
          <li>At <b>100 Flow</b> your school ultimates appear above your techniques. They cost Qi, hit far harder, and a counter only cuts them to 60%.</li>
        </ul>
        <table class="ult-table">
          <thead><tr><th>School</th><th>Ultimate</th><th>Power</th><th>Cost</th></tr></thead>
          <tbody>${ults}</tbody>
        </table>
      </section>
      <section class="codex-section">
        <h3>Cultivation realms</h3>
        <p>Winning duels grants <b>XP</b>. A full XP bar opens the next <b>minor stage</b> (Early → Middle → Late). At <b>Late</b> the bar stops at a <b>major gate</b>: finish every minor stage, then defeat your <b>Inner Demon</b> in a tribulation duel to enter the next major realm.</p>
        <p>Every failed tribulation grants stacking <b>insight</b> — the demon returns 8% weaker and you deal 10% more damage per attempt. A rare <b>${M.TOKEN.name}</b> (5% drop from a stage win) bypasses a major gate outright.</p>
        <p class="small muted">Now: <b>${realm.name}</b>${next ? ` · next ${next.name}` : " · peak of the mortal path"}.</p>
      </section>
      <section class="codex-section">
        <h3>Qi and stances</h3>
        <p>Every art costs <b>Qi</b>, and damage scales with your remaining Qi (55–100%). Low Qi makes even great arts fizzle. <b>Steady Breath</b> restores 22 Qi instead of attacking. Before each duel choose <b>Aggressive</b> (+15% damage dealt, +10% taken), <b>Balanced</b>, or <b>Guarded</b> (−15% taken, −10% dealt).</p>
      </section>
    `;
    modal("Codex · How the martial forest works", body);
  };

  ui.openTutorial = function () {
    const body = `
      <section class="codex-section tut-step">
        <h3>1 · Read the move, then counter it</h3>
        <p>A rival strikes and you see its school. Answer with the school that beats it within <b>${M.engine.COUNTER_SECONDS} seconds</b> — that cuts the damage to 35% and charges your Flow.</p>
        <div class="ring">${ringHtml()}</div>
      </section>
      <section class="codex-section tut-step">
        <h3>2 · Build Flow, unleash your school</h3>
        <p>Repeat the same school (+28), counter (+30), and at <b>100 Flow</b> your school's ultimate appears. Ultimates cost Qi but hit far harder than anything you know.</p>
      </section>
      <section class="codex-section tut-step">
        <h3>3 · Cultivate, then break through</h3>
        <p>Duels grant <b>XP</b>. Fill the bar to advance a <b>minor stage</b>. At <b>Late</b>, a <b>major gate</b> opens: defeat your <b>Inner Demon</b> to enter the next realm. Failed attempts grant insight, and a rare <b>${M.TOKEN.name}</b> can skip a gate.</p>
      </section>
      <section class="codex-section tut-step">
        <h3>4 · Spend Qi wisely</h3>
        <p>Damage scales with remaining Qi, so a drained fighter hits softly. <b>Steady Breath</b> trades a turn for 22 Qi, and support arts (healing, guard, focus) can answer an incoming strike.</p>
      </section>
      <div class="tut-actions">
        <button class="btn" id="tutCodex">Open full Codex</button>
        <button class="btn primary" id="tutDone">Enter the martial forest</button>
      </div>
    `;
    const card = modal("First duel · a short lesson", body);
    const close = () => { M.engine.markTutorialSeen(); $("#overlayRoot").innerHTML = ""; };
    card.querySelector("#tutDone").addEventListener("click", close);
    card.querySelector("#tutCodex").addEventListener("click", () => { M.engine.markTutorialSeen(); ui.openCodex(); });
    card.querySelector("#codexClose").addEventListener("click", () => M.engine.markTutorialSeen());
  };
})();
