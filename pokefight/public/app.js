'use strict';

const API = '/api/save';
const TYPE_COLOR = {Ember:'#ff7a45',Tide:'#38bdf8',Leaf:'#4ade80',Spark:'#facc15',Stone:'#c8a97e',Gale:'#a5f3fc',Umbra:'#a78bfa',Lumen:'#fde68a'};
const SUPER = {Ember:['Leaf'],Tide:['Ember'],Leaf:['Tide','Stone'],Spark:['Tide','Gale'],Stone:['Spark','Gale'],Gale:['Leaf'],Umbra:['Lumen'],Lumen:['Umbra']};
const EFFECT = {};
const TYPES = Object.keys(TYPE_COLOR);
TYPES.forEach(t=>{EFFECT[t]={};TYPES.forEach(d=>EFFECT[t][d]=1);});
TYPES.forEach(a=>SUPER[a].forEach(d=>{EFFECT[a][d]=2;}));
TYPES.forEach(a=>SUPER[a].forEach(d=>{ if(EFFECT[d][a]!==2) EFFECT[d][a]=0.5; }));

let SPECIES=[], MOVES={}, REGIONS=null;
let state=null, battle=null, paused=false, speed=2, lastTs=0;
let serverAvailable=true;

// ---------- IndexedDB fallback ----------
const IDB = { db:null };
function idbOpen(){ return new Promise((res,rej)=>{ const r=indexedDB.open('pokefight',1); r.onupgradeneeded=e=>{ const db=e.target.result; if(!db.objectStoreNames.contains('kv')) db.createObjectStore('kv'); }; r.onsuccess=e=>{IDB.db=e.target.result;res();}; r.onerror=()=>rej(r.error); }); }
function idbGet(){ return new Promise((res)=>{ if(!IDB.db){res(null);return;} const tx=IDB.db.transaction('kv','readonly'); const r=tx.objectStore('kv').get('save'); r.onsuccess=()=>res(r.result||null); r.onerror=()=>res(null); }); }
function idbSet(v){ return new Promise((res)=>{ if(!IDB.db){res();return;} const tx=IDB.db.transaction('kv','readwrite'); tx.objectStore('kv').put(v,'save'); tx.oncomplete=()=>res(); tx.onerror=()=>res(); }); }

// ---------- data loading ----------
async function loadData(){
  const [sp, mv, rg] = await Promise.all([
    fetch('data/species.json').then(r=>r.json()),
    fetch('data/moves.json').then(r=>r.json()),
    fetch('data/regions.json').then(r=>r.json()),
  ]);
  SPECIES = sp;
  MOVES = {}; mv.forEach(m=>MOVES[m.id]=m);
  REGIONS = rg;
}

// ---------- state ----------
function newGame(){
  const roster={};
  SPECIES.forEach(s=>{roster[s.id]={level:5,exp:0,seen:false,caught:false};});
  return {
    version:1, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
    name:'Trainer', wins:0, losses:0, coins:50, medals:0,
    location: REGIONS.startLocation,
    team:[], // creature instance ids
    box:[],  // creature instance ids
    instances:{}, // id -> {species, level, exp, moves}
    dex:{}, // speciesId -> {seen,caught}
    awards:[], events:{}, settings:{mute:false,speed:2},
  };
}
function inst(id){ return state.instances[id]; }
function species(id){ return SPECIES.find(s=>s.id===id); }
function statsFor(sp, level){
  const g=level-1;
  return {
    hp: Math.round(sp.base.hp*(1+0.055*g)),
    atk: Math.round(sp.base.atk*(1+0.06*g)*1.18),
    def: Math.round(sp.base.def*(1+0.06*g)*0.78),
    spd: Math.round(sp.base.spd*(1+0.035*g)*1.05),
  };
}
function expToNext(level){ return 30+level*12; }
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2400);}

