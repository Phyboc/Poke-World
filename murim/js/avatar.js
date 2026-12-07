/* Procedural SVG portraits — painted, semi-realistic trainer style, no external images. */
(function () {
  "use strict";
  const M = window.M;

  function esc(v) { return String(v).replace(/[&<>\"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  /* Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour. */
  function shade(hex, amt) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex));
    if (!m) return hex;
    const f = v => Math.max(0, Math.min(255, Math.round(parseInt(v, 16) * (1 + amt))));
    return "#" + [m[1], m[2], m[3]].map(v => f(v).toString(16).padStart(2, "0")).join("");
  }

  function hairBack(style, hairUrl) {
    switch (style) {
      case "bald":
        return "";
      case "long":
        return `<path d="M35 52c-3-18 8-30 25-30s28 12 25 30c-1 7-2 13-4 19 5 10 6 20 4 31l-12 2c2-12 1-23-3-31-5 4-11 6-19 6s-14-2-19-6c-4 8-5 19-3 31l-12-2c-2-11-1-21 4-31-2-6-3-12-4-19z" fill="${hairUrl}"/>`;
      case "braid":
        return `<path d="M36 52c-3-17 8-29 24-29s27 12 24 29c-1 6-2 11-4 16 5 9 6 18 3 27l-7-2c2-8 1-16-2-22-5 4-11 6-18 6s-13-2-18-6c-3 7-4 15-2 23l-7 2c-3-10-2-19 3-28-2-5-3-10-4-16z" fill="${hairUrl}"/>
          <ellipse cx="88" cy="76" rx="5" ry="6" fill="${hairUrl}"/><ellipse cx="87" cy="87" rx="4.4" ry="5.4" fill="${hairUrl}"/><ellipse cx="86" cy="97" rx="3.8" ry="4.8" fill="${hairUrl}"/>`;
      case "wild":
        return `<path d="M36 54c-4-17 8-29 24-29s28 12 24 29c-2-4-4-7-7-9 0 5-2 8-5 10-1-5-4-9-8-11-3 4-7 6-12 6-6 0-10-1-13-3-2 2-3 4-3 7z" fill="${hairUrl}"/>
          <path d="M35 45l-6-6 4 11zM85 45l6-6-4 11zM60 23l-2-10 7 8z" fill="${hairUrl}"/>`;
      default:
        return `<path d="M36 52c-2-17 9-29 24-29s26 12 24 29c0 5-1 9-2 13-2-8-5-14-9-18-4 5-11 7-19 7-7 0-13-2-17-5-4 4-6 10-7 17-1-4-2-9-2-14z" fill="${hairUrl}"/>`;
    }
  }

  function hairFront(style, hairUrl) {
    switch (style) {
      case "bald":
        return "";
      case "long":
        return `<path d="M40 48c1-11 8-18 20-18s19 7 20 18c-4-4-7-6-10-7-2 4-5 6-10 6s-8-2-10-6c-3 1-6 3-10 7z" fill="${hairUrl}"/>`;
      case "topknot":
        return `<path d="M40 49c0-12 8-19 20-19s20 7 20 19c-2-5-5-8-9-10-2 4-6 6-11 6s-9-2-11-6c-4 2-7 5-9 10z" fill="${hairUrl}"/>
          <ellipse cx="60" cy="15" rx="8.5" ry="7.5" fill="${hairUrl}"/>
          <rect x="55" y="20" width="10" height="6" rx="2.4" fill="${shade("#c9a24a", -0.1)}"/>`;
      case "braid":
        return `<path d="M40 48c1-11 8-18 20-18s19 7 20 18c-3-4-6-6-9-7-2 4-6 6-11 6s-9-2-11-6c-3 1-6 3-9 7z" fill="${hairUrl}"/>`;
      case "wild":
        return `<path d="M39 50c0-12 9-20 21-20 9 0 16 5 19 13-5-2-9-1-12 1-2-4-5-6-9-6-3 3-7 5-13 5-2 2-4 4-6 7z" fill="${hairUrl}"/>
          <path d="M40 44l-5-3 3 8zM80 41l6-4-2 9z" fill="${hairUrl}"/>`;
      case "hood":
        return `<path d="M43 47c2-9 8-14 17-14s15 5 17 14c-3-3-6-4-9-4-2 3-5 5-8 5s-6-2-8-5c-3 0-6 1-9 4z" fill="${hairUrl}"/>`;
      default:
        return `<path d="M40 49c0-12 8-19 20-19s20 7 20 19c-2-5-5-8-9-10-2 4-6 6-11 6s-9-2-11-6c-4 2-7 5-9 10z" fill="${hairUrl}"/>`;
    }
  }

  function hoodLayer(robeUrl, robeD) {
    return `<path d="M25 78c0-31 15-48 35-48s35 17 35 48l-9 8c-2-22-7-35-17-41-5 5-12 8-22 7-8-1-13-3-16-7-6 8-8 21-8 35z" fill="${robeUrl}"/>
      <path d="M33 84c0-20 4-32 12-39l5 6c-7 6-10 17-11 31z" fill="${robeD}" opacity=".5"/>`;
  }

  function beardLayer(beard, hair) {
    const hairD = shade(hair, -0.2);
    if (beard === "stubble") {
      return `<path d="M44 78c2 9 8 14 16 14s14-5 16-14c-1 13-6 21-16 21s-15-8-16-21z" fill="${hair}" opacity=".22"/>
        <path d="M54 84c2-1 4-1 6-1s4 0 6 1" stroke="${hairD}" stroke-width="1" opacity=".35" fill="none"/>`;
    }
    if (beard === "long") {
      return `<path d="M50 85c0 8 1 16 3 23 2 8 4 12 7 12s5-4 7-12c2-7 3-15 3-23-2.5 4-6 6-10 6s-7.5-2-10-6z" fill="${hair}" opacity=".93"/>
        <path d="M54.5 80.8c1.8-1.2 3.6-1.8 5.5-1.8s3.7.6 5.5 1.8" stroke="${hair}" stroke-width="1.7" fill="none" stroke-linecap="round"/>
        <path d="M53 90c2 1.6 4.5 2.4 7 2.4s5-.8 7-2.4" stroke="${hairD}" stroke-width="1.1" fill="none" opacity=".7"/>`;
    }
    return "";
  }

  function headband(robeL, robeD) {
    return `<path d="M35 43.5c8-4 16-5.6 25-5.6s17 1.6 25 5.6l-1 7c-8-3.8-16-5.6-24-5.6s-16 1.8-24 5.6z" fill="${robeL}"/>
      <path d="M35 49.4c8 2.8 16 3.8 25 3.8s17-1 25-3.8" stroke="${robeD}" stroke-width=".9" fill="none" opacity=".55"/>
      <circle cx="89" cy="47" r="3.9" fill="${robeL}"/>
      <path d="M91 49l7 8-2.6 1.8-6.4-8.2zM88.8 50.6l4.6 10-2.8 1-4.2-9.6z" fill="${robeD}"/>`;
  }

  function hatLayer(hair) {
    const straw = "#c8a35a";
    return `<path d="M18 44c10-4 26-6 42-6s32 2 42 6l4 5c-14 5-30 7-46 7s-32-2-46-7z" fill="${straw}"/>
      <path d="M18 44c-2 3-1 5 4 6 14 5 30 7 46 7s32-2 46-7c5-1 6-3 4-6-14-3-30-5-46-5s-32 2-46 5z" fill="${shade(straw, 0.12)}"/>
      <path d="M42 40c4-11 10-16 18-16s14 5 18 16c-6 2-12 3-18 3s-12-1-18-3z" fill="${shade(straw, -0.15)}"/>
      <path d="M60 24v16" stroke="${shade(straw, -0.3)}" stroke-width="1.2" opacity=".6"/>`;
  }

  M.avatarSVG = function (p, opts) {
    opts = opts || {};
    const a = Object.assign({}, M.DEFAULT_AVATAR, p || {});
    const size = opts.size || 128;
    const hurt = opts.mood === "hurt";
    const uid = "av" + Math.random().toString(36).slice(2, 8);

    const skin = esc(a.skin), hair = esc(a.hair), robe = esc(a.robe);
    const skinL = shade(skin, 0.13), skinD = shade(skin, -0.16), skinDD = shade(skin, -0.3);
    const hairD = shade(hair, -0.25), hairL = shade(hair, 0.16);
    const robeD = shade(robe, -0.28), robeL = shade(robe, 0.16), robeDD = shade(robe, -0.45);
    const lipD = "#8f5a4c", lipL = "#a96a5a";

    const hairUrl = `url(#${uid}h)`;
    const back = hairBack(a.style, hairUrl);
    const front = hairFront(a.style, hairUrl);
    const hood = a.style === "hood" ? hoodLayer(`url(#${uid}r)`, robeD) : "";
    const band = a.accessory === "headband" ? headband(robeL, robeD) : "";
    const hat = a.accessory === "hat" ? hatLayer(hair) : "";

    const brows = hurt
      ? `<path d="M45 55.2c2.4-.8 5 .1 6.4 1.8" stroke="${hairD}" stroke-width="2" stroke-linecap="round" fill="none"/>
         <path d="M75 55.2c-2.4-.8-5 .1-6.4 1.8" stroke="${hairD}" stroke-width="2" stroke-linecap="round" fill="none"/>`
      : `<path d="M44.8 55c2.6-1.4 5.8-1.4 8.2-.4" stroke="${hairD}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
         <path d="M75.2 55c-2.6-1.4-5.8-1.4-8.2-.4" stroke="${hairD}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;

    const eyes = hurt
      ? `<path d="M45 63.4c1.8-1.8 4.6-2.4 7.2-1.8 1.8.5 3 1.6 3 3 0 1.6-2.8 2.7-5.7 2.7s-5.2-1.6-4.5-3.9z" fill="#f5ede0"/>
         <circle cx="51.5" cy="64.8" r="2.4" fill="#3d2719"/><circle cx="51.5" cy="64.8" r="1.1" fill="#130b06"/><circle cx="52.4" cy="63.8" r=".65" fill="#fff" opacity=".85"/>
         <path d="M45 62.5c2.2-2.4 5.2-3 7.8-1.9" stroke="#2b1c12" stroke-width="1.3" fill="none" stroke-linecap="round"/>
         <path d="M45.6 66.8c1.8 1 4.4 1 6.2 0" stroke="${skinDD}" stroke-width=".8" fill="none" opacity=".5"/>
         <path d="M75 63.4c-1.8-1.8-4.6-2.4-7.2-1.8-1.8.5-3 1.6-3 3 0 1.6 2.8 2.7 5.7 2.7s5.2-1.6 4.5-3.9z" fill="#f5ede0"/>
         <circle cx="68.5" cy="64.8" r="2.4" fill="#3d2719"/><circle cx="68.5" cy="64.8" r="1.1" fill="#130b06"/><circle cx="69.4" cy="63.8" r=".65" fill="#fff" opacity=".85"/>
         <path d="M75 62.5c-2.2-2.4-5.2-3-7.8-1.9" stroke="#2b1c12" stroke-width="1.3" fill="none" stroke-linecap="round"/>
         <path d="M74.4 66.8c-1.8 1-4.4 1-6.2 0" stroke="${skinDD}" stroke-width=".8" fill="none" opacity=".5"/>`
      : `<path d="M45 63.8c1.7-2 4.4-2.7 7-2.1 1.8.5 3 1.6 3 3 0 1.7-2.7 2.8-5.6 2.8s-5.1-1.7-4.4-3.7z" fill="#f6efe3"/>
         <circle cx="51.5" cy="65.1" r="2.4" fill="#3d2719"/><circle cx="51.5" cy="65.1" r="1.15" fill="#130b06"/><circle cx="52.4" cy="64" r=".68" fill="#fff" opacity=".9"/>
         <path d="M45 62.8c2-2.4 4.9-3 7.4-2" stroke="#2b1c12" stroke-width="1.3" fill="none" stroke-linecap="round"/>
         <path d="M45.4 60.6c2.2-1 4.8-1 6.8-.2" stroke="${skinDD}" stroke-width=".7" fill="none" opacity=".4"/>
         <path d="M75 63.8c-1.7-2-4.4-2.7-7-2.1-1.8.5-3 1.6-3 3 0 1.7 2.7 2.8 5.6 2.8s5.1-1.7 4.4-3.7z" fill="#f6efe3"/>
         <circle cx="68.5" cy="65.1" r="2.4" fill="#3d2719"/><circle cx="68.5" cy="65.1" r="1.15" fill="#130b06"/><circle cx="69.4" cy="64" r=".68" fill="#fff" opacity=".9"/>
         <path d="M75 62.8c-2-2.4-4.9-3-7.4-2" stroke="#2b1c12" stroke-width="1.3" fill="none" stroke-linecap="round"/>
         <path d="M74.6 60.6c-2.2-1-4.8-1-6.8-.2" stroke="${skinDD}" stroke-width=".7" fill="none" opacity=".4"/>`;

    const mouth = hurt
      ? `<path d="M55.2 83.6c1.5-1 3-1.4 4.8-1.4s3.3.4 4.8 1.4" stroke="${lipD}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
         <path d="M55.8 85.2c1.3 1.4 2.6 2 4.2 2s2.9-.6 4.2-2" stroke="${lipL}" stroke-width="1.2" fill="none" opacity=".65"/>`
      : `<path d="M55.6 82.6c1.5-.9 3-1.3 4.4-1.3s2.9.4 4.4 1.3" stroke="${lipD}" stroke-width="1.9" fill="none" stroke-linecap="round"/>
         <path d="M56.4 84.2c1.2 1.2 2.4 1.7 3.6 1.7s2.4-.5 3.6-1.7" stroke="${lipL}" stroke-width="1.2" fill="none" opacity=".7"/>`;

    const extra = hurt
      ? `<ellipse cx="42" cy="72" rx="5" ry="3.4" fill="#8a4a44" opacity=".22"/>
         <path d="M78 46c2 3 2.4 5.4 1.6 7.4 2.4-1 3.4-3.4 2.2-6.2z" fill="#9fd8e8" opacity=".75"/>`
      : "";
    const scar = a.scar
      ? `<path d="M72 52l7 13" stroke="#9c5a50" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
         <path d="M73.6 55l4 1M74.6 59l4 1" stroke="#9c5a50" stroke-width="1" opacity=".55"/>`
      : "";

    return `<svg class="avatar" viewBox="0 0 120 132" width="${size}" height="${Math.round(size * 1.1)}" role="img" aria-label="martial artist portrait">
      <defs>
        <radialGradient id="${uid}b" cx=".5" cy=".32" r=".85">
          <stop offset="0" stop-color="${shade(robe, 0.35)}"/><stop offset=".65" stop-color="${shade(robe, -0.45)}"/><stop offset="1" stop-color="#0a0c12"/>
        </radialGradient>
        <linearGradient id="${uid}s" x1=".18" y1="0" x2=".82" y2="1">
          <stop offset="0" stop-color="${skinL}"/><stop offset=".55" stop-color="${skin}"/><stop offset="1" stop-color="${skinD}"/>
        </linearGradient>
        <linearGradient id="${uid}h" x1="0" y1="0" x2=".4" y2="1">
          <stop offset="0" stop-color="${hairL}"/><stop offset=".55" stop-color="${hair}"/><stop offset="1" stop-color="${hairD}"/>
        </linearGradient>
        <linearGradient id="${uid}r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${robeL}"/><stop offset=".6" stop-color="${robe}"/><stop offset="1" stop-color="${robeD}"/>
        </linearGradient>
        <clipPath id="${uid}c"><rect x="0" y="0" width="120" height="132" rx="14"/></clipPath>
      </defs>
      <g clip-path="url(#${uid}c)">
        <rect width="120" height="132" fill="url(#${uid}b)"/>
        <circle cx="98" cy="20" r="30" fill="#ffffff" opacity=".05"/>
        <circle cx="20" cy="104" r="24" fill="#000000" opacity=".12"/>

        <!-- shoulders and robe -->
        <path d="M8 132c1-21 15-35 35-38l17 11 17-11c20 3 34 17 35 38z" fill="url(#${uid}r)"/>
        <path d="M47 94l13 20 13-20 5 4-18 26-18-26z" fill="${robeDD}" opacity=".85"/>
        <path d="M43 96c4 6 10 10 17 10s13-4 17-10c-2 13-8 20-17 20s-15-7-17-20z" fill="${robeD}" opacity=".55"/>
        <path d="M38 120c14 5 30 5 44 0v5c-14 5-30 5-44 0z" fill="${robeD}"/>
        <path d="M16 124c6-9 14-15 24-17M104 124c-6-9-14-15-24-17" stroke="${robeL}" stroke-width="1.2" fill="none" opacity=".4"/>
        <path d="M60 110v16" stroke="${robeD}" stroke-width="1.4" opacity=".7"/>

        <!-- neck and collar -->
        <path d="M51.5 84h17v9.5c0 5-17 5-17 0z" fill="${shade(skin, -0.34)}"/>
        <path d="M51.5 84c5 3 11.5 3 17 0 1 1.6 1.8 3 2.4 4.4-6.6 3.4-15.2 3.4-21.8 0 .6-1.4 1.4-2.8 2.4-4.4z" fill="${skinDD}" opacity=".55"/>
        <path d="M49 91.5c6.4 3.8 15.6 3.8 22 0l5 8c-9 5-23 5-32 0z" fill="${robeD}"/>

        <!-- head -->
        <ellipse cx="41.2" cy="67" rx="4.6" ry="7.4" fill="${skinD}"/>
        <ellipse cx="78.8" cy="67" rx="4.6" ry="7.4" fill="${skinD}"/>
        <ellipse cx="41.2" cy="67" rx="2.2" ry="4.2" fill="${skinDD}" opacity=".5"/>
        <ellipse cx="78.8" cy="67" rx="2.2" ry="4.2" fill="${skinDD}" opacity=".5"/>

        ${hood}${back}
        <path d="M60 27c-10.8 0-19 8.4-19 19.8 0 6.9 1.6 12.6 4.8 17.9 3.7 6 8.6 11.5 14.2 11.5s10.5-5.5 14.2-11.5c3.2-5.3 4.8-11 4.8-17.9C79 35.4 70.8 27 60 27z" fill="url(#${uid}s)"/>
        <path d="M41.5 50c1 14 6 24 13.5 27-8.5-3-13.5-12-14.5-24z" fill="${skinD}" opacity=".35"/>
        <path d="M78.5 50c-1 14-6 24-13.5 27 8.5-3 13.5-12 14.5-24z" fill="${skinDD}" opacity=".28"/>
        <path d="M44.5 46c4-2 9-3 13.5-2" stroke="${skinL}" stroke-width="2" opacity=".5" fill="none" stroke-linecap="round"/>
        <path d="M52 86c5 2.6 11 2.6 16 0" stroke="${skinDD}" stroke-width="1" opacity=".35" fill="none"/>

        ${brows}
        <g transform="translate(60 64.8) scale(.88) translate(-60 -64.8)">${eyes}</g>
        <path d="M45.4 61.6l-2-1.4M74.6 61.6l2-1.4" stroke="#2b1c12" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>
        <path d="M46 72.5c2.4 4 5.6 6.4 9.4 7.2" stroke="${skinDD}" stroke-width="1.4" fill="none" opacity=".18" stroke-linecap="round"/>
        <path d="M60 64.6c-.6 4.2-1.4 7.2-2.5 9.2 1.2 1 3.1 1.3 4.8.7" stroke="${skinDD}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".8"/>
        <path d="M55.8 74.6c1.1.5 2.4.5 3.5.2M64.2 74.6c-1.1.5-2.4.5-3.5.2" stroke="${skinDD}" stroke-width=".8" opacity=".5" fill="none"/>
        ${beardLayer(a.beard, hair)}
        ${mouth}
        ${front}${a.style !== "bald" && a.style !== "hood" ? `<g opacity=".16" stroke="${hairL}" fill="none" stroke-width="1.1" stroke-linecap="round"><path d="M46 36c4-4 10-6 17-4"/><path d="M40.5 44c3-5 7-8 12-9"/><path d="M63 31c6 2 10 7 12 12"/></g>` : ""}${band}${hat}${scar}${extra}

        <!-- rim light -->
        <path d="M41 37c-5 6-8 14-8 23 0 8 2 15 6 21" stroke="#ffffff" stroke-width="2" fill="none" opacity=".13"/>
        <path d="M79 37c5 6 8 14 8 23" stroke="#000000" stroke-width="2.4" fill="none" opacity=".14"/>
      </g>
    </svg>`;
  };
})();
