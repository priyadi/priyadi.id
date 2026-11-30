/**
 * An alternative illustration for the post on electric and petrol cars: a
 * fuel pump under its canopy on the left and a charging station under its
 * canopy on the right, side by side, with what feeds each on the horizon
 * behind it: a refinery, and a coal power plant with its transmission line.
 *
 *     node scripts/ilustrasi-spbu-spklu.mjs blog/2026-11/19-emisi-mobil-listrik-vs-bensin/spbu-spklu.png
 *
 * One PNG on a dusk background, so that it reads on the light page as well as
 * the dark one. The pump and the charger sit inside the middle 900 px so that
 * a 4:3 crop on listing pages keeps them whole.
 */
import fs from 'node:fs';
import {Resvg} from '@resvg/resvg-js';

const out = process.argv[2];
if (!out) {
  console.error('usage: node scripts/ilustrasi-spbu-spklu.mjs <out.png>');
  process.exit(1);
}

const W = 1200;
const H = 675;
const GROUND = 570;
const C = {
  skyHigh: '#1d1826',
  skyMid: '#3a2b3f',
  skyLow: '#a55a4b',
  glow: '#f2a65a',
  hill: '#2a2231',
  far: '#1c1722',
  farEdge: '#3b3144',
  road: '#17131b',
  kerb: '#4a3f52',
  ink: '#efe9ea',
  soft: '#aba1ab',
  steel: '#6f6476',
  steelDark: '#3b3144',
  ice: '#d9603a',
  iceDark: '#9c3d22',
  ev: '#3987e5',
  evDark: '#225aa3',
  screen: '#141c28',
  lamp: '#ffe2b8',
  amber: '#ffd27a',
  green: '#7fca9b',
  hose: '#0f0c12',
  smoke: '#b8aeb6',
};

const stroke = (color, width = 2) =>
  `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
svg += `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.skyHigh}"/>
    <stop offset="0.55" stop-color="${C.skyMid}"/>
    <stop offset="1" stop-color="${C.skyLow}"/>
  </linearGradient>
  <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="${C.glow}" stop-opacity="0.7"/>
    <stop offset="1" stop-color="${C.glow}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="iceBody" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${C.ice}"/><stop offset="1" stop-color="${C.iceDark}"/>
  </linearGradient>
  <linearGradient id="evBody" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${C.ev}"/><stop offset="1" stop-color="${C.evDark}"/>
  </linearGradient>
  <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#57495f"/><stop offset="1" stop-color="#2c2433"/>
  </linearGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.lamp}" stop-opacity="0.13"/>
    <stop offset="1" stop-color="${C.lamp}" stop-opacity="0"/>
  </linearGradient>
  <filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="blur3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>`;

svg += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
svg += `<ellipse cx="600" cy="${GROUND - 20}" rx="560" ry="170" fill="url(#sun)"/>`;

const plume = (x, y, dx, dy, n, r0, grow, opacity) => {
  let g = `<g fill="${C.smoke}" filter="url(#blur6)">`;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    g += `<circle cx="${(x + dx * t).toFixed(1)}" cy="${(y + dy * t * (0.6 + 0.4 * t)).toFixed(1)}" r="${(r0 + grow * t).toFixed(1)}" opacity="${(opacity * (1 - 0.75 * t)).toFixed(2)}"/>`;
  }
  return g + `</g>`;
};

/* The horizon. */
const HZ = GROUND - 40;
svg += `<path d="M0 ${GROUND} V${HZ - 30} Q150 ${HZ - 62} 300 ${HZ - 38} T620 ${HZ - 44} T900 ${HZ - 52} T1200 ${HZ - 34} V${GROUND}Z" fill="${C.hill}"/>`;

/* Behind the pump, a refinery: columns, tanks and a flare. */
svg += `<g fill="${C.far}" stroke="${C.farEdge}" stroke-width="1.5" stroke-linejoin="round">
  <rect x="26" y="${HZ - 150}" width="16" height="150"/>
  <rect x="52" y="${HZ - 110}" width="22" height="110" rx="10"/>
  <rect x="84" y="${HZ - 84}" width="14" height="84"/>
  <path d="M440 ${HZ} v-34 q34 -18 68 0 v34Z"/>
  <path d="M516 ${HZ} v-26 q26 -14 52 0 v26Z"/>
  <rect x="576" y="${HZ - 190}" width="7" height="190"/>
</g>`;
svg += `<path d="M26 ${HZ - 120}h16M26 ${HZ - 90}h16M26 ${HZ - 60}h16M42 ${HZ - 96}h10M74 ${HZ - 60}h10" ${stroke(C.farEdge, 1.5)}/>`;
svg += `<path d="M579.5 ${HZ - 190} q-10 -16 0 -34 q10 18 0 34Z" fill="${C.amber}"/>`;
svg += `<circle cx="579.5" cy="${HZ - 204}" r="16" fill="${C.glow}" opacity="0.5" filter="url(#blur6)"/>`;