// ---------- save/load ----------
async function readSave(){
  // try server first
  try {
    const r = await fetch(API);
    if (r.ok) { const j = await r.json(); if (j) { serverAvailable=true; return j; } }
  } catch { serverAvailable=false; }
  const v = await idbGet();
  if (v) return v;
  return null;
}
async function writeSave(){
  state.updatedAt = new Date().toISOString();
  const payload = JSON.stringify(state);
  // server
  try {
    const r = await fetch(API, { method:'POST', headers:{'Content-Type':'application/json'}, body:payload });
    if (r.ok) { serverAvailable=true; }
    else { serverAvailable=false; }
  } catch { serverAvailable=false; }
  await idbSet(state);
  if (!serverAvailable) toast('Server offline — saved to browser (IndexedDB).');
}

function migrateSave(input){
  if (!input || typeof input !== 'object' || Array.isArray(input)) return newGame();
  const v = Number.isFinite(input.version) ? input.version : 0;
  if (v > 1) { toast('Save from newer version — not overwritten.'); return newGame(); }
  const d = JSON.parse(JSON.stringify(input));
  if (!d.version) d.version = 1;
  if (!d.createdAt) d.createdAt = new Date().toISOString();
  if (!d.updatedAt) d.updatedAt = d.createdAt;
  if (typeof d.wins !== 'number') d.wins = 0;
  if (typeof d.losses !== 'number') d.losses = 0;
  if (typeof d.coins !== 'number') d.coins = 50;
  if (typeof d.medals !== 'number') d.medals = 0;
  if (!d.location) d.location = REGIONS.startLocation;
  if (!Array.isArray(d.team)) d.team = [];
  if (!Array.isArray(d.box)) d.box = [];
  if (!d.instances || typeof d.instances !== 'object') d.instances = {};
  if (!d.dex || typeof d.dex !== 'object') d.dex = {};
  SPECIES.forEach(s => { if (!d.dex[s.id]) d.dex[s.id] = { seen:false, caught:false }; });
  // ensure instances valid
  Object.keys(d.instances).forEach(k => {
    const i = d.instances[k];
    if (!i || !species(i.species)) { delete d.instances[k]; return; }
    if (!Array.isArray(i.moves)) i.moves = species(i.species).moves.slice();
    if (typeof i.level !== 'number') i.level = 5;
    if (typeof i.exp !== 'number') i.exp = 0;
  });
  // remove invalid team/box refs
  d.team = d.team.filter(id => d.instances[id]);
  d.box = d.box.filter(id => d.instances[id]);
  if (!Array.isArray(d.awards)) d.awards = [];
  if (!d.events || typeof d.events !== 'object') d.events = {};
  if (!d.settings || typeof d.settings !== 'object') d.settings = { mute:false, speed:2 };
  return d;
}

