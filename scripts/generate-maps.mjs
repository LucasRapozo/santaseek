import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, "../public/maps");
mkdirSync(OUT_DIR, { recursive: true });

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function r(n) {
  return Number(n.toFixed(1));
}

const PALETTE = {
  reds: ["#c83737", "#dc2626", "#b91c1c", "#e11d48"],
  greens: ["#15803d", "#166534", "#14532d", "#1e5f44", "#0f766e"],
  golds: ["#e8b85b", "#f59e0b", "#fbbf24", "#fcd34d"],
  blues: ["#2563eb", "#3b82f6", "#0ea5e9", "#6366f1"],
  roofs: ["#7c2d12", "#881337", "#334155", "#581c87", "#9a3412"],
  walls: ["#fef3c7", "#fde68a", "#e2e8f0", "#fed7aa", "#f5d0fe", "#d1fae5"],
  scarves: ["#c83737", "#16a34a", "#e8b85b", "#2563eb", "#ec4899", "#f97316"],
};

function drawSnowyPine(x, y, scale, rng, decorated = false) {
  const g = [];
  const trunkW = 10 * scale;
  const trunkH = 16 * scale;
  g.push(
    `<g transform="translate(${r(x)},${r(y)})">`,
    `<ellipse cx="0" cy="${r(6 * scale)}" rx="${r(22 * scale)}" ry="${r(7 * scale)}" fill="#94a3b8" opacity="0.28"/>`,
    `<rect x="${r(-trunkW / 2)}" y="${r(-trunkH + 4 * scale)}" width="${r(trunkW)}" height="${r(trunkH)}" rx="2" fill="#5c3a21" stroke="#231710" stroke-width="1.3"/>`
  );

  const treeColor = pick(rng, PALETTE.greens);
  const layers = [
    { dy: -10, w: 32, h: 28 },
    { dy: -28, w: 26, h: 26 },
    { dy: -46, w: 19, h: 24 },
  ];

  for (const l of layers) {
    const wy = l.dy * scale;
    const hw = l.w * scale;
    const hh = l.h * scale;
    g.push(
      `<polygon points="0,${r(wy - hh)} ${r(-hw)},${r(wy)} ${r(hw)},${r(wy)}" fill="${treeColor}" stroke="#12281e" stroke-width="1.4" stroke-linejoin="round"/>`,
      `<path d="M0,${r(wy - hh)} L${r(-hw * 0.45)},${r(wy - hh * 0.52)} Q0,${r(wy - hh * 0.42)} ${r(hw * 0.45)},${r(wy - hh * 0.52)} Z" fill="#f8fafc" opacity="0.9"/>`
    );
  }

  if (decorated) {
    for (let i = 0; i < 6; i++) {
      const ox = (rng() - 0.5) * 32 * scale;
      const oy = (-14 - rng() * 44) * scale;
      const col = pick(rng, [...PALETTE.reds, ...PALETTE.golds, ...PALETTE.blues]);
      g.push(
        `<circle cx="${r(ox)}" cy="${r(oy)}" r="${r(2.7 * scale)}" fill="${col}" stroke="#1f2937" stroke-width="0.7"/>`
      );
    }
    g.push(
      `<circle cx="0" cy="${r(-72 * scale)}" r="${r(3.6 * scale)}" fill="#fbbf24" stroke="#78350f" stroke-width="0.8"/>`
    );
  }
  g.push(`</g>`);
  return g.join("");
}

