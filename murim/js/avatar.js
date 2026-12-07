/* Procedural SVG portraits — no external images. */
(function () {
  "use strict";
  const M = window.M;

  function esc(v) { return String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function hairPath(style, hair) {
    switch (style) {
      case "bald":
        return "";
      case "long":
        return `<path d="M30 46c0-16 12-27 30-27s30 11 30 27c0 6-2 10-4 14l-4-2c3-6 3-12 1-17-4 4-12 6-23 6s-19-2-23-6c-2 5-2 11 1 17l-4 2c-2-4-4-8-4-14z" fill="${hair}"/>
                <path d="M31 52c-3 14-2 26 2 36l8-2c-3-9-4-19-3-30z" fill="${hair}"/>
                <path d="M89 52c3 14 2 26-2 36l-8-2c3-9 4-19 3-30z" fill="${hair}"/>`;
      case "topknot":
        return `<path d="M32 47c0-15 12-26 28-26s28 11 28 26c0 5-1 9-3 12-2-7-6-12-11-15-4 4-12 6-22 5-6 0-10-1-13-3-5 4-7 9-7 14-1-4-1-8 0-13z" fill="${hair}"/>
                <ellipse cx="60" cy="14" rx="9" ry="8" fill="${hair}"/>
                <rect x="55" y="19" width="10" height="6" rx="2" fill="${hair}"/>`;
      case "braid":
        return `<path d="M31 48c0-16 13-27 29-27s29 11 29 27c0 5-1 9-3 13-2-8-6-13-11-16-4 4-12 6-22 5-5 0-9-1-12-3-5 4-7 9-8 14-1-4-2-8-2-13z" fill="${hair}"/>
                <path d="M88 58c4 12 4 25-1 37l-7-3c4-10 4-21 1-30z" fill="${hair}"/>
                <circle cx="86" cy="74" r="4" fill="${hair}"/><circle cx="85" cy="84" r="3.5" fill="${hair}"/>`;
      case "wild":
        return `<path d="M28 48c-2-18 13-30 32-30 20 0 34 12 32 31-3-6-6-9-9-11 0 5-3 9-6 11-1-6-4-10-8-12-3 5-8 8-14 8-7 1-12 0-16-2-3 3-4 7-4 12-3-2-5-4-7-7z" fill="${hair}"/>`;
      case "hood":
        return `<path d="M22 70c0-28 17-45 38-45s38 17 38 45l-8 4c-3-18-9-28-18-33-4 5-13 8-24 7-6-1-11-3-14-6-8 6-12 16-12 28z" fill="${hair}"/>`;
      default:
        return `<path d="M32 47c0-15 12-26 28-26s28 11 28 26c0 5-1 9-3 12-2-7-6-12-11-15-4 4-12 6-22 5-6 0-10-1-13-3-5 4-7 9-7 14-1-4-1-8 0-13z" fill="${hair}"/>`;
    }
  }

  function beardPath(beard, hair) {
    if (beard === "stubble") {
      return `<path d="M45 84c4 6 9 9 15 9s11-3 15-9c-3 8-8 13-15 13s-12-5-15-13z" fill="${hair}" opacity=".35"/>`;
    }
    if (beard === "long") {
      return `<path d="M44 82c2 10 4 20 6 28 3 10 6 13 10 13s7-3 10-13c2-8 4-18 6-28-4 6-9 9-16 9s-12-3-16-9z" fill="${hair}"/>`;
    }
    return "";
  }

  function accessory(acc, robe) {
    if (acc === "headband") return `<path d="M31 49c8-5 18-7 29-7s21 2 29 7l-1 6c-8-4-17-6-28-6s-20 2-28 6z" fill="${robe}"/>
      <path d="M90 51l7 10-4 2-6-9z" fill="${robe}"/>`;
    if (acc === "hat") return `<path d="M18 42h84l-8-6H26z" fill="#2b2320"/><path d="M44 36c2-8 7-12 16-12s14 4 16 12z" fill="#2b2320"/>`;
    if (acc === "none") return "";
    return "";
  }

  M.avatarSVG = function (p, opts) {
    opts = opts || {};
    const a = Object.assign({}, M.DEFAULT_AVATAR, p || {});
    const size = opts.size || 128;
    const uid = "av" + Math.random().toString(36).slice(2, 8);
    return `<svg class="avatar" viewBox="0 0 120 132" width="${size}" height="${Math.round(size * 1.1)}" role="img" aria-label="martial artist portrait">
      <defs>
        <linearGradient id="${uid}bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2a3348"/><stop offset="1" stop-color="#12161f"/>
        </linearGradient>
        <clipPath id="${uid}c"><rect x="0" y="0" width="120" height="132" rx="14"/></clipPath>
      </defs>
      <g clip-path="url(#${uid}c)">
        <rect width="120" height="132" fill="url(#${uid}bg)"/>
        <circle cx="98" cy="22" r="26" fill="#ffffff" opacity=".05"/>
        <path d="M14 132c2-24 18-38 46-38s44 14 46 38z" fill="${esc(a.robe)}"/>
        <path d="M52 96h16v14c0 6-16 6-16 0z" fill="${esc(a.skin)}"/>
        <path d="M46 100c4 6 9 9 14 9s10-3 14-9c0 10-6 16-14 16s-14-6-14-16z" fill="${esc(a.robe)}" opacity=".85"/>
        <ellipse cx="60" cy="62" rx="33" ry="36" fill="${esc(a.skin)}"/>
        <ellipse cx="27" cy="66" rx="6" ry="9" fill="${esc(a.skin)}"/>
        <ellipse cx="93" cy="66" rx="6" ry="9" fill="${esc(a.skin)}"/>
        ${hairPath(a.style, esc(a.hair))}
        ${accessory(a.accessory, esc(a.robe))}
        ${opts.mood === "hurt"
          ? `<path d="M45 55l13 5" stroke="${esc(a.hair)}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
             <path d="M75 55l-13 5" stroke="${esc(a.hair)}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
             <ellipse cx="46" cy="77" rx="4.5" ry="2.6" fill="#a05a4a" opacity=".45"/>`
          : `<path d="M46 58c3-3 9-3 12 0" stroke="${esc(a.hair)}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
             <path d="M62 58c3-3 9-3 12 0" stroke="${esc(a.hair)}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`}
        <ellipse cx="52" cy="66" rx="2.6" ry="3.2" fill="#1b1b22"/>
        <ellipse cx="68" cy="66" rx="2.6" ry="3.2" fill="#1b1b22"/>
        <path d="M59 68l-2 8h5" stroke="#a87a58" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <path d="M53 84c4 2 10 2 14 0" stroke="#8d5b46" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        ${beardPath(a.beard, esc(a.hair))}
        ${a.scar ? `<path d="M73 50l6 10" stroke="#a05a4a" stroke-width="2" stroke-linecap="round" opacity=".8"/>` : ""}
      </g>
    </svg>`;
  };
})();