// ---------- battle engine ----------
function combatant(instId){
  const i = state.instances[instId];
  const sp = species(i.species);
  const s = statsFor(sp, i.level);
  return { instId, name: sp.name, type: sp.type, moves: i.moves.slice(), level: i.level, maxHp: s.hp, hp: s.hp, atk: s.atk, def: s.def, spd: s.spd, charge: 0, ko: false };
}
function createBattle(teamAIds, teamBIds){
  return { a: { team: teamAIds.map(combatant), idx:0, kos:0 }, b: { team: teamBIds.map(combatant), idx:0, kos:0 }, log:[], over:false, winner:null, elapsed:0, actions:0 };
}
function current(side){ return side.team[side.idx] || null; }
function chargeRate(c){ return 44*(0.62+0.38*c.spd/62); }
function chooseMove(me, foe){
  const list = me.moves.map(n=>MOVES[n]).filter(Boolean);
  let best=null, bestScore=-1e9, second=null, secondScore=-1e9;
  const hpFrac = me.hp/me.maxHp;
  for (const m of list){
    let score;
    if (m.heal) score = hpFrac < 0.42 ? (0.42-hpFrac)*420+45 : 6;
    else { const eff = EFFECT[m.type][foe.type]||1; score = m.power*eff + Math.random()*16; }
    if (score > bestScore){ second=best; secondScore=bestScore; best=m; bestScore=score; }
    else if (score > secondScore){ second=m; secondScore=score; }
  }
  if (second && Math.random() < 0.22) return second;
  return best || list[0];
}
function addLog(b, text, kind){ b.log.push({t:b.elapsed, text, kind:kind||''}); if(b.log.length>500) b.log.splice(0,b.log.length-500); }
function act(b, sideKey){
  const meSide = b[sideKey], foeSide = b[sideKey==='a'?'b':'a'];
  const me = current(meSide), foe = current(foeSide);
  if (!me || !foe) return;
  me.charge -= 100; if (me.charge < 0) me.charge = 0;
  b.actions++;
  const m = chooseMove(me, foe);
  if (m.heal){
    const amt = Math.round(me.maxHp*m.heal); me.hp = Math.min(me.maxHp, me.hp+amt);
    addLog(b, `${me.name} used ${m.name}! Restored ${amt} HP.`, 'heal');
    return;
  }
  if (Math.random()*100 >= m.acc){ addLog(b, `${me.name} used ${m.name} — missed!`, 'miss'); return; }
  const eff = EFFECT[m.type][foe.type] || 1;
  const raw = m.power*(0.18+0.8*me.atk/(me.atk+foe.def*1.3))*eff*(0.88+Math.random()*0.24);
  const dmg = Math.max(1, Math.round(raw));
  foe.hp = Math.max(0, foe.hp-dmg);
  let txt = `${me.name} used ${m.name}!`;
  if (eff >= 2) txt += ' Super effective!';
  else if (eff <= 0.5) txt += ' Not very effective…';
  txt += ` ${foe.name} took ${dmg}.`;
  addLog(b, txt, 'hit');
  if (foe.hp <= 0){
    foe.ko = true; addLog(b, `${foe.name} fainted!`, 'ko');
    foeSide.kos++;
    foeSide.idx++;
    const next = current(foeSide);
    if (!next){ b.over = true; b.winner = sideKey; addLog(b, sideKey==='a' ? 'Your team wins!' : 'Enemy wins!', 'win'); }
    else { next.charge = Math.min(next.charge, 30); addLog(b, `${next.name} steps in!`); }
  }
}
function stepBattle(b, dt){
  if (!b || b.over) return b;
  b.elapsed += dt;
  const a = b.a, bb = b.b;
  if (current(a)) a.team[a.idx].charge += chargeRate(current(a))*dt;
  if (current(bb)) bb.team[bb.idx].charge += chargeRate(current(bb))*dt;
  let guard = 0;
  while (!b.over && guard++ < 12){
    const ra = current(a) ? a.team[a.idx].charge : 0;
    const rb = current(bb) ? bb.team[bb.idx].charge : 0;
    if (ra < 100 && rb < 100) break;
    const side = (ra >= 100 && (rb < 100 || ra >= rb)) ? 'a' : 'b';
    act(b, side);
  }
  return b;
}

// ---------- encounter ----------
function randomEncounter(loc){
  if (!loc.encounters || !loc.encounters.length) return null;
  const e = loc.encounters[Math.floor(Math.random()*loc.encounters.length)];
  const lvl = e.min + Math.floor(Math.random()*(e.max-e.min+1));
  const sp = species(e.species);
  // create instance
  const id = 'c_' + Date.now() + '_' + Math.floor(Math.random()*10000);
  state.instances[id] = { species: e.species, level: lvl, exp:0, moves: sp.moves.slice() };
  state.dex[e.species] = state.dex[e.species] || { seen:true, caught:false };
  state.dex[e.species].seen = true;
  return id;
}