function drawCottage(x, y, w, h, rng, label = "") {
  const wall = pick(rng, PALETTE.walls);
  const roof = pick(rng, PALETTE.roofs);
  const doorCol = pick(rng, PALETTE.reds);
  const cx = x + w / 2;
  const roofH = h * 0.52;
  const g = [];

  g.push(`<g transform="translate(${r(x)},${r(y)})">`);
  // Ground shadow
  g.push(
    `<ellipse cx="${r(w / 2)}" cy="${r(h + 4)}" rx="${r(w * 0.55)}" ry="9" fill="#64748b" opacity="0.32"/>`
  );
  // Chimney + smoke
  const chX = w * 0.72;
  g.push(
    `<rect x="${r(chX)}" y="${r(-roofH * 0.85)}" width="16" height="${r(roofH * 0.65)}" fill="#7f1d1d" stroke="#241914" stroke-width="1.5"/>`,
    `<rect x="${r(chX - 2)}" y="${r(-roofH * 0.88)}" width="20" height="5" rx="2" fill="#f8fafc"/>`,
    `<circle cx="${r(chX + 9)}" cy="${r(-roofH * 0.98)}" r="5" fill="#e2e8f0" opacity="0.65"/>`,
    `<circle cx="${r(chX + 15)}" cy="${r(-roofH * 1.12)}" r="7" fill="#e2e8f0" opacity="0.48"/>`,
    `<circle cx="${r(chX + 22)}" cy="${r(-roofH * 1.28)}" r="9" fill="#e2e8f0" opacity="0.32"/>`
  );
  // Main wall
  g.push(
    `<rect x="0" y="0" width="${r(w)}" height="${r(h)}" rx="3" fill="${wall}" stroke="#241914" stroke-width="1.8"/>`
  );
  // Timber beams
  g.push(
    `<line x1="0" y1="${r(h * 0.52)}" x2="${r(w)}" y2="${r(h * 0.52)}" stroke="#78350f" stroke-width="2.2" opacity="0.55"/>`
  );
  // Door
  const dw = Math.max(16, w * 0.2);
  const dh = Math.max(24, h * 0.42);
  g.push(
    `<rect x="${r(w * 0.5 - dw / 2)}" y="${r(h - dh)}" width="${r(dw)}" height="${r(dh)}" rx="3" fill="${doorCol}" stroke="#241914" stroke-width="1.5"/>`,
    `<circle cx="${r(w * 0.5 + dw * 0.25)}" cy="${r(h - dh * 0.45)}" r="2" fill="#fbbf24"/>`,
    // Wreath on door
    `<circle cx="${r(w * 0.5)}" cy="${r(h - dh * 0.68)}" r="4.5" fill="none" stroke="#15803d" stroke-width="3"/>`,
    `<circle cx="${r(w * 0.5)}" cy="${r(h - dh * 0.68 + 3.5)}" r="1.6" fill="#dc2626"/>`
  );
  // Glowing windows
  const winW = Math.max(14, w * 0.17);
  const winPositions = [
    [w * 0.14, h * 0.18],
    [w * 0.69, h * 0.18],
    [w * 0.14, h * 0.58],
    [w * 0.69, h * 0.58],
  ];
  for (const [wx, wy] of winPositions) {
    g.push(
      `<rect x="${r(wx)}" y="${r(wy)}" width="${r(winW)}" height="${r(winW)}" rx="2" fill="#fef08a" stroke="#451a03" stroke-width="1.6"/>`,
      `<line x1="${r(wx + winW / 2)}" y1="${r(wy)}" x2="${r(wx + winW / 2)}" y2="${r(wy + winW)}" stroke="#451a03" stroke-width="1.2"/>`,
      `<line x1="${r(wx)}" y1="${r(wy + winW / 2)}" x2="${r(wx + winW)}" y2="${r(wy + winW / 2)}" stroke="#451a03" stroke-width="1.2"/>`
    );
  }
  // Steep roof + snow cap
  g.push(
    `<polygon points="${r(-10)},2 ${r(w / 2)},${r(-roofH)} ${r(w + 10)},2" fill="${roof}" stroke="#241914" stroke-width="2" stroke-linejoin="round"/>`,
    `<path d="M${r(-12)},2 L${r(w / 2)},${r(-roofH - 3)} L${r(w + 12)},2 Q${r(w * 0.78)},10 ${r(w * 0.62)},4 Q${r(w * 0.45)},11 ${r(w * 0.3)},4 Q${r(w * 0.12)},11 -12,2 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>`
  );
  // Roof fairy lights
  for (let lx = -4; lx <= w + 4; lx += 12) {
    const col = pick(rng, [...PALETTE.reds, ...PALETTE.golds, ...PALETTE.blues, "#22c55e"]);
    g.push(`<circle cx="${r(lx)}" cy="4" r="2.2" fill="${col}"/>`);
  }
  if (label) {
    g.push(
      `<rect x="${r(w * 0.25)}" y="${r(-roofH * 0.36)}" width="${r(w * 0.5)}" height="14" rx="3" fill="#451a03" stroke="#e8b85b" stroke-width="1"/>`,
      `<text x="${r(w * 0.5)}" y="${r(-roofH * 0.36 + 10)}" font-size="8.5" font-weight="bold" font-family="sans-serif" fill="#fef3c7" text-anchor="middle">${label}</text>`
    );
  }
  g.push(`</g>`);
  return g.join("");
}

function drawVillager(x, y, scale, rng, isElf = false) {
  const coat = isElf ? pick(rng, ["#16a34a", "#c83737", "#0d9488"]) : pick(rng, [...PALETTE.reds, ...PALETTE.blues, ...PALETTE.greens, "#9333ea", "#ea580c"]);
  const scarf = pick(rng, PALETTE.scarves);
  const hat = isElf ? "#16a34a" : pick(rng, [...PALETTE.reds, ...PALETTE.blues, "#1f2937"]);
  const skin = pick(rng, ["#fed7aa", "#fde68a", "#fdba74", "#d97706"]);
  return [
    `<g transform="translate(${r(x)},${r(y)}) scale(${r(scale)})">`,
    `<ellipse cx="0" cy="14" rx="8" ry="3" fill="#475569" opacity="0.28"/>`,
    `<line x1="-3" y1="8" x2="-4" y2="14" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/>`,
    `<line x1="3" y1="8" x2="4" y2="14" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/>`,
    `<path d="M-7,8 L-5,-4 L5,-4 L7,8 Z" fill="${coat}" stroke="#1f2937" stroke-width="1.2"/>`,
    `<rect x="-5.5" y="-5" width="11" height="3.5" rx="1.5" fill="${scarf}" stroke="#1f2937" stroke-width="0.8"/>`,
    `<circle cx="0" cy="-9.5" r="5.2" fill="${skin}" stroke="#1f2937" stroke-width="1.1"/>`,
    isElf
      ? `<polygon points="-5.5,-12 0,-23 5.5,-12" fill="${hat}" stroke="#1f2937" stroke-width="1"/><circle cx="0" cy="-23" r="1.8" fill="#fbbf24"/>`
      : `<path d="M-5.5,-11 C-5,-18 5,-18 5.5,-11 Z" fill="${hat}" stroke="#1f2937" stroke-width="1"/><circle cx="0" cy="-17.5" r="2" fill="#f8fafc"/>`,
    `<circle cx="-1.8" cy="-9.5" r="0.9" fill="#1f2937"/>`,
    `<circle cx="1.8" cy="-9.5" r="0.9" fill="#1f2937"/>`,
    `</g>`,
  ].join("");
}

