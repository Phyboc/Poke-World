/* Shared data for the murim duel game. */
window.M = window.M || {};

M.CATS = {
  sword:  { name: "Sword",  color: "#c9d6ff", icon: "⚔" },
  fist:   { name: "Fist",   color: "#ffb38a", icon: "✊" },
  palm:   { name: "Palm",   color: "#9fe8c9", icon: "✋" },
  finger: { name: "Finger", color: "#e0b3ff", icon: "☝" },
  blade:  { name: "Blade",  color: "#ffd36e", icon: "🗡" }
};

/* Each category beats the next in the ring. */
M.BEATS = { sword: "fist", fist: "palm", palm: "finger", finger: "blade", blade: "sword" };

M.TECH = {
  slash:      { name: "Slash",           cat: "sword",  power: 18, cost: 8  },
  pierce:     { name: "Pierce",          cat: "sword",  power: 22, cost: 10 },
  whirlwind:  { name: "Whirlwind",       cat: "sword",  power: 26, cost: 14 },
  heavenedge: { name: "Heaven's Edge",   cat: "sword",  power: 34, cost: 20 },

  ironfist:   { name: "Iron Fist",       cat: "fist",   power: 16, cost: 7  },
  crush:      { name: "Crushing Blow",   cat: "fist",   power: 20, cost: 9  },
  barrage:    { name: "Storm Barrage",   cat: "fist",   power: 24, cost: 12 },
  dragonfist: { name: "Dragon Fist",     cat: "fist",   power: 32, cost: 18 },

  palmstrike: { name: "Palm Strike",     cat: "palm",   power: 15, cost: 6  },
  cloudpalm:  { name: "Cloud Palm",      cat: "palm",   power: 19, cost: 8  },
  shockwave:  { name: "Shockwave Palm",  cat: "palm",   power: 23, cost: 11 },
  buddhapalm: { name: "Buddha's Palm",   cat: "palm",   power: 30, cost: 17 },

  point:      { name: "Pressure Point",  cat: "finger", power: 14, cost: 5  },
  meridian:   { name: "Meridian Snap",   cat: "finger", power: 18, cost: 7  },
  needle:     { name: "Needle Finger",   cat: "finger", power: 21, cost: 9  },
  deathtouch: { name: "Death Touch",     cat: "finger", power: 28, cost: 16 },

  cut:        { name: "Quick Cut",       cat: "blade",  power: 17, cost: 7  },
  sever:      { name: "Sever",           cat: "blade",  power: 21, cost: 9  },
  rend:       { name: "Rending Blade",   cat: "blade",  power: 25, cost: 12 },
  shadowblade:{ name: "Shadow Blade",    cat: "blade",  power: 33, cost: 19 }
};

M.LEARN_ORDER = [
  "whirlwind", "crush", "shockwave", "needle", "sever", "cloudpalm", "pierce",
  "meridian", "rend", "barrage", "buddhapalm", "dragonfist", "shadowblade",
  "deathtouch", "heavenedge"
];

M.RIVALS = [
  {
    name: "Bandit Scout", title: "Mountain Pass", hp: 90, qi: 70,
    techs: ["slash", "ironfist"],
    intro: "A scarred lookout who fights for coin, not honour.",
    avatar: { skin: "#c99570", hair: "#231c18", robe: "#4a3b2f", style: "wild", accessory: "none", beard: "stubble", scar: true }
  },
  {
    name: "Rogue Blade", title: "Drifting Swordsman", hp: 100, qi: 80,
    techs: ["cut", "needle", "slash"],
    intro: "A wanderer with a chipped blade and no sect to call home.",
    avatar: { skin: "#d8ab84", hair: "#181818", robe: "#38424f", style: "long", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Iron Monk", title: "Shaolin Wanderer", hp: 112, qi: 88,
    techs: ["ironfist", "palmstrike", "crush"],
    intro: "He tempers his body like steel and strikes like a falling wall.",
    avatar: { skin: "#c9a07a", hair: "#000000", robe: "#6b4a2b", style: "bald", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Silent Fingers", title: "Poison Hall", hp: 122, qi: 96,
    techs: ["point", "needle", "meridian"],
    intro: "One touch is a promise. He never needs a second.",
    avatar: { skin: "#e0c1a0", hair: "#2a1f33", robe: "#4b2a5a", style: "braid", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Twin Palm Adept", title: "Cloud Sect", hp: 136, qi: 106,
    techs: ["shockwave", "cloudpalm", "palmstrike"],
    intro: "Both palms move as one, like clouds folding over a mountain.",
    avatar: { skin: "#d9b48c", hair: "#3a2c22", robe: "#2f5d5a", style: "topknot", accessory: "headband", beard: "none", scar: false }
  },
  {
    name: "Crimson Swordsman", title: "Blood Plum Blossom", hp: 152, qi: 116,
    techs: ["pierce", "whirlwind", "heavenedge"],
    intro: "His blade leaves plum-red petals in the air and nothing else.",
    avatar: { skin: "#d2a17c", hair: "#4a1212", robe: "#7a2222", style: "long", accessory: "headband", beard: "none", scar: true }
  },
  {
    name: "Shadow Blade", title: "Night Market", hp: 168, qi: 126,
    techs: ["rend", "sever", "shadowblade", "cut"],
    intro: "You will hear the cut before you see the hand that made it.",
    avatar: { skin: "#b98a66", hair: "#101010", robe: "#23252e", style: "hood", accessory: "none", beard: "none", scar: false }
  },
  {
    name: "Demon Cult Elder", title: "Final Trial", hp: 192, qi: 150,
    techs: ["dragonfist", "buddhapalm", "deathtouch", "shadowblade", "heavenedge"],
    intro: "The last gate of the trial. He has broken better fighters than you.",
    avatar: { skin: "#cbb096", hair: "#e8e3d6", robe: "#3a1220", style: "long", accessory: "none", beard: "long", scar: true }
  }
];

M.AVATAR_COLORS = {
  skin: ["#f0c9a5", "#e2b98f", "#d2a17c", "#c99570", "#b98a66", "#a8794f"],
  hair: ["#101010", "#231c18", "#3a2c22", "#4a1212", "#2a1f33", "#8a8a8a", "#e8e3d6"],
  robe: ["#3d5a80", "#2f5d5a", "#6b4a2b", "#7a2222", "#4b2a5a", "#23252e", "#4a3b2f"]
};

M.DEFAULT_AVATAR = {
  skin: "#e2b98f", hair: "#231c18", robe: "#3d5a80",
  style: "topknot", accessory: "headband", beard: "none", scar: false
};