/* Behind the charger, a coal power plant and the line that leaves it. */
svg += plume(686, HZ - 214, -120, -60, 10, 6, 24, 0.6);
svg += `<g fill="${C.far}" stroke="${C.farEdge}" stroke-width="1.5" stroke-linejoin="round">
  <path d="M680 ${HZ} L683 ${HZ - 214} h7 L693 ${HZ}Z"/>
  <rect x="622" y="${HZ - 70}" width="48" height="70"/>
</g>`;
svg += `<path d="M683.4 ${HZ - 196}h6.4M683.2 ${HZ - 178}h6.8" stroke="${C.ice}" stroke-width="6"/>`;
const pylon = (x, top, base) => {
  const h = base - top;
  const w = h * 0.16;
  return `<path d="M${x - w} ${base} L${x - w * 0.25} ${top} h${w * 0.5} L${x + w} ${base} M${x - w * 0.8} ${base - h * 0.3} L${x + w * 0.62} ${base - h * 0.55} M${x + w * 0.8} ${base - h * 0.3} L${x - w * 0.62} ${base - h * 0.55} M${x - w * 1.5} ${top + h * 0.12} h${w * 3} M${x - w * 1.1} ${top + h * 0.3} h${w * 2.2}" ${stroke(C.far, Math.max(1.5, h / 50))}/>`;
};
svg += pylon(1160, HZ - 200, GROUND - 10);
svg += `<path d="M670 ${HZ - 50} Q930 ${HZ - 60} 1129 ${HZ - 176} M670 ${HZ - 50} Q960 ${HZ - 40} 1191 ${HZ - 176}" ${stroke(C.far, 1.6)}/>`;

/* The forecourt. */
svg += `<rect x="0" y="${GROUND - 12}" width="${W}" height="${H - GROUND + 12}" fill="${C.road}"/>`;
svg += `<path d="M0 ${GROUND - 12}H${W}" ${stroke(C.farEdge, 2)}/>`;

/* A canopy on one column, with a coloured fascia and lamps underneath that
 * light the island below. */
const ROOF = 150;
const canopy = (x0, x1, colour, column) => {
  let g = '';
  g += `<path d="M${x0 + 30} ${ROOF + 44} L${x0 - 30} ${GROUND + 70} H${x1 + 30} L${x1 - 30} ${ROOF + 44}Z" fill="url(#beam)"/>`;
  g += `<rect x="${column - 13}" y="${ROOF + 40}" width="26" height="${GROUND - ROOF - 40}" fill="${C.steelDark}" stroke="${C.steel}" stroke-width="1.5"/>`;
  g += `<path d="M${x0} ${ROOF + 44} L${x0 + 14} ${ROOF} H${x1 - 14} L${x1} ${ROOF + 44}Z" fill="url(#roof)" stroke="${C.steel}" stroke-width="1.5" stroke-linejoin="round"/>`;
  g += `<path d="M${x0 + 4} ${ROOF + 30} H${x1 - 4}" stroke="${colour}" stroke-width="9"/>`;
  for (let x = x0 + 60; x < x1 - 30; x += 90) {
    g += `<rect x="${x - 18}" y="${ROOF + 44}" width="36" height="5" rx="2" fill="${C.lamp}"/>`;
    g += `<ellipse cx="${x}" cy="${ROOF + 50}" rx="30" ry="8" fill="${C.lamp}" opacity="0.5" filter="url(#blur6)"/>`;
  }
  return g;
};
/* The island a pump or charger stands on. */
const island = (x0, x1) =>
  `<ellipse cx="${(x0 + x1) / 2}" cy="${GROUND + 8}" rx="${(x1 - x0) / 2 + 20}" ry="8" fill="#000" opacity="0.5" filter="url(#blur3)"/>
   <rect x="${x0}" y="${GROUND - 14}" width="${x1 - x0}" height="18" rx="6" fill="${C.kerb}" stroke="${C.steel}" stroke-width="1.5"/>`;

const TOP = 296;
const BASE = GROUND - 14;

/* ---- The fuel pump --------------------------------------------------- */
const F = {x: 250, w: 150};
svg += canopy(80, 560, C.ice, F.x + F.w / 2);
svg += island(F.x - 60, F.x + F.w + 70);
svg += `<rect x="${F.x}" y="${TOP}" width="${F.w}" height="${BASE - TOP}" rx="8" fill="url(#iceBody)" stroke="${C.road}" stroke-width="1.5"/>`;
svg += `<rect x="${F.x - 6}" y="${TOP - 12}" width="${F.w + 12}" height="22" rx="6" fill="${C.ink}"/>`;
/* The display: three rows of figures, as bars. */
svg += `<rect x="${F.x + 16}" y="${TOP + 28}" width="${F.w - 32}" height="84" rx="4" fill="${C.screen}"/>`;
for (const [i, w] of [[0, 78], [1, 60], [2, 44]]) {
  svg += `<rect x="${F.x + F.w - 26 - w}" y="${TOP + 40 + i * 24}" width="${w}" height="${i ? 9 : 13}" rx="2" fill="${i ? C.soft : C.amber}"/>`;
}
/* Grade buttons. */
for (const [i, colour] of [[0, C.green], [1, C.amber], [2, C.ink]]) {
  svg += `<rect x="${F.x + 18 + i * 40}" y="${TOP + 126}" width="32" height="18" rx="3" fill="${colour}" opacity="0.9"/>`;
}
/* A drop, for fuel. */
svg += `<path d="M${F.x + F.w / 2} ${TOP + 166} q-22 30 -22 44 a22 22 0 0 0 44 0 q0 -14 -22 -44Z" fill="${C.ink}" opacity="0.92"/>`;
/* The hose: out of the top of the side, down in a loop, up to the nozzle in
 * its holster. */