function drawDecoyGiftPile(x, y, scale, rng) {
  const c1 = pick(rng, PALETTE.reds);
  const c2 = pick(rng, PALETTE.blues);
  const c3 = pick(rng, PALETTE.greens);
  return [
    `<g transform="translate(${r(x)},${r(y)}) scale(${r(scale)})">`,
    `<rect x="-14" y="-8" width="16" height="14" rx="1.5" fill="${c1}" stroke="#241914" stroke-width="1.2"/>`,
    `<rect x="-7" y="-8" width="3" height="14" fill="#fbbf24"/>`,
    `<rect x="-14" y="-2" width="16" height="3" fill="#fbbf24"/>`,
    `<rect x="1" y="-6" width="13" height="12" rx="1.5" fill="${c2}" stroke="#241914" stroke-width="1.2"/>`,
    `<rect x="6" y="-6" width="3" height="12" fill="#f8fafc"/>`,
    `<rect x="-7" y="-17" width="12" height="10" rx="1.5" fill="${c3}" stroke="#241914" stroke-width="1.2"/>`,
    `<rect x="-2" y="-17" width="2.5" height="10" fill="#dc2626"/>`,
    `</g>`,
  ].join("");
}

function drawDecoySnowman(x, y, scale, rng) {
  const scarf = pick(rng, PALETTE.scarves);
  return [
    `<g transform="translate(${r(x)},${r(y)}) scale(${r(scale)})">`,
    `<ellipse cx="0" cy="13" rx="11" ry="3.5" fill="#64748b" opacity="0.28"/>`,
    `<circle cx="0" cy="6" r="9" fill="#f8fafc" stroke="#334155" stroke-width="1.2"/>`,
    `<circle cx="0" cy="-6" r="6.5" fill="#f8fafc" stroke="#334155" stroke-width="1.2"/>`,
    `<rect x="-6" y="-1" width="12" height="3" rx="1" fill="${scarf}"/>`,
    `<rect x="-7" y="-13" width="14" height="2.5" rx="1" fill="#1e293b"/>`,
    `<rect x="-4.5" y="-19" width="9" height="6" fill="#1e293b"/>`,
    `<polygon points="0,-6 6,-5 0,-4" fill="#f97316"/>`,
    `</g>`,
  ].join("");
}

function drawMarketStall(x, y, rng, label) {
  const stripe1 = pick(rng, PALETTE.reds);
  const stripe2 = "#f8fafc";
  const g = [`<g transform="translate(${r(x)},${r(y)})">`];
  g.push(`<ellipse cx="35" cy="46" rx="40" ry="7" fill="#64748b" opacity="0.28"/>`);
  // Counter
  g.push(`<rect x="4" y="20" width="62" height="24" rx="2" fill="#92400e" stroke="#241914" stroke-width="1.5"/>`);
  g.push(`<rect x="2" y="16" width="66" height="6" rx="2" fill="#b45309" stroke="#241914" stroke-width="1.2"/>`);
  // Goods on counter
  for (let gx = 10; gx <= 56; gx += 11) {
    const col = pick(rng, [...PALETTE.reds, ...PALETTE.golds, ...PALETTE.greens]);
    g.push(`<circle cx="${gx}" cy="13" r="4" fill="${col}" stroke="#241914" stroke-width="0.9"/>`);
  }
  // Posts
  g.push(`<rect x="5" y="-12" width="5" height="32" fill="#78350f"/>`);
  g.push(`<rect x="60" y="-12" width="5" height="32" fill="#78350f"/>`);
  // Striped awning
  for (let i = 0; i < 6; i++) {
    const ax = i * 12;
    g.push(`<rect x="${ax}" y="-18" width="12" height="16" fill="${i % 2 === 0 ? stripe1 : stripe2}" stroke="#241914" stroke-width="1"/>`);
  }
  g.push(
    `<rect x="12" y="25" width="46" height="13" rx="2" fill="#fef3c7" stroke="#78350f" stroke-width="1"/>`,
    `<text x="35" y="34.5" font-size="8" font-weight="bold" font-family="sans-serif" fill="#7c2d12" text-anchor="middle">${label}</text>`,
    `</g>`
  );
  return g.join("");
}

function drawStreetLamp(x, y) {
  return [
    `<g transform="translate(${r(x)},${r(y)})">`,
    `<circle cx="0" cy="-34" r="18" fill="#fef08a" opacity="0.22"/>`,
    `<rect x="-2" y="-32" width="4" height="34" fill="#1e293b"/>`,
    `<rect x="-6" y="-2" width="12" height="4" rx="1.5" fill="#1e293b"/>`,
    `<polygon points="-6,-32 6,-32 4,-40 -4,-40" fill="#fef08a" stroke="#1e293b" stroke-width="1.3"/>`,
    `<polygon points="-8,-40 8,-40 0,-45" fill="#1e293b"/>`,
    `<circle cx="0" cy="-28" r="2.2" fill="#dc2626"/>`,
    `</g>`,
  ].join("");
}

