/* Procedural pixel sprites (56×64, two-frame idle sheet) — no external images. */
(function () {
  "use strict";
  const M = window.M;
  const CELL_W = 56, CELL_H = 64;
  const cache = new Map();

  function shade(hex, amt) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex));
    if (!m) return hex;
    const f = v => Math.max(0, Math.min(255, Math.round(parseInt(v, 16) * (1 + amt))));
    return "#" + [m[1], m[2], m[3]].map(v => f(v).toString(16).padStart(2, "0")).join("");
  }

  function palette(a) {
    return {
      skin: a.skin,
      skinLight: shade(a.skin, 0.14),
      skinShadow: shade(a.skin, -0.2),
      hair: a.hair,
      hairLight: shade(a.hair, 0.18),
      hairDark: shade(a.hair, -0.32),
      robe: a.robe,
      robeLight: shade(a.robe, 0.2),
      robeDark: shade(a.robe, -0.3),
      belt: shade(a.robe, -0.58),
      boots: "#1b1e26",
      accent: shade(a.robe, 0.36),
      gold: "#c9a24a",
      eye: "#1a120c",
      eyeLight: "#f4e9d6",
      lip: shade(a.skin, -0.4),
      scar: "#a35a50",
      outline: "#0d0f15"
    };
  }

  function drawHair(R, style, P) {
    switch (style) {
      case "bald":
        R(24, 10, 8, 1, P.skinLight);
        R(21, 13, 1, 3, P.skinShadow);
        break;
      case "long":
        R(20, 6, 16, 3, P.hair);
        R(19, 9, 18, 2, P.hair);
        R(21, 7, 5, 1, P.hairLight);
        R(20, 11, 1, 6, P.hair);
        R(35, 11, 1, 6, P.hair);
        R(17, 14, 3, 21, P.hair);
        R(36, 14, 3, 21, P.hair);
        R(17, 32, 3, 3, P.hairDark);
        R(36, 32, 3, 3, P.hairDark);
        break;
      case "braid":
        R(20, 6, 16, 3, P.hair);
        R(19, 9, 18, 2, P.hair);
        R(21, 7, 5, 1, P.hairLight);
        R(20, 11, 1, 6, P.hair);
        R(35, 11, 1, 8, P.hair);
        R(36, 19, 3, 3, P.hair);
        R(37, 23, 3, 3, P.hair);
        R(37, 27, 2, 3, P.hairDark);
        break;
      case "wild":
        R(20, 6, 16, 3, P.hair);
        R(19, 9, 18, 2, P.hair);
        R(16, 4, 3, 4, P.hair);
        R(22, 3, 3, 3, P.hair);
        R(30, 3, 3, 3, P.hair);
        R(36, 4, 3, 4, P.hair);
        R(20, 11, 1, 5, P.hair);
        R(35, 11, 1, 5, P.hair);
        break;
      case "hood":
        R(18, 6, 20, 3, P.robeDark);
        R(17, 9, 3, 17, P.robeDark);
        R(36, 9, 3, 17, P.robeDark);
        R(20, 9, 5, 3, P.hair);
        break;
      default: /* topknot */
        R(20, 6, 16, 3, P.hair);
        R(19, 9, 18, 2, P.hair);
        R(21, 7, 5, 1, P.hairLight);
        R(20, 11, 1, 5, P.hair);
        R(35, 11, 1, 5, P.hair);
        R(25, 2, 6, 4, P.hair);
        R(26, 5, 4, 1, P.accent);
        break;
    }
  }

  function drawSprite(c, a, hurt, ox, frame) {
    const P = palette(a);
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(ox + x, y, w, h); };
    const lift = frame ? 1 : 0;

    /* sheathed sword behind the hip */
    R(20, 40, 3, 2, P.gold);
    R(17, 42, 4, 2, "#3a4150");
    R(14, 44, 4, 2, "#333a48");
    R(11, 46, 4, 2, "#2b313d");
    R(8, 48, 4, 2, "#242a35");

    /* boots */
    R(19, 59, 9, 3, P.boots);
    R(30, 59, 9, 3, P.boots);
    R(19, 62, 9, 1, P.outline);
    R(30, 62, 9, 1, P.outline);
    R(18, 59, 2, 2, P.boots);
    R(38, 59, 2, 2, P.boots);

    /* robe skirt */
    for (let y = 42; y <= 58; y++) {
      const half = 8 + Math.round((y - 42) * 0.42);
      R(28 - half, y, half * 2, 1, P.robe);
      R(28 + half - 3, y, 3, 1, P.robeDark);
    }
    R(26, 45, 3, 13, P.robeDark);
    R(20, 55, 4, 2, P.robeLight);
    R(33, 55, 4, 2, P.robeLight);
    R(17, 48, 1, 9, P.robeLight);
    R(39, 48, 1, 9, P.robeDark);

    /* torso */
    R(19, 29, 18, 13, P.robe);
    R(16, 30, 3, 9, P.robe);
    R(37, 30, 3, 9, P.robe);
    R(19, 29, 1, 13, P.robeLight);
    R(36, 29, 2, 13, P.robeDark);

    /* collar */
    for (let i = 0; i < 6; i++) {
      R(24 + i, 29 + i, 1, 1, P.robeDark);
      R(31 - i, 29 + i, 1, 1, P.robeDark);
    }

    /* belt and sash */
    R(19, 38, 18, 4, P.belt);
    R(27, 39, 3, 2, P.gold);
    R(36, 42, 4, 8, P.belt);
    R(35, 46, 3, 2, P.gold);

    /* sleeves */
    R(13, 31, 6, 11 - lift, P.robe);
    R(37, 31, 6, 11 - lift, P.robe);
    R(13, 33, 2, 7, P.robeDark);
    R(41, 33, 2, 7, P.robeDark);
    R(12, 40 - lift, 7, 3, P.robeLight);
    R(37, 40 - lift, 7, 3, P.robeLight);
    R(13, 44 - lift, 5, 3, P.skin);
    R(38, 44 - lift, 5, 3, P.skin);
    R(13, 46 - lift, 5, 1, P.skinShadow);
    R(38, 46 - lift, 5, 1, P.skinShadow);

    /* neck and head */
    R(24, 25, 8, 5, P.skinShadow);
    R(21, 10, 14, 14, P.skin);
    R(22, 24, 12, 2, P.skin);
    R(24, 26, 8, 1, P.skin);
    R(21, 11, 2, 5, P.skinLight);
    R(34, 13, 1, 10, P.skinShadow);
    R(20, 17, 1, 4, P.skinShadow);
    R(35, 17, 1, 4, P.skinShadow);
    R(23, 24, 10, 1, P.skinShadow);

    drawHair(R, a.style, P);

    /* brows and eyes */
    R(23, 15, 2, 1, P.hairDark);
    R(31, 15, 2, 1, P.hairDark);
    if (hurt) {
      R(23, 18, 2, 1, P.eye);
      R(31, 18, 2, 1, P.eye);
    } else {
      R(23, 17, 2, 2, P.eye);
      R(31, 17, 2, 2, P.eye);
      R(23, 17, 1, 1, P.eyeLight);
      R(31, 17, 1, 1, P.eyeLight);
    }
    R(28, 19, 1, 3, P.skinShadow);
    R(26, 23, 4, 1, P.lip);

    /* beard */
    if (a.beard === "stubble") {
      R(22, 24, 12, 2, shade(a.skin, -0.28));
      R(25, 25, 6, 1, shade(a.skin, -0.36));
    } else if (a.beard === "long") {
      R(24, 24, 8, 4, P.hair);
      R(25, 28, 6, 3, P.hair);
      R(26, 31, 4, 2, P.hairDark);
      R(23, 24, 1, 2, P.hair);
      R(32, 24, 1, 2, P.hair);
      R(25, 27, 6, 1, P.hairDark);
    }

    /* headband */
    if (a.accessory === "headband") {
      R(20, 11, 16, 2, P.accent);
      R(36, 10, 2, 3, P.accent);
      R(38, 12, 2, 5, P.robeDark);
      R(40, 12, 2, 4, P.robeDark);
    }

    /* straw hat */
    if (a.accessory === "hat") {
      const straw = "#b99a58";
      R(10, 9, 36, 2, straw);
      R(14, 7, 28, 1, shade(straw, 0.15));
      R(19, 4, 18, 3, shade(straw, -0.1));
      R(23, 2, 10, 2, shade(straw, -0.2));
    }

    /* scar and hurt marks */
    if (a.scar) {
      R(32, 16, 1, 1, P.scar);
      R(31, 17, 1, 1, P.scar);
      R(32, 18, 1, 1, P.scar);
      R(31, 19, 1, 1, P.scar);
    }
    if (hurt) {
      R(32, 21, 2, 1, "#7a4652");
      R(36, 12, 1, 2, "#bfe6f2");
      R(26, 23, 4, 1, P.lip);
    }
  }

  /* One-pixel silhouette outline so sprites read on any background. */
  function outlineSheet(canvas) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    const img = ctx.getImageData(0, 0, w, h);
    const src = new Uint8ClampedArray(img.data);
    const alpha = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : src[(y * w + x) * 4 + 3];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3] > 0) continue;
        if (alpha(x - 1, y) > 0 || alpha(x + 1, y) > 0 || alpha(x, y - 1) > 0 || alpha(x, y + 1) > 0) {
          img.data[i] = 13; img.data[i + 1] = 15; img.data[i + 2] = 21; img.data[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function sheetFor(a, hurt) {
    const key = JSON.stringify([a.skin, a.hair, a.robe, a.style, a.accessory, a.beard, !!a.scar, !!hurt]);
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement("canvas");
    canvas.width = CELL_W * 2;
    canvas.height = CELL_H;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawSprite(ctx, a, hurt, 0, 0);
    drawSprite(ctx, a, hurt, CELL_W, 1);
    outlineSheet(canvas);
    const url = canvas.toDataURL("image/png");
    cache.set(key, url);
    return url;
  }

  M.avatarArt = function (p, opts) {
    opts = opts || {};
    const a = Object.assign({}, M.DEFAULT_AVATAR, p || {});
    const size = opts.size || 128;
    const hurt = opts.mood === "hurt";
    const url = sheetFor(a, hurt);
    return `<span class="avatar pixel-sprite" role="img" aria-label="pixel martial artist sprite" style="width:${size}px;height:${Math.round(size * 1.14)}px;background-image:url(${url})"></span>`;
  };

  /* Old entry point kept for existing call sites. */
  M.avatarSVG = M.avatarArt;
})();