// ---------- rendering helpers ----------
const $ = id => document.getElementById(id);
function shade(hex, amt){ const n=parseInt(hex.slice(1),16); let r=(n>>16)&255,g=(n>>8)&255,b=n&255; if(amt>=0){r=r+(255-r)*amt;g=g+(255-g)*amt;b=b+(255-b)*amt;}else{const k=1+amt;r*=k;g*=k;b*=k;} const h=v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0'); return '#'+h(r)+h(g)+h(b); }
function sprite(c, size=48){
  const col = TYPE_COLOR[c.type] || '#9aa4ff';
  const dk=shade(col,-0.42), lt=shade(col,0.45);
  const gid='g'+c.id+Math.random().toString(36).slice(2,6);
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}"><defs><radialGradient id="${gid}" cx="38%" cy="30%" r="80%"><stop offset="0%" stop-color="${lt}"/><stop offset="100%" stop-color="${dk}"/></radialGradient></defs><circle cx="50" cy="52" r="30" fill="url(#${gid})"/><circle cx="43" cy="46" r="3" fill="#0b0b1e"/><circle cx="57" cy="46" r="3" fill="#0b0b1e"/></svg>`;
}
function typeBadge(t){ const col=TYPE_COLOR[t]; return `<span style="font-size:10px;padding:2px 7px;border-radius:999px;border:1px solid ${col};color:${col};text-transform:uppercase;font-weight:700">${t}</span>`; }

function showScreen(name){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-'+name).classList.add('active');
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on', t.dataset.screen===name));
  renderScreen(name);
}
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>showScreen(t.dataset.screen));

function updateHeader(){
  $('wins').textContent = state.wins;
  $('losses').textContent = state.losses;
  $('coins').textContent = state.coins;
  const loc = locationById(state.location);
  $('locName').textContent = loc ? loc.name : state.location;
}

// ---------- location helpers ----------
function allLocations(){ return REGIONS.regions.flatMap(r=>r.locations); }
function locationById(id){ return allLocations().find(l=>l.id===id); }

// ---------- screens ----------
function renderScreen(name){
  if (name==='battle') renderBattleScreen();
  else if (name==='map') renderMapScreen();
  else if (name==='pc') renderPCScreen();
  else if (name==='dex') renderDexScreen();
  else if (name==='team') renderTeamScreen();
  else if (name==='settings') renderSettingsScreen();
}

function renderBattleScreen(){
  const el = $('screen-battle');
  el.innerHTML = `
    <div class="panel">
      <div class="row" style="justify-content:space-between">
        <h2 style="margin:0">Battle</h2>
        <div class="row">
          <div class="speed-group" style="display:flex;gap:4px">
            <button class="btn" data-spd="1">1x</button>
            <button class="btn" data-spd="2">2x</button>
            <button class="btn" data-spd="4">4x</button>
          </div>
          <button class="btn" id="pauseBtn">Pause</button>
        </div>
      </div>
      <div class="muted" id="battleStatus">Ready. Start an encounter from the Map, or pick a team and battle.</div>
    </div>
    <div class="panel" id="enemyPanel" style="display:none">
      <h2>Enemy</h2>
      <div class="grid" id="enemyRow"></div>
    </div>
    <div class="panel">
      <h2>Battle log</h2>
      <div class="log" id="log"></div>
    </div>
    <div class="panel" id="playerPanel" style="display:none">
      <h2>Your team</h2>
      <div class="grid" id="playerRow"></div>
    </div>
    <div class="panel">
      <h2>Your team (for battle)</h2>
      <div id="battleTeamPick"></div>
      <div class="row" style="margin-top:8px">
        <button class="btn primary" id="startWildBtn">Start wild encounter</button>
        <button class="btn" id="startTrainerBtn" disabled>Trainer battle (soon)</button>
      </div>
    </div>
  `;
  renderBattleTeamPick();
  $('startWildBtn').onclick = startWildBattle;
  $('pauseBtn').onclick = () => { paused = !paused; $('pauseBtn').textContent = paused ? 'Resume' : 'Pause'; };
  document.querySelectorAll('[data-spd]').forEach(b => b.onclick = () => { speed = +b.dataset.spd; state.settings.speed = speed; });
}