function generateChristmasVillage() {
  const rng = createRng(20261225);
  const parts = [];

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">`,
    `<defs>`,
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="#0b1d2e"/>`,
    `<stop offset="65%" stop-color="#19354d"/>`,
    `<stop offset="100%" stop-color="#2c536f"/>`,
    `</linearGradient>`,
    `<linearGradient id="aurora" x1="0" y1="0" x2="1" y2="0.4">`,
    `<stop offset="0%" stop-color="#10b981" stop-opacity="0"/>`,
    `<stop offset="35%" stop-color="#34d399" stop-opacity="0.24"/>`,
    `<stop offset="68%" stop-color="#60a5fa" stop-opacity="0.2"/>`,
    `<stop offset="100%" stop-color="#10b981" stop-opacity="0"/>`,
    `</linearGradient>`,
    `<linearGradient id="snowGround" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="#e2edf7"/>`,
    `<stop offset="50%" stop-color="#f1f5f9"/>`,
    `<stop offset="100%" stop-color="#dbeafe"/>`,
    `</linearGradient>`,
    `<radialGradient id="pondIce" cx="50%" cy="45%" r="55%">`,
    `<stop offset="0%" stop-color="#e0f2fe"/>`,
    `<stop offset="70%" stop-color="#bae6fd"/>`,
    `<stop offset="100%" stop-color="#7dd3fc"/>`,
    `</radialGradient>`,
    `</defs>`
  );

  // Sky + Aurora + Moon + Stars
  parts.push(`<rect width="1600" height="260" fill="url(#sky)"/>`);
  parts.push(`<path d="M0,120 Q340,40 680,105 T1360,70 L1600,95 L1600,190 Q1200,130 820,175 T0,165 Z" fill="url(#aurora)"/>`);
  parts.push(`<circle cx="1390" cy="78" r="34" fill="#fef9c3" opacity="0.92"/>`);
  parts.push(`<circle cx="1402" cy="72" r="29" fill="#132a3e" opacity="0.25"/>`);
  for (let i = 0; i < 85; i++) {
    const sx = rng() * 1600;
    const sy = rng() * 160;
    const sr = 0.8 + rng() * 1.8;
    parts.push(`<circle cx="${r(sx)}" cy="${r(sy)}" r="${r(sr)}" fill="#fef9c3" opacity="${r(0.45 + rng() * 0.55)}"/>`);
  }

  // Distant snowy mountains + hills
  parts.push(
    `<path d="M0,220 L160,115 L310,205 L490,105 L690,210 L880,110 L1080,205 L1260,120 L1460,195 L1600,130 L1600,260 L0,260 Z" fill="#334e68"/>`,
    `<path d="M0,225 Q260,175 540,215 T1120,200 T1600,220 L1600,1000 L0,1000 Z" fill="url(#snowGround)"/>`
  );

  // Subtle snow hills contour lines
  parts.push(
    `<path d="M0,340 Q420,290 820,350 T1600,320" fill="none" stroke="#cbd5e1" stroke-width="3" opacity="0.6"/>`,
    `<path d="M0,690 Q360,645 780,700 T1600,665" fill="none" stroke="#cbd5e1" stroke-width="3" opacity="0.55"/>`
  );

  // Winding cobblestone/winter roads
  parts.push(
    `<path d="M-20,515 Q280,455 540,515 T1100,480 T1620,530" fill="none" stroke="#cbd5e1" stroke-width="64" stroke-linecap="round"/>`,
    `<path d="M-20,515 Q280,455 540,515 T1100,480 T1620,530" fill="none" stroke="#94a3b8" stroke-width="52" stroke-linecap="round" stroke-dasharray="14 18" opacity="0.4"/>`,
    `<path d="M780,210 Q740,420 795,550 T840,990" fill="none" stroke="#cbd5e1" stroke-width="52" stroke-linecap="round"/>`,
    `<path d="M290,260 Q320,520 270,980" fill="none" stroke="#cbd5e1" stroke-width="36" stroke-linecap="round" opacity="0.8"/>`,
    `<path d="M1260,250 Q1290,560 1230,980" fill="none" stroke="#cbd5e1" stroke-width="36" stroke-linecap="round" opacity="0.8"/>`
  );

  // Frozen Skating Pond (center-right)
  parts.push(
    `<ellipse cx="1060" cy="645" rx="195" ry="105" fill="#94a3b8" opacity="0.45"/>`,
    `<ellipse cx="1060" cy="640" rx="185" ry="96" fill="url(#pondIce)" stroke="#64748b" stroke-width="3"/>`,
    `<path d="M960,625 Q1020,650 1070,620 T1160,645" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7"/>`,
    `<path d="M990,665 Q1050,645 1130,670" fill="none" stroke="#ffffff" stroke-width="1.8" opacity="0.6"/>`,
    // Wooden bridge over edge of pond
    `<rect x="885" y="595" width="76" height="28" rx="4" fill="#78350f" stroke="#241914" stroke-width="1.6"/>`,
    `<line x1="885" y1="601" x2="961" y2="601" stroke="#b45309" stroke-width="2"/>`,
    `<line x1="885" y1="617" x2="961" y2="617" stroke="#b45309" stroke-width="2"/>`
  );

  // Background pine forest along upper ridge
  for (let x = 25; x < 1580; x += 38) {
    const y = 215 + (rng() - 0.5) * 45;
    const sc = 0.72 + rng() * 0.42;
    parts.push(drawSnowyPine(x, y, sc, rng, rng() > 0.7));
  }

  // Cottages & Village Shops (14 buildings)
  const buildings = [
    [60, 260, 118, 86, "BAKERY"],
    [220, 245, 110, 82, ""],
    [390, 275, 126, 90, "TOYS"],
    [590, 245, 116, 86, "POST"],
    [875, 240, 132, 92, "INN"],
    [1065, 265, 112, 82, ""],
    [1245, 245, 122, 88, "GIFTS"],
    [1425, 265, 116, 86, ""],
    [70, 620, 128, 92, "COCOA"],
    [345, 610, 116, 84, ""],
    [545, 665, 122, 88, ""],
    [1365, 600, 130, 92, "MUSIC"],
    [95, 835, 124, 88, ""],
    [1370, 835, 126, 90, ""],
  ];
  for (const [bx, by, bw, bh, lbl] of buildings) {
    parts.push(drawCottage(bx, by, bw, bh, rng, lbl));
  }

  // Grand Town Square Christmas Tree (center)
  parts.push(drawSnowyPine(795, 500, 2.35, rng, true));
  // Fence & presents around grand tree
  for (let a = 0; a < 8; a++) {
    const px = 795 + Math.cos((a / 8) * Math.PI * 2) * 58;
    const py = 505 + Math.sin((a / 8) * Math.PI * 2) * 24;
    parts.push(drawDecoyGiftPile(px, py, 0.72, rng));
  }

  // 6 Market Stalls
  const stalls = [
    [475, 430, "COCOA"],
    [580, 425, "CANDY"],
    [920, 415, "WREATH"],
    [1030, 420, "COOKIES"],
    [505, 855, "TOYS"],
    [1060, 855, "CIDER"],
  ];
  for (const [sx, sy, lbl] of stalls) {
    parts.push(drawMarketStall(sx, sy, rng, lbl));
  }

  // Parked Red Sleigh
  parts.push(
    `<g transform="translate(655, 825)">`,
    `<ellipse cx="35" cy="36" rx="44" ry="8" fill="#64748b" opacity="0.3"/>`,
    `<path d="M5,32 L68,32 C78,32 82,22 74,18" fill="none" stroke="#e8b85b" stroke-width="3.5" stroke-linecap="round"/>`,
    `<path d="M8,24 L14,4 L54,12 C62,14 66,24 58,28 L12,28 Z" fill="#c83737" stroke="#241914" stroke-width="1.8"/>`,
    `<rect x="18" y="-4" width="24" height="14" rx="2" fill="#16a34a" stroke="#241914" stroke-width="1.2"/>`,
    `<rect x="28" y="-4" width="4" height="14" fill="#fbbf24"/>`,
    `</g>`
  );

  // Midground & Foreground Snow-laden Pines (34 trees)
  const treeCoords = [
    [35, 415], [185, 415], [355, 425], [1185, 390], [1345, 415], [1545, 410],
    [45, 565], [220, 565], [470, 575], [665, 560], [1325, 555], [1535, 565],
    [250, 745], [450, 755], [705, 735], [885, 775], [1285, 755], [1535, 765],
    [35, 920], [320, 935], [685, 940], [925, 930], [1220, 935], [1545, 930],
    [165, 775], [625, 385], [975, 355], [1155, 485], [1465, 470], [415, 895],
  ];
  for (const [tx, ty] of treeCoords) {
    parts.push(drawSnowyPine(tx, ty, 0.78 + rng() * 0.45, rng, rng() > 0.55));
  }

  // Streetlamps along main road & pond
  const lamps = [
    [145, 490], [360, 485], [645, 490], [910, 470], [1170, 475], [1455, 505],
    [760, 620], [795, 795], [1255, 650], [305, 760],
  ];
  for (const [lx, ly] of lamps) {
    parts.push(drawStreetLamp(lx, ly));
  }

  // Decoy Snowmen & Gift Piles scattered for Where's-Waldo density
  for (let i = 0; i < 16; i++) {
    const sx = 60 + rng() * 1480;
    const sy = 285 + rng() * 680;
    parts.push(drawDecoySnowman(sx, sy, 0.75 + rng() * 0.35, rng));
  }
  for (let i = 0; i < 20; i++) {
    const gx = 55 + rng() * 1490;
    const gy = 290 + rng() * 680;
    parts.push(drawDecoyGiftPile(gx, gy, 0.68 + rng() * 0.32, rng));
  }

  // Ice skaters on pond
  for (let i = 0; i < 9; i++) {
    const px = 945 + rng() * 230;
    const py = 590 + rng() * 100;
    parts.push(drawVillager(px, py, 0.92 + rng() * 0.2, rng, false));
  }

  // 42 Villagers strolling the village
  for (let i = 0; i < 42; i++) {
    const vx = 55 + rng() * 1490;
    const vy = 320 + rng() * 645;
    parts.push(drawVillager(vx, vy, 0.88 + rng() * 0.26, rng, false));
  }

  // Festive overhead bunting lines
  const buntingRows = [
    [130, 355, 430, 375],
    [490, 375, 740, 365],
    [850, 355, 1180, 375],
    [1220, 365, 1495, 370],
  ];
  for (const [x1, y1, x2, y2] of buntingRows) {
    parts.push(`<path d="M${x1},${y1} Q${r((x1 + x2) / 2)},${r((y1 + y2) / 2 + 22)} ${x2},${y2}" fill="none" stroke="#1e293b" stroke-width="1.4"/>`);
    const steps = 10;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const bx = x1 + (x2 - x1) * t;
      const by = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 14;
      const col = pick(rng, [...PALETTE.reds, ...PALETTE.golds, ...PALETTE.greens]);
      parts.push(`<polygon points="${r(bx - 4)},${r(by)} ${r(bx + 4)},${r(by)} ${r(bx)},${r(by + 8)}" fill="${col}"/>`);
    }
  }

  // Soft falling snow dots across scene
  for (let i = 0; i < 120; i++) {
    parts.push(`<circle cx="${r(rng() * 1600)}" cy="${r(rng() * 1000)}" r="${r(1 + rng() * 2)}" fill="#ffffff" opacity="${r(0.35 + rng() * 0.45)}"/>`);
  }

  parts.push(`</svg>`);
  return parts.join("");
}