const HX = F.x + F.w;
svg += `<rect x="${HX}" y="${TOP + 96}" width="20" height="64" rx="4" fill="${C.steelDark}" stroke="${C.steel}" stroke-width="1.5"/>`;
svg += `<path d="M${HX + 2} ${TOP + 26} h16 C${HX + 76} ${TOP + 26} ${HX + 70} ${BASE - 24} ${HX + 44} ${BASE - 26} S${HX + 26} ${TOP + 190} ${HX + 26} ${TOP + 150}" ${stroke(C.hose, 8)}/>`;
svg += `<path d="M${HX + 26} ${TOP + 152} v-36 l-16 -20" ${stroke(C.soft, 9)}/>`;
svg += `<path d="M${HX + 26} ${TOP + 150} v-30" ${stroke(C.ice, 13)}/>`;
svg += `<path d="M${HX + 33} ${TOP + 150} q14 -14 0 -30" ${stroke(C.soft, 3)}/>`;

/* ---- The charging station -------------------------------------------- */
const E = {x: 800, w: 130};
svg += canopy(640, 1120, C.ev, E.x + E.w / 2);
svg += island(E.x - 70, E.x + E.w + 60);
svg += `<rect x="${E.x}" y="${TOP - 10}" width="${E.w}" height="${BASE - TOP + 10}" rx="22" fill="${C.ink}" stroke="${C.road}" stroke-width="1.5"/>`;
svg += `<rect x="${E.x}" y="${TOP + 150}" width="${E.w}" height="${BASE - TOP - 150}" rx="0" fill="url(#evBody)"/>`;
svg += `<path d="M${E.x} ${BASE - 22} v22 h${E.w} v-22Z" fill="url(#evBody)"/>`;
/* The screen: a bolt and a battery filling up. */
svg += `<rect x="${E.x + 16}" y="${TOP + 14}" width="${E.w - 32}" height="112" rx="8" fill="${C.screen}"/>`;
svg += `<path d="M${E.x + E.w / 2 + 6} ${TOP + 26} l-22 34 h16 l-8 28 l26 -38 h-16z" fill="${C.green}"/>`;
svg += `<rect x="${E.x + 28}" y="${TOP + 100}" width="${E.w - 56}" height="12" rx="3" fill="none" stroke="${C.soft}" stroke-width="1.5"/>`;
svg += `<rect x="${E.x + 31}" y="${TOP + 103}" width="${(E.w - 62) * 0.65}" height="6" rx="1.5" fill="${C.green}"/>`;
svg += `<circle cx="${E.x + E.w / 2}" cy="${TOP + 138}" r="4" fill="${C.green}"/>`;
/* A bolt on the body, for electricity. */
svg += `<path d="M${E.x + E.w / 2 + 8} ${TOP + 172} l-26 40 h18 l-9 32 l30 -44 h-18z" fill="${C.ink}" opacity="0.92"/>`;
/* The cable: out of the side, down in a loop, up to the connector in its
 * holster. */
const KX = E.x;
svg += `<rect x="${KX - 20}" y="${TOP + 80}" width="20" height="60" rx="4" fill="${C.steelDark}" stroke="${C.steel}" stroke-width="1.5"/>`;
svg += `<path d="M${KX - 2} ${TOP + 190} h-10 C${KX - 70} ${TOP + 190} ${KX - 72} ${BASE - 22} ${KX - 44} ${BASE - 26} S${KX - 26} ${TOP + 180} ${KX - 26} ${TOP + 132}" ${stroke(C.hose, 7)}/>`;
svg += `<path d="M${KX - 26} ${TOP + 134} v-30" ${stroke(C.ev, 14)}/>`;
svg += `<path d="M${KX - 26} ${TOP + 104} l12 -10" ${stroke(C.soft, 11)}/>`;
svg += `<path d="M${KX - 26} ${TOP + 132} v-24" ${stroke(C.green, 2)} opacity="0.9"/>`;

svg += `</svg>`;

const png = new Resvg(svg, {font: {loadSystemFonts: false}, fitTo: {mode: 'width', value: W * 2}}).render().asPng();
fs.writeFileSync(out, png);
console.log(`${out}: ${W * 2}x${H * 2}`);