function renderBattleTeamPick(){
  const el = $('battleTeamPick');
  if (!el) return;
  if (state.team.length === 0) { el.innerHTML = '<div class="muted">No team. Add creatures in Team screen.</div>'; return; }
  el.innerHTML = state.team.map(id => {
    const i = inst(id); const sp = species(i.species);
    return `<div class="card"><div class="name">${sp.name} <span class="muted">Lv${i.level}</span></div>${typeBadge(sp.type)}</div>`;
  }).join('');
}

function startWildBattle(){
  if (state.team.length === 0) { toast('Add creatures to your team first.'); return; }
  const loc = locationById(state.location);
  const encId = randomEncounter(loc);
  if (!encId) { toast('No wild encounters here.'); return; }
  const enemyTeam = [{ id: encId, level: inst(encId).level }];
  // convert to battle format: team entries are instance ids; createBattle expects {id,level}
  const ta = state.team.slice();
  const tb = [encId];
  battle = createBattle(ta, tb);
  // mark seen
  const sp = species(inst(encId).species);
  state.dex[inst(encId).species] = state.dex[inst(encId).species] || { seen:true, caught:false };
  state.dex[inst(encId).species].seen = true;
  paused = false;
  $('enemyPanel').style.display = '';
  $('playerPanel').style.display = '';
  $('enemyRow').innerHTML = battle.b.team.map(c => monCard(c)).join('');
  $('playerRow').innerHTML = battle.a.team.map(c => monCard(c)).join('');
  uiEnemy = [...$('enemyRow').querySelectorAll('.card')];
  uiPlayer = [...$('playerRow').querySelectorAll('.card')];
  $('log').innerHTML = '';
  renderedLog = 0;
  awarded = false;
  $('battleStatus').textContent = `Wild ${sp.name} appeared!`;
  lastTs = 0;
  if (battleLoop) clearInterval(battleLoop);
  battleLoop = setInterval(tickBattle, 16);
  updateBattleCards();
}

let uiEnemy=[], uiPlayer=[], renderedLog=0, awarded=false, battleLoop=null;

function monCard(c){
  return `<div class="card" data-name="${c.name}">
    <div class="name">${c.name} <span class="muted">Lv${c.level}</span></div>
    ${typeBadge(c.type)}
    <div class="bar"><i style="width:100%"></i></div>
    <div class="muted" style="font-size:11px" class="hp">${c.hp}/${c.maxHp}</div>
  </div>`;
}
function updateBattleCards(){
  if (!battle) return;
  const sides = [{side:battle.b, cards:uiEnemy}, {side:battle.a, cards:uiPlayer}];
  sides.forEach(({side,cards})=>{
    side.team.forEach((c,i)=>{
      const card = cards[i]; if(!card) return;
      const pct = Math.max(0, c.hp/c.maxHp*100);
      const bar = card.querySelector('.bar i');
      if (bar) bar.style.width = pct+'%';
      const hp = card.querySelector('.muted'); // not ideal but ok
    });
  });
  // log
  const logEl = $('log');
  if (battle.log.length < renderedLog){ logEl.innerHTML=''; renderedLog=0; }
  for (let i=renderedLog;i<battle.log.length;i++){
    const e = battle.log[i];
    const div = document.createElement('div');
    div.style.padding='2px 0'; div.style.borderBottom='1px solid rgba(255,255,255,.04)';
    div.textContent = `${e.t.toFixed(1)}s  ${e.text}`;
    logEl.appendChild(div);
  }
  renderedLog = battle.log.length;
  logEl.scrollTop = logEl.scrollHeight;
}
function tickBattle(){
  if (!battle || paused || battle.over) { if (battle && battle.over && !awarded) finishBattle(); return; }
  const now = performance.now();
  if (!lastTs) lastTs = now;
  let dt = Math.min(0.05, (now-lastTs)/1000); lastTs = now;
  stepBattle(battle, dt*speed);
  updateBattleCards();
  if (battle.over && !awarded) finishBattle();
}
function finishBattle(){
  if (awarded || !battle) return;
  awarded = true;
  if (battleLoop) { clearInterval(battleLoop); battleLoop = null; }
  const win = battle.winner === 'a';
  if (win) state.wins++; else state.losses++;
  // rewards
  const loc = locationById(state.location);
  if (win){
    state.coins += loc ? (loc.coins||0) : 10;
    // catch the wild creature (first enemy instance)
    const enemyInstId = battle.b.team[0].instId;
    const enemyInst = state.instances[enemyInstId];
    if (enemyInst){
      state.dex[enemyInst.species] = state.dex[enemyInst.species] || {seen:true,caught:false};
      state.dex[enemyInst.species].caught = true;
      // award exp to team
      const baseExp = 20 + (inst(state.team[0])?inst(state.team[0]).level:5)*2;
      state.team.forEach(id => {
        const i = state.instances[id];
        if (!i) return;
        i.exp += baseExp;
        while (i.level < 60 && i.exp >= expToNext(i.level)){ i.exp -= expToNext(i.level); i.level++; }
      });
      // move caught creature to box
      if (!state.box.includes(enemyInstId)) state.box.push(enemyInstId);
      toast(`Caught ${species(enemyInst.species).name}! +${loc?loc.coins||0:10} coins`);
    }
  } else {
    // small participation exp
    state.team.forEach(id => { const i = state.instances[id]; if (i) i.exp += 5; });
    toast('Defeat…');
  }
  updateHeader();
  writeSave();
  $('battleStatus').textContent = win ? 'Victory! Creature caught.' : 'Defeat.';
  // remove enemy instance from? keep in box
}