function drawToyItem(x, y, type, rng) {
  const col = pick(rng, [...PALETTE.reds, ...PALETTE.blues, ...PALETTE.golds, ...PALETTE.greens]);
  if (type === 0) {
    // Gift box
    return `<g transform="translate(${r(x)},${r(y)})"><rect x="-9" y="-9" width="18" height="16" rx="2" fill="${col}" stroke="#241914" stroke-width="1.2"/><rect x="-2" y="-9" width="4" height="16" fill="#fef08a"/><rect x="-9" y="-3" width="18" height="3.5" fill="#fef08a"/></g>`;
  }
  if (type === 1) {
    // Teddy bear
    return `<g transform="translate(${r(x)},${r(y)})"><circle cx="-5" cy="-11" r="3" fill="#b45309" stroke="#241914" stroke-width="1"/><circle cx="5" cy="-11" r="3" fill="#b45309" stroke="#241914" stroke-width="1"/><ellipse cx="0" cy="2" rx="7" ry="8" fill="#b45309" stroke="#241914" stroke-width="1.1"/><circle cx="0" cy="-7" r="6" fill="#d97706" stroke="#241914" stroke-width="1.1"/><circle cx="0" cy="-6" r="2.2" fill="#fde68a"/></g>`;
  }
  if (type === 2) {
    // Toy train engine
    return `<g transform="translate(${r(x)},${r(y)})"><rect x="-11" y="-6" width="22" height="10" rx="2" fill="${col}" stroke="#241914" stroke-width="1.1"/><rect x="-10" y="-12" width="9" height="7" fill="#1e293b"/><rect x="4" y="-11" width="4" height="5" fill="#fbbf24"/><circle cx="-6" cy="5" r="3.5" fill="#1e293b"/><circle cx="6" cy="5" r="3.5" fill="#1e293b"/></g>`;
  }
  if (type === 3) {
    // Toy drum
    return `<g transform="translate(${r(x)},${r(y)})"><rect x="-9" y="-7" width="18" height="13" rx="2" fill="${col}" stroke="#241914" stroke-width="1.1"/><ellipse cx="0" cy="-7" rx="9" ry="3" fill="#fef3c7" stroke="#241914" stroke-width="1"/><path d="M-7,-5 L-2,5 L3,-5 L8,5" fill="none" stroke="#fbbf24" stroke-width="1.4"/></g>`;
  }
  // Stacked blocks / duck
  return `<g transform="translate(${r(x)},${r(y)})"><rect x="-8" y="-2" width="8" height="8" fill="#dc2626" stroke="#241914" stroke-width="1"/><rect x="1" y="-2" width="8" height="8" fill="#2563eb" stroke="#241914" stroke-width="1"/><rect x="-3.5" y="-10" width="8" height="8" fill="#fbbf24" stroke="#241914" stroke-width="1"/></g>`;
}

