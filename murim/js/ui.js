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
  ui.el = el;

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

  /* One lead stat, two supporting stats. The rest of the record lives on the home card. */
  function renderStats() {
    const s = M.engine.save;
    const realm = M.realmAt(s.realmLevel);
    const need = M.xpNeeded(s.realmLevel);
    const peaked = s.realmLevel >= M.MAX_LEVEL;
    $("#stats").innerHTML = `
      <div class="hstat realm-stat">
        <span class="hstat-label">Realm</span>
        <b>${realm.name}</b>
        <span class="hstat-sub">${peaked ? "peak of the path" : `${s.xp} / ${need} XP`}</span>
      </div>
      <div class="hstat coin-stat">
        <span class="coin-dot"></span>
        <b>${s.coins || 0}</b>
        <span class="hstat-label">coins</span>
      </div>
      <div class="hstat face-stat">
        <span class="hstat-label">Face</span>
        <b>${M.engine.faceRank().name}</b>
        <span class="hstat-sub">${s.face || 0} / ${M.FACE.max}</span>
      </div>
    `;
  }

  /* The save remembers which screen outside a duel to show; home is the fallback. */
  function currentView() {
    const id = M.engine && M.engine.save ? M.engine.save.view : "home";
    return M.views[id] ? id : "home";
  }

  ui.setView = function (id) {
    if (!M.views[id]) return false;
    M.engine.save.view = id;
    M.engine.persist();
    ui.render();
    return true;
  };

  /* The view registry doubles as the nav: every screen in M.VIEWS gets a tab. */
  function viewNav() {
    const nav = el("nav", "views");
    const active = currentView();
    for (const id of M.VIEWS) {
      if (!M.views[id]) continue;
      const b = el("button", "btn ghost" + (id === active ? " active" : ""), M.VIEW_LABELS[id] || id);
      b.addEventListener("click", () => { if (id !== active) ui.setView(id); });
      nav.appendChild(b);
    }
    return nav;
  }

  ui.render = function () {
    stopTimer();
    renderStats();
    /* A duel owns the whole screen, so the shell compacts itself. */
    document.body.classList.toggle("dueling", !!M.engine.duel);
    const app = $("#app");
    app.innerHTML = "";
    if (M.engine.duel) renderDuel(app);
    else {
      app.appendChild(viewNav());
      const view = M.views[currentView()];
      if (view) view(app);
    }
  };

  /* ---------- duel ---------- */
  function renderDuel(app) {
    const d = M.engine.duel;
    const meta = d.mode === "tribulation" ? { bg: "tribulation" } : (M.RIVALS[d.rivalIndex] || { bg: d.bg || "pass" });
    const stage = el("div", "battle-stage bg-" + (meta.bg || "pass"));
    if (d.mode === "trial" && d.rival.phase > 0) stage.classList.add("enraged");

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
    /* An empty log still has something to say. */
    if (d.log.length <= 1 && d.phase === "choose") {
      hudLog.innerHTML += `<p class="hud-hint">Choose an art. Countering the incoming school cuts its damage to 35% — the callout names it. Every art cools down after use, and the CD chip counts the turns left.</p>`;
    }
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
      ${M.avatarSVG(f.avatar, { size: side === "foe" ? 124 : 132, mood: hurt ? "hurt" : "normal" })}
    </div>`;
  }

  function plateHtml(f, side) {
    const hpPct = Math.max(0, f.hp / f.maxHp * 100);
    /* Overdrawn qi can pass the limit; the numbers show it, the bar stays full. */
    const qiPct = Math.max(0, Math.min(100, f.qi / f.maxQi * 100));
    const stance = M.STANCES[f.stance] || M.STANCES.balanced;
    const realm = side === "ally" && M.engine.duel.mode !== "tribulation" ? M.engine.realm().name : "";
    const flowColor = f.lastSchool && M.CATS[f.lastSchool] ? M.CATS[f.lastSchool].color : "#56b8c9";
    const duel = M.engine.duel;
    const meta = side === "foe" && duel.mode === "trial" ? M.RIVALS[duel.rivalIndex] : null;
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
      if (M.engine.canOverdraw()) {
        const row = el("div", "defend-actions");
        const b = el("button", "btn", `Overdraw Qi · +${Math.round(M.DEVIATION.gain * 100)}% max Qi`);
        b.disabled = d.player.qi >= d.player.maxQi;
        b.title = `Spend your turn to force qi past its limit. ${M.DEVIATION.chance}% chance of a qi deviation: −${Math.round(M.DEVIATION.qiCut * 100)}% max Qi and −${Math.round(M.DEVIATION.dmgCut * 100)}% damage per stack until it settles.`;
        b.addEventListener("click", () => {
          const res = M.engine.overdraw();
          if (!res.ok) toast(res.msg);
        });
        row.appendChild(b);
        menu.appendChild(row);
      }
    } else if (d.phase === "counter" && d.attacker === "rival") {
      const t = M.TECH[d.pending];
      const c = M.CATS[t.cat];
      const school = Object.keys(M.BEATS).find(k => M.BEATS[k] === t.cat);
      const cs = M.CATS[school];
      const ownsCounter = d.player.techs.some(id => M.TECH[id] && (M.TECH[id].kind || "attack") === "attack" && M.TECH[id].cat === school);
      /* Defence stacks the callout and defences beside the art grid, so the
         six-second window never needs a scroll. */
      const inc = el("div", "incoming");
      inc.innerHTML = `
          <div class="inc-top"><span class="sub">Incoming</span><span class="inc-timer"><span id="timerText">${M.engine.COUNTER_SECONDS}</span>s</span></div>
          <div class="inc-name" style="color:${c.color}">${c.icon} ${t.name}</div>
          <div class="inc-sub">${catBadge(t.cat)} · counter with ${counterHint(t.cat)}</div>
          <div class="inc-callout"><b style="color:${cs.color}">${cs.icon} ${cs.name}</b> beats ${c.name}. ${ownsCounter ? "Use a <b>COUNTER</b>-marked art — any other attack takes full damage." : `You hold no ${cs.name} art — Guard or Dodge instead.`}</div>
          <div class="timer"><i id="timerFill"></i></div>`;

      const actions = el("div", "defend-actions");
      const noGuard = d.contractRule === "noguard";
      const noDodge = d.contractRule === "nododge";
      const guard = el("button", "btn", `🛡 Guard · ${M.GUARD.cost} Qi`);
      guard.disabled = d.player.qi < M.GUARD.cost || noGuard;
      guard.title = noGuard ? "This contract forbids Guard" : `Take ${Math.round((1 - M.GUARD.mitigate) * 100)}% less damage`;
      guard.addEventListener("click", () => M.engine.playerDefend("guard"));

      const chance = M.engine.dodgeChance(d.player, d.rival);
      const dodge = el("button", "btn", `💨 Dodge · ${chance}% · ${M.DODGE.cost} Qi`);
      dodge.disabled = d.player.qi < M.DODGE.cost || noDodge;
      dodge.title = noDodge ? "This contract forbids Dodge" : "Evade entirely; a failed dodge takes extra damage";
      dodge.addEventListener("click", () => M.engine.playerDefend("dodge"));

      actions.appendChild(guard);
      actions.appendChild(dodge);
      const wrap = el("div", "counter-grid");
      const left = el("div", "counter-left");
      left.appendChild(inc);
      left.appendChild(actions);
      wrap.appendChild(left);
      wrap.appendChild(techniqueGrid(d.player, id => M.engine.playerCounter(id), false, t.cat));
      menu.appendChild(wrap);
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
    if (f.qi > f.maxQi) items.push(`<span class="status overcharged">Overcharged</span>`);
    if (f.deviation > 0) items.push(`<span class="status deviation">Deviation ${f.deviation}</span>`);
    return items.join("");
  }

  function fighterCard(f, side, active, lastHit) {
    const hit = lastHit && lastHit.side === side;
    const hurt = f.hp / f.maxHp < 0.35;
    const card = el("div", "fighter grow" + (active ? " active" : "") + (hit ? " got-hit" : ""));
    const hpPct = Math.max(0, f.hp / f.maxHp * 100);
    const qiPct = Math.max(0, Math.min(100, f.qi / f.maxQi * 100));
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
    const showDraft = win && d.mode === "trial" && d.choices && d.choices.length && !d.chosen;
    const chosen = d.chosen ? M.engine.techniqueView(d.chosen) : null;
    const overlay = el("div", "overlay");
    const card = el("div", "panel result-card");
    let heading = win ? "The Duel Is Yours" : "You Have Fallen";
    let body = win
      ? `You bested <b>${d.rival.name}</b>. The martial forest takes note.`
      : `<b>${d.rival.name}</b> proved the stronger this day. Your path continues.`;
    if (d.mode === "tribulation") {
      heading = win ? "Realm Advanced" : (d.result === "forfeit" ? "You Yield" : "The Tribulation Endures");
      body = win
        ? `Your meridians open. You now stand in the <b>${d.newRealm}</b> realm.`
        : d.result === "forfeit"
          ? `You withdraw from the tribulation. The demon remembers, and <b>${d.penalty || 0} coins</b> are forfeit.`
          : `The inner demon breaks your guard. Your foundation holds — face the tribulation again when ready.`;
    } else if (d.mode === "ladder") {
      heading = win ? "Rank Claimed" : (d.result === "forfeit" ? "You Yield" : "The Ladder Holds");
      body = win
        ? `You climb to <b>rank ${d.rank}</b>${d.coinsGain ? ` and <b>${d.coinsGain} coins</b> change hands` : ""}. The next challenger is already on the board.`
        : d.result === "forfeit"
          ? `You withdraw from the challenge, and <b>${d.penalty || 0} coins</b> are forfeit.`
          : `Your challenger keeps the rank. The board waits for your next challenge.`;
    } else if (d.mode === "master") {
      const sect = M.SECTS[d.masterSect] || M.SECTS[M.engine.save.sect];
      heading = win ? "Master Defeated" : (d.result === "forfeit" ? "You Yield" : "The Master Holds");
      body = win
        ? `You best <b>${d.rival.name}</b>. The <b>${sect.style.name}</b> opens to you, one lesson at a time.`
        : `The master is still the master. Learn, then come back to the floor.`;
    } else if (d.mode === "contract") {
      const c = M.CONTRACTS.find(x => x.id === d.contract) || M.CONTRACTS[0];
      heading = d.contractFailed ? "Contract Failed" : win ? "Contract Filled" : (d.result === "forfeit" ? "You Yield" : "Contract Lost");
      body = d.contractFailed
        ? `You won the fight, but went past <b>${c.turns} turns</b>. The ${c.name} contract pays nothing.`
        : win
          ? `The <b>${c.name}</b> rule held${d.coinsGain ? ` — <b>${d.coinsGain} coins</b>` : ""}. The arena will have work again.`
          : `The contract lapses. ${c.name} needs a cleaner run.`;
    } else if (d.mode === "bracket") {
      heading = win ? (d.champion ? "Tournament Won" : "Semi-Final Won") : (d.result === "forfeit" ? "You Yield" : "Knocked Out");
      body = win
        ? (d.champion
            ? `You take the bracket${d.coinsGain ? ` and <b>${d.coinsGain} coins</b>` : ""}. The floor is yours.`
            : `You advance. <b>${d.nextFoe}</b> waits in the final.`)
        : "The bracket closes for you. Start a new one from the Arena.";
    } else if (d.mode === "nemesis") {
      heading = win ? "Grudge Settled" : (d.result === "forfeit" ? "You Yield" : "The Grudge Holds");
      body = win
        ? `You settle the debt with <b>${d.rival.name}</b>${d.coinsGain ? ` and take <b>${d.coinsGain} coins</b>` : ""}. The name is clear again.`
        : d.result === "forfeit"
          ? `You walk away, and <b>${d.penalty || 0} coins</b> go with you. The grudge waits.`
          : `<b>${d.rival.name}</b> keeps the upper hand. The grudge grows harder, but it still waits on the home screen.`;
    } else if(d.result === "forfeit"){
      heading = "You Yield";
      body = `You leave the field. The martial forest remembers, and <b>${d.penalty || 0} coins</b> are forfeit.`;
    }
    card.innerHTML = `
      <div class="result-seal">${win ? "勝" : "負"}</div>
      <div class="sub">${d.result === "forfeit" ? "Forfeit" : d.mode === "tribulation" ? (win ? "Breakthrough" : "Tribulation") : (win ? "Victory" : "Defeat")}</div>
      <div class="result-title" style="color:${win ? "var(--gold)" : "#e6897f"}">
        ${heading}
      </div>
      <div class="muted" style="line-height:1.6">
        ${body}
        ${d.faceGain ? `<div class="small" style="margin-top:6px;color:${d.faceGain > 0 ? "var(--gold)" : "#e6897f"}">Face ${d.faceGain > 0 ? "+" : ""}${d.faceGain}</div>` : ""}
        ${d.sectPoint ? `<div class="small" style="margin-top:4px;color:#8ee6a8">Sect lesson +${d.sectPoint}</div>` : ""}
        ${d.drillsGain ? `<div class="small" style="margin-top:4px;color:#9fd8e8">Training sessions +${d.drillsGain}</div>` : ""}
        ${d.insightGained ? `<div class="small" style="margin-top:4px;color:#c9a24a">Insight +${d.insightGained}</div>` : ""}
        ${d.herbGain ? `<div class="small" style="margin-top:4px;color:#8ee6a8">${M.HERB.name} +${d.herbGain}</div>` : ""}
        ${d.treasureGain ? `<div class="small" style="margin-top:4px;color:#f2d98c">Treasure obtained — ${(M.TREASURES.items.find(t => t.id === d.treasureGain) || {}).name || d.treasureGain}</div>` : ""}
        ${d.deviationEased ? `<div class="small" style="margin-top:4px;color:#8ee6a8">Your breath settles — one qi deviation lifts</div>` : ""}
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
    } else if (win && d.mode === "trial") {
      const box = el("div", "draft");
      box.innerHTML = `<div class="divider"></div><div class="small muted">Every art within your reach is already known.</div>`;
      card.appendChild(box);
    }

    const foot = el("div", "divider");
    card.appendChild(foot);
    const cont = el("button", "btn primary",
      d.mode === "ladder" ? "Return to the Ladder"
        : (d.mode === "contract" || d.mode === "bracket") ? "Return to the Arena"
          : "Return to the Trial");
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
          <li><b>Wandering peddler</b> — ${M.MANUAL.slots} rotating manuals on the home screen, bought with coins. Each can be bought once, the stock turns over after every victory, and prices rise with tier (movement manuals cost ${M.MANUAL.moveExtra} extra). Face rank discounts the price, and <b>tier ${M.MANUAL.rareTier} volumes only reach a Respected name</b> (face ${M.MANUAL.rareFace}).</li>
          <li><b>Joining a sect</b> — grants that sect's opening art and a lesson point; further lessons are permanent passives, not new arts.</li>
        </ul>
        <p>A bought manual is a <b>volume on your bookshelf</b>, not an art yet. The home screen lists every unread volume: <b>reading one spends ${M.MANUAL.readDrills} training session</b> — the same sessions the training yard spends — and then the art is yours for good. Movement arts are read the same way and stay passive. <b>Ultimates are never learned or drafted</b> — they appear at 100 Flow for schools you already know.</p>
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
        <p>A <b>sect</b> is chosen once and never changed. Joining grants its opening art and one lesson point, and every victory (bosses grant two) earns another point for its four-lesson tree. Lessons are permanent passives: extra HP or Qi, school damage, guard, healing, dodge or a low-health defence.</p>
        <p>Finish all four lessons and you may face the <b>sect master</b>. A win opens that sect's <b>style branch</b>: three more lessons and the style's own art, each bought with a lesson point. Style arts never appear in a draft or at the peddler.</p>
      </section>
      <section class="codex-section">
        <h3>The ranking ladder</h3>
        <p>Beyond the ${M.RIVALS.length}-stage trial sits the <b>ladder</b>: an endless board of ranked challengers. You hold <b>rank ${(M.engine.save.ladderRank || 0) + 1}</b>, and beating the challenger for your rank promotes you one step. Challengers are generated from the rank itself, so the board shows who waits above you and a given rank always fields the same fighter.</p>
        <p>They are <b>matched to your realm</b> — about ${Math.round(M.LADDER.hpFloor * 100)}% of your HP for the lowest rank, rising to ${Math.round(M.LADDER.hpCap * 100)}% — and their arts reach a higher tier every ${M.LADDER.tierEvery} ranks. Difficulty and pay both stop at <b>rank ${M.LADDER.capRank + 1}</b>: past it every challenger is the same fight for the same purse (${M.LADDER.purse + M.LADDER.pursePerRank * M.LADDER.capRank} coins and ${M.LADDER.xp + M.LADDER.xpPerRank * M.LADDER.capRank} XP), so the ladder cannot farm coins or XP forever. A ladder win pays coins, XP, ${M.LADDER.drills} training session and face, but never a draft or a sect point; a loss costs a little face.</p>
        <p>The trial runs <b>${M.RIVALS.length} stages</b>. Its purse and XP climb steeply to stage ${M.TRIAL.fastStages}, then by a smaller step to the last stage: stage ${M.TRIAL.fastStages} pays ${M.TRIAL.purse + (M.TRIAL.fastStages - 1) * M.TRIAL.purseStep} coins and ${M.TRIAL.xp + (M.TRIAL.fastStages - 1) * M.TRIAL.xpStep} XP, and stage ${M.RIVALS.length} pays ${M.TRIAL.purse + (M.TRIAL.fastStages - 1) * M.TRIAL.purseStep + (M.RIVALS.length - M.TRIAL.fastStages) * M.TRIAL.latePurseStep} coins and ${M.TRIAL.xp + (M.TRIAL.fastStages - 1) * M.TRIAL.xpStep + (M.RIVALS.length - M.TRIAL.fastStages) * M.TRIAL.lateXpStep} XP. So a late stage is worth more than stage ${M.TRIAL.fastStages}, but it does not out-earn the ladder.</p>
      </section>
      <section class="codex-section">
        <h3>The arena</h3>
        <p>The <b>Arena</b> tab holds two short side tracks that pay beside the trial. Both draw their fighters from your own realm, so they stay a fair bet at any stage.</p>
        <ul>
          <li><b>Contracts</b> — one duel under one rule: <b>Blade Only</b> (no dodge), <b>No Shield</b> (no guard) or <b>Swift Kill</b> (win inside ${M.CONTRACTS[2].turns} of your turns). A clean win pays coins, XP, face, training sessions and a sect point. Swift Kill pays nothing if the fight runs past its limit.</li>
          <li><b>The bracket</b> — four fighters, two bouts: semi-final, then final. The purse (${M.TOURNAMENT.purse} coins and ${M.TOURNAMENT.xp} XP) pays only at the final, and a loss closes the run. Bracket progress is saved, so a refresh between bouts keeps it.</li>
        </ul>
        <p class="small muted">The arena never advances the trial and never offers a draft. It is where a stalled run earns coins and face.</p>
      </section>
      <section class="codex-section">
        <h3>Grudges</h3>
        <p>A trial loss leaves a name behind. The rival who beat you waits on the home screen as a <b>grudge</b>: answer it for <b>${M.NEMESIS.purse} coins</b> plus ${M.NEMESIS.pursePerStage} per stage, <b>${M.NEMESIS.face} face</b> and one training session. A win clears the grudge; a loss keeps it, and each further loss to that rival makes them <b>${Math.round(M.NEMESIS.perBoost * 100)}% stronger</b> (up to ${M.NEMESIS.boosts} times). A forfeit keeps the grudge but does not harden it.</p>
        <p class="small muted">The grudge never blocks the trial. It is a side debt you may settle when you are ready.</p>
      </section>
      <section class="codex-section">
        <h3>Road rumors</h3>
        <p>Every trial win leaves one <b>rumor</b> on the home screen for the stage ahead. A rumor is free and holds for one duel at that stage: ${M.RUMORS.list.map(r => `<b>${r.name}</b> — ${r.text}`).join(" ")}</p>
        <p class="small muted">The rumor is spent when the duel begins. Only the trial reads it, so the ladder, arena and grudges stay as they are.</p>
      </section>
      <section class="codex-section">
        <h3>Alchemy and pills</h3>
        <p><b>${M.HERB.name}s</b> drop from ${Math.round(M.HERB.dropChance * 100)}% of wins, whatever the mode. The herb basket on the home screen also sells one for ${M.HERB.price} coins. A <b>pill</b> is a permanent gain: pay the coins and the herbs, brew it once, and the effect stays.</p>
        <ul>${M.PILLS.map(p => `<li><b>${p.name}</b> — ${p.desc} (${p.coins} coins + ${p.herbs} herbs, up to ${p.max}).</li>`).join("")}</ul>
        <p class="small muted">Each pill has a cap, so coins buy a floor of power rather than a runaway. Pills feed the same passive pool as sect lessons and meridians.</p>
      </section>
      <section class="codex-section">
        <h3>Spirit treasures</h3>
        <p>The trial hides <b>${M.TREASURES.items.length} spirit treasures</b>: ${M.TREASURES.slots.length} slots — weapon, robe and talisman — and one item worn in each. A worn treasure gives a permanent passive: school damage, HP, Qi, dodge, healing or damage taken. Like a pill, it never wears out.</p>
        <p>Each stage that carries a treasure gives it up the first time you win there, in the result screen and the home-screen <b>Treasures</b> fold. Open the fold to wear or remove an item; the passive applies to your next duel at once.</p>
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
        <p>Every failed tribulation grants stacking <b>insight</b> — the demon returns 8% weaker and you deal 10% more damage per attempt. The first ${M.INSIGHT.failCap} failures at each gate also leave <b>${M.INSIGHT.perFail} insight point</b> in your save, and each realm you enter leaves <b>${M.INSIGHT.perRealm}</b>; spend those on the meridians. A rare <b>${M.TOKEN.name}</b> (5% drop from a stage win) bypasses a major gate outright.</p>
        <p class="small muted">Now: <b>${realm.name}</b>${next ? ` · next ${next.name}` : " · peak of the mortal path"}.</p>
      </section>
      <section class="codex-section">
        <h3>Meridians and qi deviation</h3>
        <p><b>Insight persists</b> in the save. Spend ${M.MERIDIAN.cost} to open the next of the <b>twelve meridians</b> on the home screen — an ordered chain of permanent passives: HP, Qi, all-art damage, healing, dodge and damage taken. Points are earned from the tribulation, so a failure is never wasted.</p>
        <p>With ${M.MERIDIAN.overdrawAfter} meridians open you may <b>overdraw</b> in a duel. It spends your turn, pushes Qi ${Math.round(M.DEVIATION.gain * 100)}% past its limit, and carries a ${M.DEVIATION.chance}% chance of a <b>qi deviation</b>. Qi held above the limit lifts the damage factor, so an overcharged art hits up to ${Math.round(((0.55 + 0.45 * (1 + M.DEVIATION.gain)) - 1) * 100)}% harder, and a breath or a hit refund tops it up instead of clamping it away. Each stack narrows max Qi on the spot and cuts ${Math.round(M.DEVIATION.dmgCut * 100)}% of your damage, up to ${M.DEVIATION.max}. A won duel settles one stack; so does ${M.DEVIATION.settleDrills} training session on the meridian card.</p>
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
        <p>Duels grant <b>XP</b>. Fill the bar to advance a <b>minor stage</b>. At <b>Late</b>, a <b>major gate</b> opens: defeat your <b>Inner Demon</b> to enter the next realm. Failed attempts leave insight behind, which opens meridians between duels, and a rare <b>${M.TOKEN.name}</b> can skip a gate.</p>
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
