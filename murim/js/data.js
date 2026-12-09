/* Shared data for the murim duel game. */
window.M = window.M || {};

M.CATS = {
  sword:  { name: "Sword",  color: "#c9d6ff", icon: "⚔" },
  fist:   { name: "Fist",   color: "#ffb38a", icon: "✊" },
  palm:   { name: "Palm",   color: "#9fe8c9", icon: "✋" },
  finger: { name: "Finger", color: "#e0b3ff", icon: "☝" },
  blade:  { name: "Blade",  color: "#ffd36e", icon: "🗡" },
  inner:  { name: "Inner",  color: "#8fd8d0", icon: "☯" }
};

/* Each attacking category beats the next in the ring. */
M.BEATS = { sword: "fist", fist: "palm", palm: "finger", finger: "blade", blade: "sword" };

M.STARTING = ["slash", "ironfist", "palmstrike", "lightstep"];

/*
 * kind: attack (default) | breath | heal | guard | focus
 * effect (attacks): bleed | burn | weaken | drain | guardBreak
 * tier: 1..3 — higher tiers unlock as the trial advances
 */
M.TECH = {
  /* ---- swords ---- */
  slash:        { name: "Slash",               cat: "sword", power: 18, cost: 8,  tier: 1 },
  pierce:       { name: "Pierce",              cat: "sword", power: 22, cost: 10, tier: 1 },
  whirlwind:    { name: "Whirlwind",           cat: "sword", power: 26, cost: 14, tier: 1 },
  flyingswallow:{ name: "Flying Swallow Thrust", cat: "sword", power: 20, cost: 9, tier: 2, effect: "bleed" },
  plumrain:     { name: "Plum Rain",           cat: "sword", power: 28, cost: 15, tier: 2 },
  heavenedge:   { name: "Heaven's Edge",       cat: "sword", power: 34, cost: 20, tier: 3 },
  swordheart:   { name: "Sword Heart",         cat: "sword", power: 36, cost: 22, tier: 3, effect: "guardBreak" },

  /* ---- fists ---- */
  ironfist:     { name: "Iron Fist",           cat: "fist",  power: 16, cost: 7,  tier: 1 },
  crush:        { name: "Crushing Blow",       cat: "fist",  power: 20, cost: 9,  tier: 1 },
  barrage:      { name: "Storm Barrage",       cat: "fist",  power: 24, cost: 12, tier: 2 },
  tigerfang:    { name: "Tiger Fang",          cat: "fist",  power: 26, cost: 13, tier: 2, effect: "bleed" },
  dragonfist:   { name: "Dragon Fist",         cat: "fist",  power: 32, cost: 18, tier: 3 },
  avalanche:    { name: "Avalanche Fist",      cat: "fist",  power: 30, cost: 17, tier: 3, effect: "weaken" },

  /* ---- palms ---- */
  palmstrike:   { name: "Palm Strike",         cat: "palm",  power: 15, cost: 6,  tier: 1 },
  cloudpalm:    { name: "Cloud Palm",          cat: "palm",  power: 19, cost: 8,  tier: 1 },
  shockwave:    { name: "Shockwave Palm",      cat: "palm",  power: 23, cost: 11, tier: 2 },
  cloudsplit:   { name: "Cloud-Splitting Palm",cat: "palm",  power: 27, cost: 14, tier: 2, effect: "weaken" },
  buddhapalm:   { name: "Buddha's Palm",       cat: "palm",  power: 30, cost: 17, tier: 3 },
  heartseize:   { name: "Heart-Seizing Palm",  cat: "palm",  power: 31, cost: 18, tier: 3, effect: "drain" },

  /* ---- fingers ---- */
  point:        { name: "Pressure Point",      cat: "finger", power: 14, cost: 5,  tier: 1 },
  meridian:     { name: "Meridian Snap",       cat: "finger", power: 18, cost: 7,  tier: 1 },
  needle:       { name: "Needle Finger",       cat: "finger", power: 21, cost: 9,  tier: 2 },
  goldenneedle: { name: "Golden Needle",       cat: "finger", power: 23, cost: 10, tier: 2, effect: "bleed" },
  sealingtouch: { name: "Sealing Touch",       cat: "finger", power: 26, cost: 13, tier: 3, effect: "weaken" },
  deathtouch:   { name: "Death Touch",         cat: "finger", power: 28, cost: 16, tier: 3 },

  /* ---- blades ---- */
  cut:          { name: "Quick Cut",           cat: "blade", power: 17, cost: 7,  tier: 1 },
  sever:        { name: "Sever",               cat: "blade", power: 21, cost: 9,  tier: 1 },
  rend:         { name: "Rending Blade",       cat: "blade", power: 25, cost: 12, tier: 2 },
  whirlingsaber:{ name: "Whirling Saber",      cat: "blade", power: 28, cost: 14, tier: 2, effect: "bleed" },
  shadowblade:  { name: "Shadow Blade",        cat: "blade", power: 33, cost: 19, tier: 3 },
  executioner:  { name: "Executioner's Cut",   cat: "blade", power: 35, cost: 20, tier: 3, effect: "guardBreak" },

  /* ---- breathing ---- */
  turtleneck:   { name: "Turtle Breath",       kind: "breath", cat: "inner", cost: 0,  recover: 24, mitigate: 0.85, tier: 1 },
  microorbit:   { name: "Microcosmic Orbit",   kind: "breath", cat: "inner", cost: 0,  recover: 18, cleanse: true, mitigate: 0.85, tier: 2 },
  ninebreath:   { name: "Ninefold Breath",     kind: "breath", cat: "inner", cost: 0,  recover: 36, mitigate: 0.80, tier: 3 },

  /* ---- recovery ---- */
  closewounds:  { name: "Closing the Wounds",  kind: "heal", cat: "inner", cost: 12, heal: 22, mitigate: 0.90, tier: 1 },
  meridianflush:{ name: "Meridian Flush",      kind: "heal", cat: "inner", cost: 18, heal: 26, cleanse: true, mitigate: 0.85, tier: 2 },
  ironshirt:    { name: "Iron Shirt",          kind: "guard", cat: "inner", cost: 14, guard: 1, heal: 10, mitigate: 0.55, tier: 2 },

  /* ---- guard stances ---- */
  goldenbell:   { name: "Golden Bell Cover",   kind: "guard", cat: "inner", cost: 10, guard: 1, mitigate: 0.50, tier: 1 },
  rootedstance: { name: "Rooted Stance",       kind: "guard", cat: "inner", cost: 16, guard: 1, mitigate: 0.40, tier: 3 },

  /* ---- focus ---- */
  onepoint:     { name: "One-Point Mind",      kind: "focus", cat: "inner", cost: 9,  focus: 1, mitigate: 0.85, tier: 1 },
  killingintent:{ name: "Killing Intent",      kind: "focus", cat: "inner", cost: 14, focus: 1, mitigate: 0.80, tier: 2 }
};