function drawShelfUnit(x, y, w, rows, rng) {
  const g = [`<g transform="translate(${r(x)},${r(y)})">`];
  const rowH = 34;
  const totalH = rows * rowH + 14;
  g.push(`<rect x="0" y="0" width="${w}" height="${totalH}" rx="3" fill="#5c3317" stroke="#241914" stroke-width="1.8"/>`);
  for (let row = 0; row < rows; row++) {
    const sy = 8 + row * rowH;
    g.push(`<rect x="5" y="${sy}" width="${w - 10}" height="${rowH - 6}" fill="#3e200d"/>`);
    for (let tx = 20; tx < w - 16; tx += 26) {
      g.push(drawToyItem(tx, sy + rowH - 15, Math.floor(rng() * 5), rng));
    }
  }
  g.push(`</g>`);
  return g.join("");
}

function drawWorkbench(x, y, w, rng) {
  const g = [`<g transform="translate(${r(x)},${r(y)})">`];
  g.push(`<ellipse cx="${r(w / 2)}" cy="46" rx="${r(w * 0.52)}" ry="8" fill="#2a1608" opacity="0.35"/>`);
  g.push(`<rect x="8" y="16" width="8" height="30" fill="#78350f" stroke="#241914" stroke-width="1.2"/>`);
  g.push(`<rect x="${w - 16}" y="16" width="8" height="30" fill="#78350f" stroke="#241914" stroke-width="1.2"/>`);
  g.push(`<rect x="0" y="10" width="${w}" height="10" rx="2" fill="#b45309" stroke="#241914" stroke-width="1.5"/>`);
  for (let tx = 20; tx < w - 16; tx += 28) {
    g.push(drawToyItem(tx, 3, Math.floor(rng() * 5), rng));
  }
  // Wrapping ribbon spool
  g.push(`<circle cx="${w - 16}" cy="5" r="5" fill="#dc2626" stroke="#241914" stroke-width="1"/>`);
  g.push(`<circle cx="${w - 16}" cy="5" r="2" fill="#fbbf24"/>`);
  g.push(`</g>`);
  return g.join("");
}

function drawCandyColumn(x, y, h) {
  const g = [`<g transform="translate(${r(x)},${r(y)})">`];
  g.push(`<rect x="-10" y="0" width="20" height="${h}" fill="#f8fafc" stroke="#241914" stroke-width="1.6"/>`);
  for (let sy = 6; sy < h - 8; sy += 22) {
    g.push(`<polygon points="-10,${sy} 10,${sy + 9} 10,${sy + 18} -10,${sy + 9}" fill="#c83737"/>`);
  }
  g.push(`<rect x="-14" y="-6" width="28" height="10" rx="2" fill="#e8b85b" stroke="#241914" stroke-width="1.3"/>`);
  g.push(`<rect x="-14" y="${h - 4}" width="28" height="10" rx="2" fill="#e8b85b" stroke="#241914" stroke-width="1.3"/>`);
  g.push(`</g>`);
  return g.join("");
}