// ---------- Map screen ----------
function renderMapScreen(){
  const el = $('screen-map');
  const locs = allLocations();
  el.innerHTML = `<div class="panel"><h2>Map</h2><div class="muted">Choose a location. Routes have wild encounters.</div></div>
    <div class="panel"><h2>Locations</h2><div id="locList"></div></div>`;
  const list = $('locList');
  locs.forEach(l => {
    const d = document.createElement('div');
    d.className = 'loc' + (l.id === state.location ? ' active' : '');
    d.innerHTML = `<div class="title">${l.name} ${l.type==='town'?'(Town)':'(Route, Lv≤'+(l.levelCap||'—')+')'}</div><div class="desc">${l.desc}</div>`;
    d.onclick = () => { state.location = l.id; updateHeader(); writeSave(); renderMapScreen(); toast('Traveled to '+l.name); };
    list.appendChild(d);
  });
}

// ---------- PC screen ----------
function renderPCScreen(){
  const el = $('screen-pc');
  el.innerHTML = `<div class="panel"><h2>PC Box</h2><div class="muted">Caught creatures. Click to add to team (max 6).</div><div class="grid" id="boxGrid"></div></div>`;
  const grid = $('boxGrid');
  if (state.box.length === 0) { grid.innerHTML = '<div class="muted">No creatures in box yet.</div>'; return; }
  state.box.forEach(id => {
    const i = inst(id); const sp = species(i.species);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="name">${sp.name} <span class="muted">Lv${i.level}</span></div>${typeBadge(sp.type)}<div class="muted" style="font-size:11px">${i.moves.join(', ')}</div><button class="btn" style="margin-top:6px;font-size:11px" ${state.team.length>=6?'disabled':''}>Add to team</button>`;
    card.querySelector('button').onclick = () => {
      if (state.team.length >= 6) { toast('Team full.'); return; }
      state.team.push(id);
      state.box = state.box.filter(x=>x!==id);
      writeSave(); renderPCScreen(); renderTeamScreen(); toast(sp.name+' added to team.');
    };
    grid.appendChild(card);
  });
}

// ---------- Dex screen ----------
function renderDexScreen(){
  const el = $('screen-dex');
  const caught = SPECIES.filter(s => state.dex[s.id] && state.dex[s.id].caught).length;
  const seen = SPECIES.filter(s => state.dex[s.id] && state.dex[s.id].seen).length;
  el.innerHTML = `<div class="panel"><h2>Pokédex</h2><div class="muted">Seen ${seen} / ${SPECIES.length} · Caught ${caught} / ${SPECIES.length}</div><div class="grid" id="dexGrid"></div></div>`;
  const grid = $('dexGrid');
  SPECIES.forEach(s => {
    const d = state.dex[s.id] || { seen:false, caught:false };
    const card = document.createElement('div');
    card.className = 'card';
    card.style.opacity = d.seen ? 1 : 0.35;
    card.innerHTML = `<div class="name">${d.seen ? s.name : '???'}</div>${d.seen ? typeBadge(s.type) : ''}<div class="muted" style="font-size:11px">${d.caught ? 'Caught' : (d.seen ? 'Seen' : 'Unknown')}</div>`;
    grid.appendChild(card);
  });
}

// ---------- Team screen ----------
function renderTeamScreen(){
  const el = $('screen-team');
  el.innerHTML = `<div class="panel"><h2>Your team (${state.team.length}/6)</h2><div class="grid" id="teamGrid"></div></div>
    <div class="panel"><h2>Box (quick)</h2><div class="muted">Use PC screen to manage.</div></div>`;
  const grid = $('teamGrid');
  state.team.forEach((id, idx) => {
    const i = inst(id); const sp = species(i.species);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="name">${sp.name} <span class="muted">Lv${i.level}</span></div>${typeBadge(sp.type)}<div class="muted" style="font-size:11px">${i.moves.join(', ')}</div><button class="btn danger" style="margin-top:6px;font-size:11px">Remove</button>`;
    card.querySelector('button').onclick = () => {
      state.team.splice(idx,1);
      state.box.push(id);
      writeSave(); renderTeamScreen(); renderPCScreen(); toast(sp.name+' moved to box.');
    };
    grid.appendChild(card);
  });
  if (state.team.length === 0) grid.innerHTML = '<div class="muted">No team members. Add from PC.</div>';
}