M.RIVALS = [
  {
    name: "Bandit Scout", title: "Mountain Pass", hp: 88, qi: 68, bg: "pass", stance: "aggressive",
    techs: ["slash", "ironfist", "goldenbell", "lightstep"],
    intro: "A scarred lookout who fights for coin, not honour.",
    avatar: { skin: "#c99570", hair: "#231c18", robe: "#4a3b2f", style: "wild", accessory: "none", beard: "stubble", scar: true }
  },
  {
    name: "Rogue Blade", title: "Drifting Swordsman", hp: 88, qi: 70, bg: "bamboo",
    techs: ["cut", "needle", "turtleneck", "lightstep"],
    intro: "A wanderer with a chipped blade and no sect to call home.",
    avatar: { skin: "#d8ab84", hair: "#181818", robe: "#38424f", style: "long", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Iron Monk", title: "Shaolin Wanderer", hp: 130, qi: 100, bg: "temple", stance: "guarded", treasure: "strawrobe",
    techs: ["ironfist", "palmstrike", "crush", "goldenbell", "closewounds"],
    intro: "He tempers his body like steel and strikes like a falling wall.",
    phases: [{ at: 0.5, name: "Iron Monk · Awakened", qi: 30, stance: "aggressive", techs: ["avalanche", "rootedstance"], line: "The monk exhales steam. His skin darkens like cooling iron — the awakening begins." }],
    avatar: { skin: "#c9a07a", hair: "#000000", robe: "#6b4a2b", style: "bald", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Silent Fingers", title: "Poison Hall", hp: 126, qi: 98, bg: "poison",
    techs: ["point", "needle", "meridian", "goldenneedle", "lightstep"],
    intro: "One touch is a promise. He never needs a second.",
    avatar: { skin: "#e0c1a0", hair: "#2a1f33", robe: "#4b2a5a", style: "braid", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Twin Palm Adept", title: "Cloud Sect", hp: 186, qi: 136, bg: "cloud",
    techs: ["shockwave", "cloudpalm", "palmstrike", "cloudsplit", "turtleneck", "onepoint", "swallowskim"],
    intro: "Both palms move as one, like clouds folding over a mountain.",
    avatar: { skin: "#d9b48c", hair: "#3a2c22", robe: "#2f5d5a", style: "topknot", accessory: "headband", beard: "none", scar: false }
  },
  {
    name: "Crimson Swordsman", title: "Blood Plum Blossom", hp: 198, qi: 146, bg: "plum", treasure: "willowblade",
    techs: ["pierce", "whirlwind", "heavenedge", "flyingswallow", "plumrain", "swallowskim"],
    intro: "His blade leaves plum-red petals in the air and nothing else.",
    phases: [{ at: 0.5, name: "Crimson Swordsman · Blood Frenzy", qi: 30, stance: "aggressive", techs: ["swordheart"], line: "Petals scatter as his blade drinks its own master's blood. The frenzy takes hold." }],
    avatar: { skin: "#d2a17c", hair: "#4a1212", robe: "#7a2222", style: "long", accessory: "headband", beard: "none", scar: true }
  },
  {
    name: "Shadow Blade", title: "Night Market", hp: 180, qi: 140, bg: "night",
    techs: ["rend", "sever", "shadowblade", "cut", "whirlingsaber", "killingintent", "shadowstride"],
    intro: "You will hear the cut before you see the hand that made it.",
    avatar: { skin: "#b98a66", hair: "#101010", robe: "#23252e", style: "hood", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Venom Sage", title: "Five Venoms Hall", hp: 172, qi: 136, bg: "swamp",
    techs: ["goldenneedle", "needle", "deathtouch", "meridian", "sealingtouch", "meridianflush", "lightstep"],
    intro: "Every breath he takes is a poison he has already survived.",
    avatar: { skin: "#cba37f", hair: "#1c2a1c", robe: "#2f4a2f", style: "long", accessory: "none", beard: "long", scar: true }
  },
  {
    name: "Sword Saint", title: "Frozen Peak", hp: 194, qi: 146, bg: "snow", stance: "aggressive", treasure: "cloudsilk",
    techs: ["swordheart", "plumrain", "heavenedge", "flyingswallow", "onepoint", "rootedstance", "cloudstep"],
    intro: "He has not drawn his sword in twenty years. It has not dulled.",
    phases: [{ at: 0.55, name: "Sword Saint · Frozen Heart", qi: 35, stance: "aggressive", techs: ["rootedstance", "swordheart"], line: "Frost climbs the peak. The saint opens both eyes — the first time in twenty years." }],
    avatar: { skin: "#e3c8ae", hair: "#d8d8d8", robe: "#2b3d5c", style: "long", accessory: "none", beard: "long", scar: false }
  },
  {
    name: "Demon Cult Elder", title: "Tenth Gate", hp: 182, qi: 142, bg: "demon", stance: "balanced", treasure: "jadeamulet",
    techs: ["dragonfist", "buddhapalm", "deathtouch", "shadowblade", "heavenedge", "goldenbell", "ninebreath", "shadowstride"],
    intro: "The tenth gate of the trial. He has broken better fighters than you.",
    phases: [
      { at: 0.66, name: "Demon Elder · First Seal Broken", qi: 25, techs: ["shadowblade"], line: "The elder tears a paper seal from his chest. Black qi floods the arena." },
      { at: 0.33, name: "Demon Elder · True Form", qi: 30, maxQi: 20, stance: "aggressive", techs: ["buddhapalm"], line: "The second seal breaks. What stands before you is no longer entirely a man." }
    ],
    avatar: { skin: "#cbb096", hair: "#e8e3d6", robe: "#3a1220", style: "long", accessory: "none", beard: "long", scar: true }
  },

  /* ---- the deeper trial, stages 11-20 ----------------------------------
     Past stage 10 the player is near the top of the realm tree, so these
     rivals carry 200-300 HP and mixed tier-3 kits. The trial rewards in
     M.TRIAL slow down here, so a late win pays more than stage 10 but not
     by the same steep step as the first ten stages. */
  {
    name: "River Fang", title: "Wandering Duelist", hp: 212, qi: 154, bg: "bamboo", stance: "balanced", treasure: "ironrod",
    techs: ["rend", "cloudpalm", "whirlingsaber", "turtleneck", "swallowskim", "onepoint"],
    intro: "He has fought in every river town between here and the sea, and lost only twice.",
    avatar: { skin: "#c99570", hair: "#2a1f33", robe: "#2f5d5a", style: "long", accessory: "headband", beard: "none", scar: false }
  },
  {
    name: "Ash Monk", title: "Burnt Temple", hp: 222, qi: 156, bg: "temple", stance: "guarded",
    techs: ["avalanche", "goldenbell", "turtleneck", "rootedstance", "ironfist", "crush"],
    intro: "His temple burned with him inside it. What walked out no longer feels pain.",
    avatar: { skin: "#b98a66", hair: "#000000", robe: "#4a3b2f", style: "bald", accessory: "none", beard: "stubble", scar: true }
  },
  {
    name: "White Crane", title: "Crane Hall Enforcer", hp: 232, qi: 160, bg: "cloud", stance: "balanced",
    techs: ["shockwave", "cloudsplit", "buddhapalm", "cloudpalm", "swallowskim", "onepoint"],
    intro: "One wing of her robe never touches the ground. Neither does her palm.",
    avatar: { skin: "#e2b98f", hair: "#231c18", robe: "#2f5d5a", style: "topknot", accessory: "headband", beard: "none", scar: false }
  },
  {
    name: "Ash Widow", title: "Poison Hall Matron", hp: 242, qi: 164, bg: "poison", stance: "balanced", treasure: "needlebox",
    techs: ["deathtouch", "sealingtouch", "goldenneedle", "meridianflush", "shadowstride", "killingintent"],
    intro: "She buried four husbands. Each one taught her a different poison.",
    phases: [{ at: 0.5, name: "Ash Widow · Hundred Venoms", qi: 30, stance: "aggressive", techs: ["deathtouch", "sealingtouch"], line: "She opens a lacquer box at her belt. The air turns the colour of old tea." }],
    avatar: { skin: "#d2a17c", hair: "#2a1f33", robe: "#4b2a5a", style: "braid", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Nine Coins", title: "Night Market Champion", hp: 252, qi: 168, bg: "night", stance: "aggressive",
    techs: ["shadowblade", "whirlingsaber", "executioner", "sever", "killingintent", "shadowstride", "onepoint"],
    intro: "He bets nine coins on every fight, his own included. He has never lost the bet.",
    avatar: { skin: "#c99570", hair: "#101010", robe: "#23252e", style: "wild", accessory: "none", beard: "stubble", scar: true }
  },
  {
    name: "Frost Lotus", title: "Frozen Peak Disciple", hp: 264, qi: 172, bg: "snow", stance: "balanced",
    techs: ["heavenedge", "plumrain", "flyingswallow", "swordheart", "rootedstance", "cloudstep"],
    intro: "She learned the sword on a peak where the air cuts before the blade does.",
    avatar: { skin: "#e3c8ae", hair: "#d8d8d8", robe: "#2b3d5c", style: "long", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Red Kite", title: "Escort Captain", hp: 274, qi: 176, bg: "pass", stance: "guarded", treasure: "turtlehide",
    techs: ["executioner", "rend", "sever", "whirlingsaber", "goldenbell", "swallowskim"],
    intro: "He has brought every caravan through the pass but one. He does not speak of that one.",
    avatar: { skin: "#b98a66", hair: "#3a2c22", robe: "#7a2222", style: "wild", accessory: "headband", beard: "long", scar: true }
  },
  {
    name: "Weeping Plum Abbess", title: "Plum Blossom Shrine", hp: 284, qi: 180, bg: "plum", stance: "balanced", treasure: "bloodpearl",
    techs: ["heartseize", "buddhapalm", "cloudsplit", "shockwave", "ninebreath", "killingintent"],
    intro: "Her shrine keeps no gods, only the names of everyone she has faced.",
    phases: [{ at: 0.5, name: "Abbess · Petal Storm", qi: 30, stance: "aggressive", techs: ["buddhapalm", "heartseize"], line: "The plum trees around the shrine let go at once. Every petal turns toward you." }],
    avatar: { skin: "#e0c1a0", hair: "#231c18", robe: "#5c1e2c", style: "topknot", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Black Crane", title: "Demon Sect Assassin", hp: 296, qi: 186, bg: "swamp", stance: "aggressive", treasure: "frostedge",
    techs: ["shadowblade", "deathtouch", "sealingtouch", "rend", "executioner", "killingintent", "shadowstride"],
    intro: "He signs his work with a single black feather. No one has lived to read the rest.",
    phases: [{ at: 0.6, name: "Black Crane · Night Kill", qi: 25, techs: ["executioner", "deathtouch"], line: "The lanterns go out one by one. Only his breathing stays where it was." }],
    avatar: { skin: "#a8794f", hair: "#101010", robe: "#23252e", style: "hood", accessory: "none", beard: "none", scar: true }
  },
  {
    name: "The Nameless Sovereign", title: "End of the Trial", hp: 320, qi: 202, bg: "demon", stance: "balanced", treasure: "tigerseal",
    techs: ["dragonfist", "swordheart", "buddhapalm", "deathtouch", "executioner", "goldenbell", "ninebreath", "shadowstride"],
    intro: "No sect claims him and no grave waits for him. The trial ends where he stands.",
    phases: [
      { at: 0.66, name: "Sovereign · First Seal", qi: 25, techs: ["swordheart", "dragonfist"], line: "He removes a glove. Under it, a seal older than the forest begins to break." },
      { at: 0.33, name: "Sovereign · True Name", qi: 30, maxQi: 20, stance: "aggressive", techs: ["executioner", "buddhapalm"], line: "The second seal breaks, and the arena forgets your name. He does not." }
    ],
    avatar: { skin: "#cbb096", hair: "#e8e3d6", robe: "#3a1220", style: "long", accessory: "none", beard: "long", scar: true }
  }
];

/* Trial rewards: steep through the first ten stages, then a slower step, so a
   stage-20 win pays more than stage 10 without out-earning the ladder. */
M.TRIAL = {
  fastStages: 10,
  purse: 20, purseStep: 5, latePurseStep: 3,
  xp: 80, xpStep: 30, lateXpStep: 10,
  face: 6, faceStep: 2, faceCap: 40
};

M.STANCES = {
  aggressive: { name: "Aggressive", icon: "攻", deal: 1.15, take: 1.10, desc: "+15% damage dealt, +10% taken" },
  balanced:   { name: "Balanced",   icon: "和", deal: 1.00, take: 1.00, desc: "No strengths, no openings" },
  guarded:    { name: "Guarded",    icon: "守", deal: 0.90, take: 0.85, desc: "-15% damage taken, -10% dealt" }
};

/* School ultimates — only reachable at 100 Flow, never learned or drafted. */
M.TECH.ultsword  = { name: "Ten Thousand Graves",   cat: "sword",  power: 52, cost: 23, tier: 3, ult: true, effect: "bleed" };
M.TECH.ultfist   = { name: "Heaven-Shattering Fist",cat: "fist",   power: 50, cost: 22, tier: 3, ult: true, effect: "weaken" };
M.TECH.ultpalm   = { name: "Buddha Descends",       cat: "palm",   power: 48, cost: 22, tier: 3, ult: true, effect: "drain" };
M.TECH.ultfinger = { name: "Thousand Needle Rain",  cat: "finger", power: 46, cost: 20, tier: 3, ult: true, effect: "bleed" };
M.TECH.ultblade  = { name: "Executioner's Verdict", cat: "blade",  power: 54, cost: 24, tier: 3, ult: true, effect: "guardBreak" };

/* Style arts: taught by a sect master, never offered by a draft or the peddler. */
M.TECH.swordfall = { name: "Falling Sword Rain",      cat: "sword", power: 33, cost: 17, tier: 3, sectOnly: true };
M.TECH.palmdrop  = { name: "Mountain-Returning Palm", cat: "palm",  power: 32, cost: 16, tier: 3, sectOnly: true, effect: "weaken" };
M.TECH.fistquake = { name: "Earth-Splitting Fist",    cat: "fist",  power: 33, cost: 17, tier: 3, sectOnly: true, effect: "guardBreak" };

/* Movement arts (qinggong) — passive dodge training, ranks improve evasion. */
M.TECH.lightstep     = { name: "Light Step",        kind: "move", cat: "inner", cost: 0, tier: 1 };
M.TECH.swallowskim   = { name: "Swallow Skim",      kind: "move", cat: "inner", cost: 0, tier: 2 };
M.TECH.cloudstep     = { name: "Cloud Step",        kind: "move", cat: "inner", cost: 0, tier: 3 };
M.TECH.shadowstride  = { name: "Shadowless Stride", kind: "move", cat: "inner", cost: 0, tier: 3 };

M.DODGE = { base: 12, defWeight: 8, atkWeight: 5, min: 5, max: 65, cost: 3 };
M.GUARD = { cost: 4, mitigate: 0.45 };

M.ULT_BY_CAT = {
  sword: "ultsword",
  fist: "ultfist",
  palm: "ultpalm",
  finger: "ultfinger",
  blade: "ultblade"
};

/* Cultivation: 5 major realms × 3 minor stages (Early / Middle / Late). */
M.MINORS = ["Early", "Middle", "Late"];
M.MAJORS = [
  { name: "Body Tempering",      flavor: "Temper the flesh until bone rings like steel." },
  { name: "Meridian Opening",    flavor: "Open the twelve meridians and let qi flow." },
  { name: "Qi Gathering",        flavor: "Draw heaven and earth qi into the dantian." },
  { name: "Foundation Building", flavor: "Lay a foundation no tribulation can crack." },
  { name: "Core Formation",      flavor: "Forge the golden core and step beyond mortality." }
];
M.MAX_LEVEL = M.MAJORS.length * M.MINORS.length - 1; /* 14 */
M.isMajorGate = function (level) { return level % M.MINORS.length === M.MINORS.length - 1; };
M.realmAt = function (level) {
  const lv = Math.max(0, Math.min(M.MAX_LEVEL, level | 0));
  const major = Math.floor(lv / M.MINORS.length);
  const minor = lv % M.MINORS.length;
  return {
    level: lv,
    major: major,
    minor: minor,
    majorName: M.MAJORS[major].name,
    minorName: M.MINORS[minor],
    name: `${M.MAJORS[major].name} · ${M.MINORS[minor]}`,
    hp: 100 + 5 * lv,
    qi: 100 + 3 * lv,
    atGate: M.isMajorGate(lv) && lv < M.MAX_LEVEL
  };
};
M.xpNeeded = function (level) {
  const lv = Math.max(0, Math.min(M.MAX_LEVEL, level | 0));
  return 50 + 10 * lv;
};

/* Rare consumable that bypasses a major breakthrough. */
M.TOKEN = {
  name: "Heavenly Fate Token",
  desc: "A slip of fate stolen from the heavens. Consume it at a major realm gate to break through instantly.",
  dropChance: 0.05
};

/* Face — reputation earned in the martial forest. */
M.FACE = { max: 100, winBase: 6, winPerStage: 2, loss: 3, forfeit: 6, breakthrough: 10 };
M.FACE_RANKS = [
  { at: 0,  name: "Unknown",       discount: 0,  purse: 0 },
  { at: 20, name: "Noticed",       discount: 5,  purse: 0 },
  { at: 40, name: "Respected",     discount: 10, purse: 5 },
  { at: 65, name: "Renowned",      discount: 15, purse: 10 },
  { at: 85, name: "Living Legend", discount: 25, purse: 20 }
];

/* Sects: a permanent path, one point per victory, three lessons each. */
M.SECTS = {
  sword: {
    name: "Sword Pavilion", icon: "⚔", school: "sword", starter: "pierce",
    blurb: "One blade, one intent. The sharpest edge in the forest, with little room for anything else.",
    nodes: [
      { id: "edge", name: "Edge Familiarity", desc: "+8% sword damage", eff: { dmg: { sword: 0.08 } } },
      { id: "swordqi", name: "Sword Qi Circulation", desc: "+10 max Qi · +5% sword damage", eff: { qi: 10, dmg: { sword: 0.05 } } },
      { id: "oneblade", name: "One With the Blade", desc: "+15% sword damage · +5 dodge", eff: { dmg: { sword: 0.15 }, dodge: 5 } },
      { id: "swordwind", name: "Sword-Wind Steps", desc: "+3 dodge · movement arts gain +1 mastery from dodges and drills", eff: { dodge: 3, moveTrain: 1 } }
    ],
    master: { name: "Elder Bai", title: "Sword Pavilion Master" },
    style: {
      id: "petal", name: "Falling Petal Style", art: "swordfall",
      desc: "A second branch behind the master's gate. Three lessons, then the style's own art.",
      nodes: [
        { id: "petal1", name: "Petal Step", desc: "+6 max Qi · +3% sword damage", eff: { qi: 6, dmg: { sword: 0.03 } } },
        { id: "petal2", name: "Petal Guard", desc: "Take 4% less damage", eff: { take: 0.04 } },
        { id: "petal3", name: "Falling Sword Rain", desc: "Grants the art Falling Sword Rain", eff: { dmgAll: 0.02 }, art: "swordfall" }
      ]
    }
  },
  palm: {
    name: "Cloud Palm Sect", icon: "✋", school: "palm", starter: "cloudpalm",
    blurb: "Yield like cloud, return like thunder. A patient school of breath, healing and redirection.",
    nodes: [
      { id: "softness", name: "Cloud Softness", desc: "+12 max HP · +8% palm damage", eff: { hp: 12, dmg: { palm: 0.08 } } },
      { id: "cloudguard", name: "Cloud Guard", desc: "Guard reduces 8% more damage", eff: { guard: 0.08 } },
      { id: "emptypalm", name: "Empty Palm", desc: "+15% palm damage · healing arts restore 8 more HP", eff: { dmg: { palm: 0.15 }, heal: 8 } },
      { id: "cloudwalk", name: "Cloud-Walking", desc: "+4 dodge · movement arts gain +1 mastery from dodges and drills", eff: { dodge: 4, moveTrain: 1 } }
    ],
    master: { name: "Abbess Yun", title: "Cloud Palm Elder" },
    style: {
      id: "return", name: "Returning Cloud Style", art: "palmdrop",
      desc: "A second branch behind the master's gate. Three lessons, then the style's own art.",
      nodes: [
        { id: "return1", name: "Returning Breath", desc: "+10 max Qi", eff: { qi: 10 } },
        { id: "return2", name: "Soft Reprisal", desc: "Healing arts restore 8 more HP · +3% palm damage", eff: { heal: 8, dmg: { palm: 0.03 } } },
        { id: "return3", name: "Mountain-Returning Palm", desc: "Grants the art Mountain-Returning Palm", eff: { dmgAll: 0.02 }, art: "palmdrop" }
      ]
    }
  },
  fist: {
    name: "Iron Fist Temple", icon: "✊", school: "fist", starter: "crush",
    blurb: "Break the body, then rebuild it. Endurance and the strength to end a fight in one blow.",
    nodes: [
      { id: "ironbody", name: "Iron Body", desc: "+15 max HP", eff: { hp: 15 } },
      { id: "ironwill", name: "Iron Will", desc: "+8% fist damage · +2 dodge", eff: { dmg: { fist: 0.08 }, dodge: 2 } },
      { id: "breakmountain", name: "Break the Mountain", desc: "+12% fist damage · take 10% less damage below 40% HP", eff: { dmg: { fist: 0.12 }, lowHp: 0.10 } },
      { id: "swiftroot", name: "Rooted Then Swift", desc: "+2 dodge · movement arts gain +1 mastery from dodges and drills", eff: { dodge: 2, moveTrain: 1 } }
    ],
    master: { name: "Iron Abbot Kang", title: "Iron Fist Abbot" },
    style: {
      id: "quake", name: "Earthquake Style", art: "fistquake",
      desc: "A second branch behind the master's gate. Three lessons, then the style's own art.",
      nodes: [
        { id: "quake1", name: "Stone Stance", desc: "+14 max HP · take 3% less damage", eff: { hp: 14, take: 0.03 } },
        { id: "quake2", name: "Fault Line", desc: "+5% fist damage · +2 dodge", eff: { dmg: { fist: 0.05 }, dodge: 2 } },
        { id: "quake3", name: "Earth-Splitting Fist", desc: "Grants the art Earth-Splitting Fist", eff: { dmgAll: 0.02 }, art: "fistquake" }
      ]
    }
  }
};
M.SECT_POINTS_PER_WIN = 1;

/* Training yard: coin drills that add movement mastery to a chosen art. */
M.TRAINING = { perWin: 2, costs: [10, 15, 25] };

/* Manuals: a peddler's rotating stock of scarce techniques bought with coins.
   A bought volume is an unread item on the shelf; reading it teaches the art. */
M.MANUAL = {
  slots: 3, basePrice: 26, tierPrice: 22, moveExtra: 10,
  readDrills: 1,
  rareTier: 3, rareFace: 40
};

/* Items: one generic inventory. Ids are defined by whichever system issues them. */
M.ITEM = { maxStack: 99, manualPrefix: "manual:" };

/* Screens the router can show outside a duel. Implementations live in js/views.js. */
M.VIEWS = ["home", "arena", "ladder"];
M.VIEW_LABELS = { home: "Home", arena: "Arena", ladder: "Ladder" };

/* The arena: one-duel contracts under a rule, and a bracket of four.
   A contract pays coins, XP, face and a sect point when its rule is kept.
   A rule that takes a defence away also takes strength off the challenger (rival),
   so the contract is a harder read, not a lost fight. */
M.CONTRACTS = [
  { id: "nododge", name: "Blade Only", rule: "nododge", bg: "temple", rival: 1,
    desc: "No dodging. Answer every strike with an art or with Guard.",
    coins: 30, xp: 28, face: 4, drills: 1 },
  { id: "noguard", name: "No Shield", rule: "noguard", bg: "bamboo", rival: 0.8,
    desc: "No Guard. Read the strike with an art, or slip it with a dodge.",
    coins: 34, xp: 30, face: 4, drills: 1 },
  { id: "swift", name: "Swift Kill", rule: "swift", turns: 12, bg: "night", rival: 0.85,
    desc: "Win inside twelve of your turns. A longer fight fails the contract.",
    coins: 44, xp: 36, face: 6, drills: 2 }
];

/* Alchemy: spirit herbs drop from wins, and a pill is a permanent stat gain.
   Every pill has a cap, so coins buy a floor of power, never a runaway. */
M.HERB = { name: "Spirit Herb", dropChance: 0.45, price: 18 };
M.PILLS = [
  { id: "bone",   name: "Iron Bone Pill",        desc: "+10 max HP, permanently",        coins: 40, herbs: 2, max: 10, eff: { hp: 10 } },
  { id: "spirit", name: "Spirit Gathering Pill", desc: "+8 max Qi, permanently",         coins: 40, herbs: 2, max: 10, eff: { qi: 8 } },
  { id: "venom",  name: "Five Venom Pill",       desc: "+3% damage with every art",      coins: 70, herbs: 3, max: 6,  eff: { dmgAll: 0.03 } }
];

/* Spirit treasures: a weapon, a robe and a talisman slot. Each item is a
   permanent passive while it is worn, and one item fits each slot. Bosses and
   late trial stages drop their treasure on the first win. */
M.TREASURES = {
  slots: ["weapon", "armor", "talisman"],
  slotNames: { weapon: "Weapon", armor: "Robe", talisman: "Talisman" },
  grades: { Mortal: "#9aa5b8", Earth: "#8ee6a8", Heaven: "#f2d98c" },
  items: [
    { id: "willowblade", name: "Willow-Leaf Blade", slot: "weapon", grade: "Mortal", desc: "+8% sword damage", eff: { dmg: { sword: 0.08 } } },
    { id: "ironrod",     name: "Iron Cudgel",       slot: "weapon", grade: "Mortal", desc: "+8% fist damage", eff: { dmg: { fist: 0.08 } } },
    { id: "needlebox",   name: "Hidden Needle Box", slot: "weapon", grade: "Earth",  desc: "+7% finger damage · +3 dodge", eff: { dmg: { finger: 0.07 }, dodge: 3 } },
    { id: "frostedge",   name: "Frost Edge",        slot: "weapon", grade: "Heaven", desc: "+10% blade damage · +2% all damage", eff: { dmg: { blade: 0.10 }, dmgAll: 0.02 } },
    { id: "strawrobe",   name: "Straw Rain Cape",   slot: "armor",  grade: "Mortal", desc: "+10 max HP", eff: { hp: 10 } },
    { id: "cloudsilk",   name: "Cloud Silk Robe",   slot: "armor",  grade: "Earth",  desc: "+12 max HP · +12 max Qi", eff: { hp: 12, qi: 12 } },
    { id: "turtlehide",  name: "Black Turtle Hide", slot: "armor",  grade: "Heaven", desc: "Take 5% less damage", eff: { take: 0.05 } },
    { id: "jadeamulet",  name: "Jade Spirit Amulet",slot: "talisman", grade: "Mortal", desc: "+8 max Qi", eff: { qi: 8 } },
    { id: "bloodpearl",  name: "Blood Qi Pearl",    slot: "talisman", grade: "Earth",  desc: "Healing arts restore 6 more HP", eff: { heal: 6 } },
    { id: "tigerseal",   name: "Tiger Bone Seal",   slot: "talisman", grade: "Heaven", desc: "+3% damage with every art", eff: { dmgAll: 0.03 } }
  ]
};

/* Road rumors: a free tip that bends the next trial duel. One sits at a time,
   and a win turns up a fresh one for the stage ahead. */
M.RUMORS = {
  price: 10,
  list: [
    { id: "oldwound", name: "An old wound",  text: "A beggar says the next rival still limps from an old wound.", eff: { rivalHp: 0.9 } },
    { id: "surge",    name: "A war drum",    text: "A drummer in the square sets a rhythm that stays in your chest.", eff: { playerFlow: 25 } },
    { id: "overreach", name: "An angry guard", text: "A guard says the next rival fights angry today, and angry fighters open up.", eff: { rivalStance: "aggressive" } },
    { id: "shortqi",  name: "An empty palm",  text: "A drunk monk shows where the next rival keeps his qi — and where it is not.", eff: { rivalQi: 0.85 } }
  ]
};

/* A grudge: the trial rival who last put you on the floor waits for a rematch.
   Every further loss to that rival hardens them, so the debt grows with time. */
M.NEMESIS = {
  face: 10, purse: 30, pursePerStage: 6, xp: 60, xpPerStage: 12,
  boosts: 3, perBoost: 0.06
};

/* The tournament is a bracket of four: you fight the semi-final, then the final.
   Progress lives in the save, so a refresh mid-bracket does not lose the run. */
M.TOURNAMENT = { purse: 70, xp: 70, face: 10, drills: 2, xpRound: 20 };

/* The ladder: an endless board of ranked challengers generated from your rank.
   Challengers are matched to your realm, so rank is the difficulty, not raw stats.
   Difficulty and pay both stop at capRank (rank #9): past it every challenger is the
   same fight for the same purse, so no rank farms coins or XP forever. */
M.LADDER = {
  preview: 4,
  tierEvery: 4,
  hpFloor: 0.9, hpStep: 0.05, hpCap: 1.15,
  qiFloor: 0.9, qiStep: 0.03, qiCap: 1.1,
  capRank: 8,
  purse: 22, pursePerRank: 4,
  xp: 60, xpPerRank: 12,
  drills: 1,
  names: [
    "Black Crane", "Iron Widow", "Autumn Fang", "Grey Wolf",
    "Silent Bell", "Twin Rivers", "Red Kite", "Broken Spear",
    "Pale Tiger", "Nine Coins", "Cold Kettle", "Stone Lotus"
  ],
  titles: [
    "Ranked Challenger", "Drifting Blade", "Hall Enforcer", "Escort Captain",
    "Arena Regular", "Backstreet Champion", "Contender", "Wandering Fist"
  ],
  bgs: ["pass", "bamboo", "temple", "night", "plum", "cloud", "swamp", "snow", "poison", "demon"],
  styles: ["topknot", "long", "braid", "wild", "bald", "hood"]
};

/* Every art has a turn cooldown; repeated use builds proficiency that shortens it. */
M.COOLDOWN = {
  byTier: { 1: 2, 2: 3, 3: 4 },
  support: 2,
  ult: 5,
  gain: 2,
  max: 100,
  cuts: [{ at: 40, by: 1 }, { at: 80, by: 2 }]
};

/* The library: study an art you own between duels to build proficiency. */
M.STUDY = { gain: 4, costByTier: { 1: 10, 2: 16, 3: 24 }, perTenProf: 4 };

/* Insight: the lesson a failed tribulation leaves behind. Points persist in the
   save, so today's failure pays for a meridian tomorrow. */
M.INSIGHT = { perFail: 1, perRealm: 1, failCap: 3 };

/* The twelve meridians: one ordered chain bought with insight, each a permanent
   passive. Opening three lets qi be overdrawn in a duel. */
M.MERIDIAN = {
  cost: 1,
  overdrawAfter: 3,
  nodes: [
    { id: "lung",          name: "Lung Meridian",          desc: "+6 max Qi",                                  eff: { qi: 6 } },
    { id: "intestine",     name: "Large Intestine Meridian", desc: "+8 max HP",                                 eff: { hp: 8 } },
    { id: "stomach",       name: "Stomach Meridian",        desc: "+2% damage with every art",                  eff: { dmgAll: 0.02 } },
    { id: "spleen",        name: "Spleen Meridian",         desc: "Healing arts restore 6 more HP",            eff: { heal: 6 } },
    { id: "heart",         name: "Heart Meridian",          desc: "+2 dodge",                                  eff: { dodge: 2 } },
    { id: "smallintestine",name: "Small Intestine Meridian",desc: "+6 max Qi",                                  eff: { qi: 6 } },
    { id: "bladder",       name: "Bladder Meridian",        desc: "+10 max HP",                                 eff: { hp: 10 } },
    { id: "kidney",        name: "Kidney Meridian",         desc: "+3% damage with every art",                  eff: { dmgAll: 0.03 } },
    { id: "pericardium",   name: "Pericardium Meridian",    desc: "Take 4% less damage",                       eff: { take: 0.04 } },
    { id: "tripleburner",  name: "Triple Burner Meridian",  desc: "+8 max Qi · +2% damage",                    eff: { qi: 8, dmgAll: 0.02 } },
    { id: "gallbladder",   name: "Gallbladder Meridian",    desc: "+2 dodge · +3% damage",                     eff: { dodge: 2, dmgAll: 0.03 } },
    { id: "liver",         name: "Liver Meridian",          desc: "+12 max HP · +3% damage",                   eff: { hp: 12, dmgAll: 0.03 } }
  ]
};

/* Overdrawing qi is the risk side of the tree: it can pass the limit for one
   turn, but a failed draw leaves a deviation that follows you out of the duel. */
M.DEVIATION = {
  gain: 0.35, chance: 25, max: 3,
  qiCut: 0.08, dmgCut: 0.05,
  settleDrills: 1
};

M.AVATAR_COLORS = {
  skin: ["#f0c9a5", "#e2b98f", "#d2a17c", "#c99570", "#b98a66", "#a8794f"],
  hair: ["#101010", "#231c18", "#3a2c22", "#4a1212", "#2a1f33", "#8a8a8a", "#e8e3d6"],
  robe: ["#3d5a80", "#2f5d5a", "#6b4a2b", "#7a2222", "#4b2a5a", "#23252e", "#4a3b2f"]
};

M.DEFAULT_AVATAR = {
  skin: "#e2b98f", hair: "#231c18", robe: "#3d5a80",
  style: "topknot", accessory: "headband", beard: "none", scar: false
};