function generateSantaWorkshop() {
  const rng = createRng(12252026);
  const parts = [];

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">`,
    `<defs>`,
    `<linearGradient id="wallBg" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="#4a2716"/>`,
    `<stop offset="100%" stop-color="#6b3a22"/>`,
    `</linearGradient>`,
    `<linearGradient id="floorBg" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="#9a5b32"/>`,
    `<stop offset="100%" stop-color="#7c4421"/>`,
    `</linearGradient>`,
    `<radialGradient id="hearthGlow" cx="50%" cy="60%" r="55%">`,
    `<stop offset="0%" stop-color="#fbbf24" stop-opacity="0.55"/>`,
    `<stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>`,
    `</radialGradient>`,
    `</defs>`
  );

  // Timber Wall & Plank Floor
  parts.push(`<rect width="1600" height="390" fill="url(#wallBg)"/>`);
  parts.push(`<rect y="390" width="1600" height="610" fill="url(#floorBg)"/>`);
  // Wall paneling & floor planks
  for (let wx = 0; wx <= 1600; wx += 80) {
    parts.push(`<line x1="${wx}" y1="0" x2="${wx}" y2="390" stroke="#361c0f" stroke-width="2" opacity="0.5"/>`);
  }
  for (let fy = 390; fy <= 1000; fy += 34) {
    parts.push(`<line x1="0" y1="${fy}" x2="1600" y2="${fy}" stroke="#4a2511" stroke-width="1.6" opacity="0.55"/>`);
  }
  // Baseboard trim
  parts.push(`<rect y="378" width="1600" height="16" fill="#3a1f12" stroke="#241914" stroke-width="1.5"/>`);

  // Arched Frosted Windows showing starry night
  for (const wx of [190, 560, 1020, 1380]) {
    parts.push(
      `<g transform="translate(${wx},45)">`,
      `<path d="M-55,155 L-55,55 A55,55 0 0,1 55,55 L55,155 Z" fill="#0f2942" stroke="#3a1f12" stroke-width="8"/>`,
      `<circle cx="-20" cy="40" r="2" fill="#fef9c3"/>`,
      `<circle cx="24" cy="30" r="1.8" fill="#fef9c3"/>`,
      `<circle cx="15" cy="70" r="1.5" fill="#fef9c3"/>`,
      `<line x1="0" y1="0" x2="0" y2="155" stroke="#5c3317" stroke-width="4"/>`,
      `<line x1="-55" y1="88" x2="55" y2="88" stroke="#5c3317" stroke-width="4"/>`,
      `<path d="M-52,152 Q-20,140 0,149 Q25,140 52,152 Z" fill="#f8fafc" opacity="0.85"/>`,
      `</g>`
    );
  }

  // Grand Stone Fireplace (center wall)
  parts.push(
    `<g transform="translate(800,382)">`,
    `<circle cx="0" cy="-60" r="170" fill="url(#hearthGlow)"/>`,
    `<rect x="-95" y="-230" width="190" height="230" rx="6" fill="#64748b" stroke="#1e293b" stroke-width="2.2"/>`,
    `<rect x="-108" y="-145" width="216" height="16" rx="3" fill="#5c3317" stroke="#241914" stroke-width="1.8"/>`,
    `<path d="M-55,0 L-55,-85 A55,55 0 0,1 55,-85 L55,0 Z" fill="#1c1917" stroke="#334155" stroke-width="3"/>`,
    // Fire flames
    `<path d="M-32,-4 C-28,-44 -10,-58 0,-75 C12,-54 26,-42 32,-4 Z" fill="#f97316"/>`,
    `<path d="M-18,-4 C-14,-30 -4,-42 0,-52 C6,-40 14,-28 18,-4 Z" fill="#fde047"/>`,
    // Hanging stockings on mantel
    `<path d="M-75,-129 v22 c0,6 -10,12 -10,12 s-8,-4 -4,-10 l4,-4 v-20 z" fill="#c83737" stroke="#241914" stroke-width="1.3"/>`,
    `<path d="M-25,-129 v22 c0,6 -10,12 -10,12 s-8,-4 -4,-10 l4,-4 v-20 z" fill="#16a34a" stroke="#241914" stroke-width="1.3"/>`,
    `<path d="M25,-129 v22 c0,6 -10,12 -10,12 s-8,-4 -4,-10 l4,-4 v-20 z" fill="#c83737" stroke="#241914" stroke-width="1.3"/>`,
    `<path d="M75,-129 v22 c0,6 -10,12 -10,12 s-8,-4 -4,-10 l4,-4 v-20 z" fill="#2563eb" stroke="#241914" stroke-width="1.3"/>`,
    // Wreath above mantel
    `<circle cx="0" cy="-185" r="24" fill="none" stroke="#15803d" stroke-width="9"/>`,
    `<circle cx="0" cy="-163" r="5" fill="#dc2626"/>`,
    `</g>`
  );

  // Plush Festive Rugs on Floor
  parts.push(
    `<ellipse cx="800" cy="495" rx="230" ry="62" fill="#991b1b" stroke="#e8b85b" stroke-width="4"/>`,
    `<ellipse cx="800" cy="495" rx="205" ry="48" fill="none" stroke="#f5d083" stroke-width="2" stroke-dasharray="10 6"/>`,
    `<rect x="615" y="745" width="370" height="175" rx="22" fill="#14532d" stroke="#e8b85b" stroke-width="4"/>`,
    `<rect x="632" y="762" width="336" height="141" rx="14" fill="none" stroke="#f5d083" stroke-width="2"/>`
  );

  // Stacked Toy Shelves along back wall
  parts.push(drawShelfUnit(275, 195, 200, 5, rng));
  parts.push(drawShelfUnit(1125, 195, 200, 5, rng));
  parts.push(drawShelfUnit(25, 225, 115, 4, rng));
  parts.push(drawShelfUnit(1460, 225, 115, 4, rng));

  // Candy Cane Columns
  parts.push(drawCandyColumn(495, 30, 355));
  parts.push(drawCandyColumn(1105, 30, 355));

  // Two Winding Toy Conveyor Belts
  parts.push(
    `<path d="M55,615 H560 Q610,615 610,665 V760 Q610,805 560,805 H85" fill="none" stroke="#334155" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="M55,615 H560 Q610,615 610,665 V760 Q610,805 560,805 H85" fill="none" stroke="#64748b" stroke-width="32" stroke-dasharray="14 14" stroke-linecap="round"/>`
  );
  parts.push(
    `<path d="M1545,615 H1040 Q990,615 990,665 V760 Q990,805 1040,805 H1515" fill="none" stroke="#334155" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="M1545,615 H1040 Q990,615 990,665 V760 Q990,805 1040,805 H1515" fill="none" stroke="#64748b" stroke-width="32" stroke-dasharray="14 14" stroke-linecap="round"/>`
  );

  // Toys riding on Conveyor Belts
  for (let tx = 85; tx <= 555; tx += 44) {
    parts.push(drawToyItem(tx, 613, Math.floor(rng() * 5), rng));
    parts.push(drawToyItem(tx + 12, 803, Math.floor(rng() * 5), rng));
  }
  for (let tx = 1045; tx <= 1515; tx += 44) {
    parts.push(drawToyItem(tx, 613, Math.floor(rng() * 5), rng));
    parts.push(drawToyItem(tx - 10, 803, Math.floor(rng() * 5), rng));
  }

  // Workbenches
  parts.push(drawWorkbench(75, 455, 220, rng));
  parts.push(drawWorkbench(355, 455, 210, rng));
  parts.push(drawWorkbench(1035, 455, 210, rng));
  parts.push(drawWorkbench(1305, 455, 220, rng));
  parts.push(drawWorkbench(165, 675, 230, rng));
  parts.push(drawWorkbench(1205, 675, 230, rng));

  // Santa's Ornate Desk with Naughty/Nice Scroll (center)
  parts.push(
    `<g transform="translate(800,825)">`,
    `<rect x="-85" y="-25" width="170" height="58" rx="6" fill="#7c2d12" stroke="#241914" stroke-width="2"/>`,
    `<rect x="-78" y="-20" width="156" height="44" rx="4" fill="#9a3412"/>`,
    // Long parchment scroll
    `<path d="M-35,-12 L25,-12 L32,38 L-28,38 Z" fill="#fef3c7" stroke="#92400e" stroke-width="1.3"/>`,
    `<line x1="-22" y1="-2" x2="14" y2="-2" stroke="#b45309" stroke-width="1.4"/>`,
    `<line x1="-20" y1="8" x2="16" y2="8" stroke="#b45309" stroke-width="1.4"/>`,
    `<line x1="-18" y1="18" x2="12" y2="18" stroke="#b45309" stroke-width="1.4"/>`,
    // Hot cocoa mug + quill
    `<circle cx="52" cy="0" r="8" fill="#c83737" stroke="#241914" stroke-width="1.2"/>`,
    `<circle cx="52" cy="0" r="5.5" fill="#451a03"/>`,
    `<circle cx="-55" cy="-2" r="9" fill="#e8b85b" stroke="#241914" stroke-width="1.2"/>`,
    `</g>`
  );

  // Indoor Decorated Christmas Trees flanking hearth
  parts.push(drawSnowyPine(635, 392, 1.35, rng, true));
  parts.push(drawSnowyPine(965, 392, 1.35, rng, true));

  // Loading Bay Packed Red Sleigh (bottom-right)
  parts.push(
    `<g transform="translate(1310,875)">`,
    `<path d="M0,48 L120,48 C135,48 142,32 130,26" fill="none" stroke="#e8b85b" stroke-width="5" stroke-linecap="round"/>`,
    `<path d="M12,38 L22,2 L92,16 C106,20 112,38 98,42 L18,42 Z" fill="#c83737" stroke="#241914" stroke-width="2"/>`,
    `<rect x="28" y="-12" width="28" height="20" rx="2" fill="#2563eb" stroke="#241914" stroke-width="1.3"/>`,
    `<rect x="58" y="-8" width="24" height="18" rx="2" fill="#16a34a" stroke="#241914" stroke-width="1.3"/>`,
    `<rect x="40" y="-24" width="22" height="16" rx="2" fill="#e8b85b" stroke="#241914" stroke-width="1.3"/>`,
    `</g>`
  );

  // Dense Mounds of Presents & Toy Piles across floor
  for (let i = 0; i < 36; i++) {
    const gx = 55 + rng() * 1490;
    const gy = 435 + rng() * 520;
    parts.push(drawDecoyGiftPile(gx, gy, 0.72 + rng() * 0.35, rng));
  }

  // Scattered Ornaments / Toy clusters
  for (let i = 0; i < 42; i++) {
    const tx = 45 + rng() * 1510;
    const ty = 420 + rng() * 545;
    parts.push(drawToyItem(tx, ty, Math.floor(rng() * 5), rng));
  }

  // 34 Busy Elves across the workshop
  for (let i = 0; i < 34; i++) {
    const ex = 60 + rng() * 1480;
    const ey = 415 + rng() * 540;
    parts.push(drawVillager(ex, ey, 0.92 + rng() * 0.25, rng, true));
  }

  // Hanging Garland + Fairy Lights across ceiling
  for (let gx = 0; gx < 1600; gx += 160) {
    parts.push(
      `<path d="M${gx},10 Q${gx + 80},52 ${gx + 160},10" fill="none" stroke="#15803d" stroke-width="10" stroke-linecap="round"/>`
    );
    for (let s = 1; s < 6; s++) {
      const lx = gx + s * 27;
      const ly = 12 + Math.sin((s / 6) * Math.PI) * 28;
      const col = pick(rng, [...PALETTE.reds, ...PALETTE.golds, ...PALETTE.blues]);
      parts.push(`<circle cx="${r(lx)}" cy="${r(ly)}" r="3.5" fill="${col}"/>`);
    }
  }

  parts.push(`</svg>`);
  return parts.join("");
}

const villageSvg = generateChristmasVillage();
const workshopSvg = generateSantaWorkshop();

writeFileSync(resolve(OUT_DIR, "christmas-village.svg"), villageSvg, "utf8");
writeFileSync(resolve(OUT_DIR, "santa-workshop.svg"), workshopSvg, "utf8");

console.log(
  `Generated christmas-village.svg (${Math.round(villageSvg.length / 1024)} KB) and santa-workshop.svg (${Math.round(workshopSvg.length / 1024)} KB)`
);