// ---------- Settings screen ----------
function renderSettingsScreen(){
  const el = $('screen-settings');
  el.innerHTML = `<div class="panel"><h2>Settings</h2>
    <div class="row"><button class="btn" id="muteBtn">${state.settings.mute?'Unmute':'Mute'}</button>
    <button class="btn" id="clearSaveBtn">Reset save</button>
    <button class="btn" id="exportBtn">Download save JSON</button></div>
    <div class="muted" style="margin-top:8px">Server: ${serverAvailable?'online (local JSON)':'offline (IndexedDB only)'}</div>
    <div class="muted">Storage: data/save.json (+ backups in data/backups/)</div>
  </div>`;
  $('muteBtn').onclick = () => { state.settings.mute = !state.settings.mute; writeSave(); renderSettingsScreen(); };
  $('clearSaveBtn').onclick = () => { if (!confirm('Reset all progress?')) return; state = newGame(); writeSave(); updateHeader(); showScreen('battle'); toast('Save reset.'); };
  $('exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify(state,null,2)], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'pokefight-save.json'; a.click();
  };
}

// ---------- boot ----------
async function boot(){
  await loadData();
  await idbOpen();
  const saved = await readSave();
  state = saved ? migrateSave(saved) : newGame();
  if (!state.team.length && state.box.length) { /* keep */ }
  if (state.team.length === 0 && Object.keys(state.instances).length === 0) {
    // seed a starter creature into box
    const starterId = 'c_' + Date.now();
    state.instances[starterId] = { species: SPECIES[0].id, level:5, exp:0, moves: SPECIES[0].moves.slice() };
    state.box.push(starterId);
    state.dex[SPECIES[0].id] = { seen:true, caught:true };
  }
  updateHeader();
  showScreen('battle');
  // auto-save every 30s
  setInterval(() => { if (state) writeSave(); }, 30000);
}
boot();