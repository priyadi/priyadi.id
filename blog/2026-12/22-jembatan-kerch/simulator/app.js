/* Antarmuka dan gambar simulator. pasang(root) menghidupkan markup dari
   JembatanKerch.tsx dan mengembalikan fungsi untuk mematikannya. */
/* eslint-disable */
import {L, G, BRIDGES, Bridge, LOADS, consist, trainLen, bogies, forecast, MODES, blast, BLAST} from './engine';
import {langit, camar, kapal, PALET} from './scene';

export function pasang(root) {
const $ = i => root.querySelector('#jk-' + i), cv = $('view'), cx = cv.getContext('2d'), SEA = 0, DK = 35, DT = 1 / 120;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const malam = () => document.documentElement.dataset.theme === 'dark';
const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => Math.max(a, Math.min(b, v)), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const ramp = st => {const lut = []; for (let i = 0; i <= 100; i++) {const t = i / 100; let k = 1; while (st[k][0] < t) k++; const [a, ca] = st[k - 1], [b, cb] = st[k], f = (t - a) / (b - a), A = hex(ca), B = hex(cb); lut.push(`rgb(${A.map((v, j) => Math.round(lerp(v, B[j], f)))})`)} return u => lut[Math.round(cl(u, 0, 1) * 100)]};
const tens = ramp([[0, '#f8f4ea'], [.3, '#fff0a0'], [.5, '#ffcb3d'], [.7, '#ff8a2a'], [.87, '#ee3322'], [1, '#a80018']]);
const comp = ramp([[0, '#f8f4ea'], [.25, '#bfe0ff'], [.5, '#74aaff'], [.75, '#6a55f0'], [1, '#3c129c']]);
/* Warna benda di malam hari: dicampur dengan biru gelap */
const NIGHT = hex('#0a1a2e'), toneCache = {};
const tone = c => {if (!malam()) return c; if (toneCache[c]) return toneCache[c]; const v = hex(c); return toneCache[c] = `rgb(${v.map((x, j) => Math.round(lerp(x, NIGHT[j], .62)))})`};
for (const [i, f] of [['kt', tens], ['kc', comp]]) $(i).style.background = `linear-gradient(90deg,${[0, .25, .5, .75, 1].map(f)})`;
const fmt = n => Math.round(n).toLocaleString('id-ID'), cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- Keadaan ---------- */
const S = {mode: 'free', bridge: 'rail', load: 'freight', cargo: 1, speed: 70, exag: 15, tool: 'inspect', grp: 'tie', sel: 7, design: [], base: [], hurt: null, hist: []};
let B, uref, cars, head = -10, running = false, done = false, slow = false, follow = false, snapped = [], trace = [], rag = null, fc = null, slowT = 0, shake = 0, time = 0, ropes = [], bits = [], pops = [], fx = [], smoke = [], cam = null;

function build() {B = new Bridge(S.bridge, S.design, S.hurt); B.settle(); const ct = {}; for (const b of B.beams) b.no = ct[b.type] = (ct[b.type] || 0) + 1;
  const r = new Bridge(S.bridge); r.settle(); uref = r.u;
  snapped = []; ropes = []; bits = []; rag = null; rePeak()}
const all = () => [...B.ties, ...B.beams], rePeak = () => {for (const p of all()) p.pk = p.u}, notePeak = () => {for (const p of B.ties) if (p.u > p.pk) p.pk = p.u; for (const p of B.beams) if (p.u > p.pk) p.pk = p.u};
/* Meteran dan pilihan bekerja pada satu kelompok bagian sekaligus */
const GRP = {tie: ['tie'], arch: ['arch'], deck: ['deck'], truss: ['web', 'top']}, parts = () => S.grp === 'tie' ? B.ties : B.beams.filter(b => GRP[S.grp].includes(b.type)), cur = () => parts()[S.sel];
const label = p => p.type ? `${{arch: 'Segmen lengkung', deck: 'Panel dek', web: 'Diagonal rangka', top: 'Batang atas rangka'}[p.type]} ${p.no}` : `${B.T.tie} ${p.k + 1}`;
function park() {head = -6; running = false; done = false; trace = []; cars = consist(S.bridge, S.load, S.cargo); if (B && !rag) B.setLoads([]); $('banner').textContent = ''}
function reset() {build(); park(); plan(); ui()}
function plan() {fc = forecast(S.bridge, S.design, consist(S.bridge, S.load, S.cargo), S.hurt); verdict()}
const PART = {deck: 'dek', arch: 'lengkung', top: 'batang atas rangka', web: 'diagonal rangka'}, tn = () => B.T.tie.toLowerCase(), it = () => S.bridge === 'rail' ? 'kereta' : 'lalu lintas';
function verdict() {const [b, s] = $('verdict').children, p = x => Math.round(x * 100) + '%'; let t, d;
  const worst = Math.max(fc.peak, fc.beam), part = fc.peak >= fc.beam ? `${tn()} ${fc.who + 1}` : PART[fc.part];
  if (rag) {t = 'Runtuh'; d = 'Bangun ulang untuk mencoba lagi'}
  else if (fc.own > 1) {t = 'Tak kuat menahan beratnya sendiri'; d = 'Akan runtuh walau tanpa beban'}
  else if (worst > 1) {t = 'Berdiri, tetapi tak bisa dilalui'; d = `Berat sendiri: ${p(fc.own)}. ${cap(it())} ini akan membebani ${part} melampaui batas`}
  else if (worst > .85) {t = 'Bisa dilalui, nyaris tanpa cadangan'; d = `${cap(it())} ini membebani ${part} sampai sekitar ${p(worst)}`}
  else {t = `Aman untuk ${it()} ini`; d = `Bagian terberat: ${part}, sekitar ${p(worst)}`}
  if (snapped.length && !rag) d = `${snapped.length} ${tn()} putus dalam perjalanan ini`, t = 'Rusak, masih berdiri';
  b.textContent = t; s.textContent = d}
const kitUsed = () => S.design.reduce((n, l, i) => n + Math.max(0, l - S.base[i]), 0);

const cfg = () => MODES[S.mode][S.bridge];
function setMode(m) {S.mode = m; const c = cfg(); S.load = c.load; S.cargo = c.cargo; fresh(c.gone); reset()}
function setBridge(k) {if (k === S.bridge) return; S.bridge = k; S.grp = 'tie'; S.sel = k === 'rail' ? 7 : 10; fade = 1; setMode(S.mode)}
function fresh(gone = []) {const n = BRIDGES[S.bridge].make().ties.length; S.base = Array.from({length: n}, (_, i) => gone.includes(i + 1) ? 0 : 1); S.design = [...S.base]; S.hurt = blank(); if (S.grp === 'tie') S.sel = Math.min(S.sel, n - 1); S.hist = []}
let fade = 0;
/* Sisa kekuatan setiap penggantung dan batang setelah ledakan; 1 berarti utuh */
const blank = () => {const m = BRIDGES[S.bridge].make(); return {t: m.ties.map(() => 1), b: m.bm.map(() => 1)}};
const keep = () => ({d: [...S.design], h: {t: [...S.hurt.t], b: [...S.hurt.b]}}), hurt = () => S.hurt.t.some(v => v < 1) || S.hurt.b.some(v => v < 1);
const live = t => t.level && t.hp;

/* ---------- Mengubah penggantung ---------- */
function pick(g, i) {S.grp = g; S.sel = i; trace = [];
  if (S.tool === 'blast') {const p = parts()[i], [a, b] = p.type ? [p.n1, p.n2] : [p.d, p.b]; boom((B.X[a] + B.X[b]) / 2, (B.Y[a] + B.Y[b]) / 2); return}
  if (g === 'tie') {act(i); return}
  if (S.tool !== 'inspect') say(`Hanya ${tn()} yang bisa diubah. Bagian ini sekarang dipilih.`); ui()}
function act(k) {S.grp = 'tie'; S.sel = k; const kit = cfg().kit, l = S.design[k]; let n = l; trace = [];
  if (S.tool === 'remove') n = l - 1; else if (S.tool === 'fit') n = Math.max(1, l); else if (S.tool === 'double') n = l ? 2 : 0;
  if (S.tool === 'double' && !l) say(`Pasang ${tn()} di sini dulu, baru gandakan.`);
  if (kit !== undefined) {if (n < S.base[k]) {n = S.base[k]; say(`Dalam tantangan, Anda hanya bisa mencopot ${tn()} yang Anda tambahkan.`)}
    if (n > l && kitUsed() + n - l > kit) {n = l; say(`Tidak ada ${tn()} cadangan lagi. Tekan Urungkan atau putuskan satu.`)}}
  n = cl(n, 0, 2);
  if (rag) {ui(); return}
  const back = snapped.includes(k) && S.tool === 'fit' && kit === undefined, fix = S.tool === 'fit' && l > 0 && S.hurt.t[k] < 1 && kit === undefined;
  if (n !== l || back || fix) {S.hist.push(keep()); S.design[k] = n; if (n > l || back || fix) S.hurt.t[k] = B.ties[k].hp = 1; snapped = snapped.filter(i => i !== k); ropes = ropes.filter(r => r.k !== k);
    if (!n) loose(k); B.set(k, n); if (!running && head <= 0) {B.settle(); rePeak(); if (B.beams.some(b => b.u > 1) || B.ties.some(t => t.u > 1)) wake = 6}
    if (!n) wake = 4; plan(); sfx(n ? 'fit' : 'snap', k)}
  ui()}
let wake = 0;
const segD = (x, y, a, b) => {const dx = b[0] - a[0], dy = b[1] - a[1], s = cl(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * s, y - a[1] - dy * s)};
function say(t) {$('banner').textContent = t}
function loose(k) {const t = B.ties[k], a = pos(t.b), d = pos(t.d), n = B.T.rigid ? 2 : 6;
  for (const [p, q, f, node] of [[a, d, .52, t.b], [d, a, .3, t.d]]) {const pts = []; for (let i = 0; i < n; i++) {const x = lerp(p[0], q[0], f * i / (n - 1)), y = lerp(p[1], q[1], f * i / (n - 1)), j = i / (n - 1); pts.push({x, y, px: x - (Math.random() - .5) * .35 * j, py: y - (node === t.b ? .18 : -.05) * j})}
    ropes.push({k, node, pts, seg: t.len * f / (n - 1)})}}
function snap(t) {snapped.push(t.k); loose(t.k); const a = pos(t.b), d = pos(t.d), mx = lerp(a[0], d[0], .5), my = lerp(a[1], d[1], .5);
  for (let i = 0; i < 16; i++) bits.push({x: mx, y: my, vx: (Math.random() - .5) * 26, vy: Math.random() * 20 - 4, t: .9, c: i % 2 ? '#fff0a0' : '#ff8a2a'});
  if (pops.length < 2) pops.push({x: mx, y: my, t: 1.8, s: `${B.T.tie} ${t.k + 1} putus`}); B.set(t.k, 0); shake = calm ? 0 : .35; slowT = Math.max(slowT, .5); sfx('snap', t.k); verdict()}

/* ---------- Ledakan: melemahkan bagian di sekitarnya, lalu fisika yang menentukan ---------- */
function boom(x, y) {if (rag) {say('Jembatan sudah runtuh. Bangun ulang dulu.'); ui(); return}
  const hit = blast(B, x, y); if (!hit.t.length && !hit.b.length) {say('Terlalu jauh dari jembatan. Ketuk lebih dekat ke lengkung, dek, atau penggantung.'); ui(); return}
  S.hist.push(keep()); const was = B.ties.map(t => t.hp); B.harm(hit); S.hurt = B.hurt();
  const cut = B.ties.filter((t, k) => t.level && was[k] && !t.hp); for (const t of cut) {snapped = snapped.filter(i => i !== t.k); ropes = ropes.filter(r => r.k !== t.k); loose(t.k)}
  for (const [i] of hit.b) B.beams[i].hitT = time; for (const [k] of hit.t) B.ties[k].hitT = time;
  /* dorongan ke luar dari pusat ledakan */
  for (let n = 0; n < B.X.length; n++) {const dx = B.X[n] - x, dy = B.Y[n] - y, r = Math.hypot(dx, dy) || 1; if (r < BLAST.reach) {const f = (1 - r / BLAST.reach) * BLAST.kick; B.v[n * 3] += dx / r * f; B.v[n * 3 + 1] += dy / r * f}}
  for (const f of B.fix) B.v[f] = 0;
  fire(x, y + DK); wake = Math.max(wake, 8); slowT = Math.max(slowT, .6); shake = calm ? 0 : .6; sfx('boom'); plan();
  const nb = hit.b.length, nt = hit.t.filter(([, f]) => f).length, w = [nb && `${nb} batang`, nt && `${nt} ${tn()}`].filter(Boolean);
  say(`Ledakan ${[cut.length && `memutus ${cut.length} ${tn()}`, w.length && `melemahkan ${w.join(' serta ')}`].filter(Boolean).join(' dan ')} di sekitarnya.`); ui()}
function fire(x, y) {fx.push({x, y, t: 0});
  for (let i = 0; i < 28; i++) {const a = Math.random() * 7, v = 8 + Math.random() * 28; bits.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 6, t: .5 + Math.random() * .9, c: ['#fff0a0', '#ffcb3d', '#ff8a2a', '#3a2f2a'][i % 4]})}
  for (let i = 0; i < 20; i++) smoke.push({x: x + (Math.random() - .5) * 14, y: y + (Math.random() - .5) * 6, vx: -1 + Math.random() * 4, vy: 1.5 + Math.random() * 4, r: 3 + Math.random() * 4, t: -Math.random() * .4, life: 4 + Math.random() * 4, k: Math.random()})}

/* ---------- Bentuk setelah melendut ---------- */
const dUp = x => {if (x <= 0 || x >= L) return 0; const [b, t] = B.at(x), q = 1 - t, l = b.l, g = (n, k) => B.u[n * 3 + k] - uref[n * 3 + k];
  return g(b.n1, 1) * q * q * (1 + 2 * t) + g(b.n1, 2) * l * t * q * q + g(b.n2, 1) * t * t * (3 - 2 * t) - g(b.n2, 2) * l * t * t * q};
const pos = n => rag ? [rag.p[n].x, rag.p[n].y] : [B.X[n] + (B.u[n * 3] - uref[n * 3]) * S.exag, DK + B.Y[n] + (B.u[n * 3 + 1] - uref[n * 3 + 1]) * S.exag];
const railY = x => DK + dUp(x) * S.exag;

/* ---------- Runtuh: rangka berubah menjadi massa terhubung yang jatuh ---------- */
function collapse(bad) {
  const p = []; pops = []; for (let n = 0; n < B.X.length; n++) {const [x, y] = pos(n), k = S.exag * DT / 2; p.push({x, y, px: x, py: B.deck.includes(n) ? y - Math.min(0, B.v[n * 3 + 1]) * k * .3 : y, w: 1})}
  p[0].w = 0; const c = [], D = (a, b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
  B.beams.forEach((b, i) => {b.dead = i === bad; if (!b.dead) c.push({a: b.n1, b: b.n2, d: D(b.n1, b.n2), kind: b.type, i})});
  for (const [ch, t] of [[B.deck, 'deck'], [B.arch, 'arch'], [B.top, 'top']]) for (let i = 1; i < ch.length - 1; i++) {const m = B.beams[bad]; if ((m.n1 === ch[i] || m.n2 === ch[i]) && m.type === t) continue; c.push({a: ch[i - 1], b: ch[i + 1], d: D(ch[i - 1], ch[i + 1]), kind: 'bend', t})}
  for (const t of B.ties) if (live(t)) c.push({a: t.d, b: t.b, d: D(t.d, t.b) * 1.002, kind: 'tie', k: t.k});
  const vs = S.speed / 3.6 * DT / 2;
  const tr = cars.map(q => {const m = f => {const x = head - q.o - q.len * f; return {x, y: railY(x), px: x - vs, py: railY(x)}}; return {c: q, f: m(.12), r: m(.88), len: q.len * .76, cut: S.bridge === 'road'}});
  rag = {p, c, tr, t: 0, t0: B.beams[bad].type}; running = false; slowT = 1.6; shake = calm ? 0 : .8; sfx('boom'); verdict();
  const m = B.beams[bad]; say(snapped.length > 3 ? `${snapped.length} ${tn()} putus satu demi satu, lalu ${PART[m.type]} patah.` : m.type === 'deck' ? 'Dek patah. Tanpa dek yang mengikat kedua kakinya, lengkung pun ambruk.' : `Beban berlebih mematahkan ${PART[m.type]}, dan bentang pun runtuh.`); ui()}
function splash(q) {for (let i = 0; i < 9; i++) bits.push({x: q.x + (Math.random() - .5) * 5, y: SEA, vx: (Math.random() - .5) * 12, vy: 8 + Math.random() * 18, t: 1.5, c: '#d8f0ee', w: 1})}
function ragStep(h) {const {p, c, tr} = rag, g = G * h * h; rag.t += h;
  /* dek terlepas dari perletakannya, lalu lengkung yang tak lagi terikat kehilangan bentuk dan tertekuk */
  if (!rag.torn && rag.t > .12) {rag.torn = 1; const A = new Set(B.arch); B.beams.forEach((b, i) => {if (b.type !== 'arch' && (A.has(b.n1) || A.has(b.n2))) b.dead = true}); for (let i = c.length - 1; i >= 0; i--) {const k = c[i]; if (k.i !== undefined ? B.beams[k.i].dead : k.kind === 'bend' && k.t !== 'arch' && (A.has(k.a) || A.has(k.b))) c.splice(i, 1)} const q = B.arch.length; p[B.arch[q >> 2]].px -= .04; p[B.arch[q - 1 - (q >> 2)]].px += .05}
  if (!rag.limp && rag.t > .7) {rag.limp = 1; for (let i = c.length - 1; i >= 0; i--) if (c[i].t === 'arch' && c[i].b % 3 !== 1) c.splice(i, 1)}
  const mv = (q, fr = 1) => {const wet = q.y < SEA, k = wet ? .93 : .9995, m = 42 * h, vx = cl((q.x - q.px) * k * fr, -m, m), vy = cl((q.y - q.py) * k, -m, m * .35); q.px = q.x; q.py = q.y; q.x += vx; q.y += vy - g * (wet ? .25 : 1); if (wet && !q.wet) {q.wet = 1; splash(q)} if (q.y < -13) {q.y = -13; q.px = q.x}};
  for (const q of p) if (q.w) mv(q);
  const ends = () => {const e = p[B.end]; if (!e.off) {if (e.x > L - 3) {if (e.y < DK) e.y = DK; if (e.x > L + 1.5) e.off = 1} else e.off = 1}};
  for (const t of tr) {mv(t.f, .9992); mv(t.r, .9992)}
  for (let it = 0; it < 14; it++) {
    for (let i = c.length - 1; i >= 0; i--) {const k = c[i], A = p[k.a], Q = p[k.b], dx = Q.x - A.x, dy = Q.y - A.y, d = Math.hypot(dx, dy) || 1e-6, r = d / k.d;
      if (k.kind === 'tie') {if (r < 1) continue; if (r > 1.02 && it === 13) {c.splice(i, 1); snapped.push(k.k); continue}}
      if (k.kind === 'bend' && Math.abs(r - 1) > .012 && it === 13) {c.splice(i, 1); continue}
      if (k.i !== undefined && r > 1.06 && it === 13) {c.splice(i, 1); B.beams[k.i].dead = true; continue}
      const w = A.w + Q.w, f = (d - k.d) / d / w * (k.kind === 'bend' ? .35 : 1); A.x += dx * f * A.w; A.y += dy * f * A.w; Q.x -= dx * f * Q.w; Q.y -= dy * f * Q.w}
    ends();
    for (const t of tr) {const dx = t.r.x - t.f.x, dy = t.r.y - t.f.y, d = Math.hypot(dx, dy) || 1e-6, f = (d - t.len) / d / 2; t.f.x += dx * f; t.f.y += dy * f; t.r.x -= dx * f; t.r.y -= dy * f;
      for (const q of [t.f, t.r]) {if (q.x <= 0 || q.x >= L) {if (q.y < DK && q.y > DK - 4) {q.y = DK} else if (q.y <= DK - 4 && q.y > SEA) {if (q.x <= 0) q.x = .05; else q.x = L - .05} continue}
        for (const b of B.span) {if (b.dead) continue; const A = p[b.n1], Q = p[b.n2]; if (q.x < Math.min(A.x, Q.x) || q.x > Math.max(A.x, Q.x) || Math.abs(Q.x - A.x) < .5) continue;
          const s = (q.x - A.x) / (Q.x - A.x), y = lerp(A.y, Q.y, s); if (q.y < y && q.y > y - 4) {const o = y - q.y; q.y += o * .6; if (A.w) A.y -= o * .4 * (1 - s); if (Q.w) Q.y -= o * .4 * s}}}}
    for (let i = 1; i < tr.length; i++) {const A = tr[i - 1].r, Q = tr[i].f, gap = tr[i - 1].c.len * .12 + tr[i].c.len * .12 + LOADS[S.bridge][S.load].gap, dx = Q.x - A.x, dy = Q.y - A.y, d = Math.hypot(dx, dy) || 1e-6;
      if (tr[i].cut || d > gap * 2) {tr[i].cut = 1; continue} if (d < gap * .85 && dx < 0 && A.x < 2 && A.y > DK - 1) {const f = (-gap * .85 - dx) / 2; A.x -= f; Q.x += f} if (d > gap * 1.15) {const f = (d - gap) / d / 2; A.x += dx * f; A.y += dy * f; Q.x -= dx * f; Q.y -= dy * f}}}
}

/* ---------- Waktu ---------- */
function tick(h) {time += h;
  if (rag) {for (let i = 0; i < 2; i++) ragStep(h / 2)}
  else {const v = S.speed / 3.6; if (running) {head += v * h; B.setLoads(bogies(cars, head))}
    if (running || head > 0 || wake > 0) {wake -= h; B.step(h);
      notePeak();
      const over = B.ties.filter(t => t.level && t.u > 1).sort((a, b) => b.u - a.u)[0]; if (over) snap(over);
      let bad = -1, m = 1; B.beams.forEach((b, i) => {if (b.u > m) {m = b.u; bad = i}}); if (bad >= 0) {collapse(bad); return}}
    if (running && head - trainLen(cars) > L + 8) {running = false; done = true; finish()}}
  for (const r of ropes) {const [ax, ay] = pos(r.node); for (const q of r.pts) {const vx = (q.x - q.px) * .997, vy = (q.y - q.py) * .997; q.px = q.x; q.py = q.y; q.x += vx; q.y += vy - G * h * h}
    for (let it = 0; it < 5; it++) {r.pts[0].x = ax; r.pts[0].y = ay; for (let i = 1; i < r.pts.length; i++) {const a = r.pts[i - 1], b = r.pts[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, f = (d - r.seg) / d / 2; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f}}}
  for (const b of bits) {b.t -= h; b.vy -= G * 2 * h; b.x += b.vx * h; b.y += b.vy * h} bits = bits.filter(b => b.t > 0 && b.y > (b.w ? SEA - 1 : -20));
  for (const q of pops) {q.t -= h; q.y += 4 * h} pops = pops.filter(q => q.t > 0);
  for (const f of fx) f.t += h; fx = fx.filter(f => f.t < 1.2);
  for (const q of smoke) {q.t += h; if (q.t < 0) continue; q.x += q.vx * h; q.y += q.vy * h; q.vy *= 1 - .45 * h; q.r += 2.4 * h} smoke = smoke.filter(q => q.t < q.life)}
function finish() {const top = Math.max(...B.ties.map(t => t.pk)), kit = cfg().kit, m = Math.round(top * 100); wake = 6;
  say(snapped.length ? `Sampai di seberang, tetapi ${snapped.length} ${tn()} putus di jalan.${kit !== undefined ? ' Belum lulus: coba perbaikan lain.' : ''}` :
    kit !== undefined ? `Tantangan lulus dengan ${kitUsed()} dari ${kit} ${tn()} baru. ${cap(tn())} terberat mencapai ${m}% dari beban putusnya.` : `Semua sudah menyeberang. ${cap(tn())} yang paling berat bekerja mencapai ${m}% dari beban putusnya.`); ui()}

/* ---------- Menggambar ---------- */
let W = 0, H = 0;
function size() {const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); cam = null}
const X = x => W / 2 + (x - cam.x) * cam.s, Y = y => H * cam.b - (y - DK) * cam.s;
function aim(dt) {const s0 = Math.min(W / (L + 44), H / 104), f = follow && !rag, want = {x: f ? cl(head - trainLen(cars) * .18, 20, L - 10) : L / 2, s: f ? s0 * (W < 600 ? 2.8 : 2.1) : s0, b: f ? .7 : .66};
  if (!cam) cam = {...want}; const k = 1 - Math.exp(-dt * 3); for (const i in want) cam[i] = lerp(cam[i], want[i], k)}
const line = (a, w, c) => {cx.beginPath(); a.forEach(([x, y], i) => i ? cx.lineTo(X(x), Y(y)) : cx.moveTo(X(x), Y(y))); cx.lineWidth = w; cx.strokeStyle = c; cx.stroke()};
const poly = (a, c) => {cx.beginPath(); a.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fillStyle = c; cx.fill()};
/* Warna kertas halaman: langit bermula dari warna ini dan laut berakhir di
   warna ini, sehingga panggung menyatu dengan latar di sekitarnya. */
const paperCache = {};
const paper = () => {const k = malam() ? 'malam' : 'senja'; return paperCache[k] || (paperCache[k] = getComputedStyle(root).getPropertyValue('--c-paper').trim() || (malam() ? PALET.malam : PALET.senja).dalam)};
const rgba = (c, a) => {const v = hex(c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c); return `rgba(${v},${a})`};
const LANGIT = {
  senja: p => [[0, p], [.2, '#0f3d4b'], [.6, '#2b7680'], [.88, '#d9a98a'], [1, '#ffcf9a']],
  malam: p => [[0, p], [.25, '#0a1a2e'], [.85, '#173049'], [1, '#2a4862']],
};
/* Jarak pusat panggung dari pusat layar, untuk parallax langit (mati bila gerak dikurangi) */
function gulir() {if (calm) return 0; const r = cv.getBoundingClientRect(); return cl(r.top + r.height / 2 - innerHeight / 2, -innerHeight, innerHeight) * .35}
function sky() {const hz = Y(9), px = (L / 2 - cam.x) * cam.s * .12, sr = Math.max(20, H * .075), n = malam(), p = paper();
  const laut = (n ? PALET.malam : PALET.senja).laut.slice(0, -1).concat([[1, p]]);
  langit(cx, {W, H, hz, time, malam: n, px, sx: W / 2 + Math.min(W * .3, 420) + px, sr, by: hz * .36, gulir: gulir(), laut: H - hz, stops: (n ? LANGIT.malam : LANGIT.senja)(p), lautStops: laut})}
/* Tepi atas dan bawah memudar ke warna kertas */
function edges() {const p = paper(), t = Math.min(90, H * .16), b = Math.min(70, H * .13);
  let g = cx.createLinearGradient(0, 0, 0, t); g.addColorStop(0, rgba(p, 1)); g.addColorStop(1, rgba(p, 0)); cx.fillStyle = g; cx.fillRect(0, 0, W, t);
  g = cx.createLinearGradient(0, H - b, 0, H); g.addColorStop(0, rgba(p, 0)); g.addColorStop(1, rgba(p, 1)); cx.fillStyle = g; cx.fillRect(0, H - b, W, b)}
function ship() {const x = ((time * 2.2 + 70) % 420) - 90, y = 2, b = Math.sin(time * .8) * .3; kapal((a, c) => poly(a.map(([i, j]) => [X(x + i), Y(y + j + b)]), c), malam())}
function pier(x, w, main) {const t = main ? DK - 3.4 : DK - 3.6, q = (a, c) => poly(a.map(([i, j]) => [X(x + i), Y(j)]), tone(c));
  q([[-w, -2], [w, -2], [w * .75, t - 3], [-w * .75, t - 3]], '#c7b9a6'); q([[w * .2, -2], [w, -2], [w * .75, t - 3], [w * .2, t - 3]], '#8f8579'); q([[-w * 1.5, t - 3], [w * 1.5, t - 3], [w * 1.5, t], [-w * 1.5, t]], '#ddd0bc');
  q([[-w * 1.7, -3], [w * 1.7, -3], [w * 1.7, 2.4], [w * 1.3, 3.6], [-w * 1.3, 3.6], [-w * 1.7, 2.4]], '#a79c8d'); if (main) for (const d of [-1, 1]) {const c = d * w * 2.5; q([[c - 3, -3], [c + 3, -3], [c + 3, 2.2], [c - 3, 2.2]], '#d8d2c6'); for (let i = -2; i < 3; i++) q([[c + i * 1.2 - .15, -3], [c + i * 1.2 + .15, -3], [c + i * 1.2 + .15, 1.6], [c + i * 1.2 - .15, 1.6]], '#8f8a80')}}
function lamp(x, y) {const s = cam.s, a = X(x), b = Y(y), n = malam(); cx.strokeStyle = tone('#d5dcd8'); cx.lineWidth = Math.max(1, .22 * s); cx.beginPath(); cx.moveTo(a, b); cx.lineTo(a, b - 8 * s); cx.lineTo(a + 2.2 * s, b - 8.5 * s); cx.stroke();
  if (n) {const g = cx.createRadialGradient(a + 2.3 * s, b - 8.3 * s, 0, a + 2.3 * s, b - 8.3 * s, 5 * s); g.addColorStop(0, 'rgba(255,214,140,.45)'); g.addColorStop(1, 'rgba(255,214,140,0)'); cx.fillStyle = g; cx.fillRect(a - 3 * s, b - 14 * s, 11 * s, 12 * s)}
  cx.fillStyle = n ? '#ffd88c' : '#ffe9b5'; cx.beginPath(); cx.arc(a + 2.3 * s, b - 8.3 * s, Math.max(1.3, .4 * s), 0, 7); cx.fill()}
function approach() {const rd = S.bridge === 'road', dp = rd ? 2.9 : 3.6; for (const [a, b] of [[-260, -1], [L + 1, L + 260]]) {const A = X(a), Q = X(b), y = Y(DK); cx.fillStyle = '#10181d'; cx.fillRect(A, y - 1, Q - A, dp * cam.s + 2); cx.fillStyle = tone('#cfd3cc'); cx.fillRect(A, y + .3 * cam.s, Q - A, (dp - .3) * cam.s); cx.fillStyle = tone('#94a09d'); cx.fillRect(A, y + dp * .55 * cam.s, Q - A, dp * .45 * cam.s)}
  for (const x of [-55, -110, L + 55, L + 110]) pier(x, 2.6); if (rd || malam()) for (let x = -105; x < L + 110; x += 35) if (x < -2 || x > L + 2) lamp(x, DK)}
const INK = '#10181d';
const RAW = '#dcd6c8', BK = [2.8, 1.8], shade = b => rag ? RAW : b.N < 0 ? comp(b.u) : tens(b.u);
const far = n => {const [x, y] = pos(n); return [x + BK[0], y + BK[1]]};
/* Sisi jauh bentang dan ikatan silang antara dua lengkung, digambar di belakang lalu lintas */
function behind() {if (rag) return; const s = cam.s, n = malam(); cx.lineCap = 'round'; cx.lineJoin = 'round'; const F = n ? '#2c4a5e' : '#5f8f95', D = n ? '#1e3547' : '#3b717a';
  if (S.bridge === 'road') for (let x = 20; x < L; x += 31) lamp(x + BK[0], railY(x) + BK[1]);
  for (const t of B.ties) if (live(t)) line([far(t.d), far(t.b)], Math.max(1, (B.T.rigid ? .7 : .28) * s), B.T.rigid ? D : n ? '#3d5a6e' : '#7fa9ac');
  for (const b of B.beams) if (b.type === 'web' || b.type === 'top') line([far(b.n1), far(b.n2)], Math.max(1.2, (b.type === 'top' ? .9 : .6) * s), D);
  line(B.arch.map(far), Math.max(3, 2 * s), F);
  B.arch.forEach((nd, i) => {if (i > 1 && i < B.arch.length - 2 && i % 2 === 0) line([pos(nd), far(nd)], Math.max(2, 1.1 * s), F)})}
/* Bekas ledakan: jelaga sebanding dengan kekuatan yang hilang, dan bara yang meredup beberapa detik */
function scar(p, a, w) {const hp = p.hp ?? 1; if (hp > .985) return; const lost = 1 - hp, cap = cx.lineCap; cx.lineCap = 'round';
  cx.setLineDash([Math.max(2, w * .7), Math.max(3, w * .9)]); line(a, w * .75, `rgba(34,20,14,${Math.min(.85, .3 + lost)})`);
  const e = p.hitT === undefined ? 0 : Math.max(0, 1 - (time - p.hitT) / 7) * lost;
  if (e > .02) {cx.setLineDash([Math.max(1.5, w * .25), Math.max(4, w * 1.3)]); line(a, Math.max(1, w * .3), `rgba(255,${130 + Math.round(70 * Math.sin(time * 9 + a[0][0]))},40,${Math.min(1, e * 1.8)})`)}
  cx.setLineDash([]); cx.lineCap = cap}
function structure() {const s = cam.s, rl = B.T.rigid, wA = Math.max(4.5, (rl ? 2.7 : 2.5) * s), wD = Math.max(4, (rl ? 1.9 : 2.4) * s), off = rl ? .95 : 1.5; cx.lineCap = 'round'; cx.lineJoin = 'round';
  const me = rag ? null : cur(), glow = (a, w) => line(a, w + 9, 'rgba(246,239,226,.5)');
  const bar = (b, w) => {const a = [pos(b.n1), pos(b.n2)]; if (b === me) glow(a, w); line(a, w + 2.4, INK); line(a, w, shade(b)); scar(b, a, w)};
  for (const b of B.beams) if (b.type === 'web' && !b.dead) bar(b, Math.max(2, .62 * s));
  for (const t of B.ties) {const a = pos(t.d), b = pos(t.b), alive = rag ? rag.c.some(k => k.k === t.k) : live(t);
    if (!alive) {if (!rag) {cx.setLineDash([4, 6]); line([a, b], t === me ? 2.5 : 1.5, 'rgba(246,239,226,.65)'); cx.setLineDash([])} continue}
    const u = rag ? .15 : t.u, dbl = t.level > 1, w = rl ? Math.max(3.2, 1.05 * s) * (dbl ? 1.5 : 1) : Math.max(2, (.34 + .4 * u) * s) * (dbl ? 1.5 : 1), col = rag ? RAW : t.T < 0 ? comp(u) : tens(u);
    if (t === me) glow([a, b], w);
    line([a, b], w + 2.4, INK);
    if (u < .01) {cx.setLineDash([6, 5]); line([a, b], w, '#8fc3c6'); cx.setLineDash([])} else line([a, b], w, col);
    if (rl) {cx.setLineDash([Math.max(2, 1.1 * s), Math.max(2, .8 * s)]); cx.lineCap = 'butt'; line([a, b], Math.max(1, w * .3), INK); cx.setLineDash([]); cx.lineCap = 'round'}
    if (dbl) line([a, b], Math.max(1, w * .22), INK);
    scar(t, [a, b], w)}
  for (const b of B.beams) if (b.type === 'top' && !b.dead) bar(b, Math.max(2.8, 1.1 * s));
  const seg = b => {if (rag) return [pos(b.n1), pos(b.n2)].map(([x, y]) => [x, y - off]); const a = []; for (let k = 0; k <= 4; k++) {const x = B.X[b.n1] + k / 4 * b.l; a.push([x, railY(x) - off])} return a};
  cx.lineCap = 'butt'; if (me?.type === 'deck') glow(seg(me), wD); for (const b of B.span) if (!b.dead) line(seg(b), wD + 3, INK);
  for (const b of B.span) if (!b.dead) {line(seg(b), wD, shade(b)); scar(b, seg(b), wD)}
  if (!rag) {for (const nd of B.deck) {const x = B.X[nd], y = railY(x) - off, h = wD / s / 2; line([[x, y + h], [x, y - h]], Math.max(1, .25 * s), INK)}
    if (!rl) line(Array.from({length: 60}, (_, i) => {const x = i / 59 * L; return [x, railY(x) + .9]}), Math.max(1, .18 * s), 'rgba(246,239,226,.75)')}
  cx.lineCap = 'round'; const ar = B.beams.filter(b => b.type === 'arch' && !b.dead); if (me?.type === 'arch') glow([pos(me.n1), pos(me.n2)], wA); for (const b of ar) line([pos(b.n1), pos(b.n2)], wA + 3, INK); for (const b of ar) {line([pos(b.n1), pos(b.n2)], wA, shade(b)); scar(b, [pos(b.n1), pos(b.n2)], wA)}
  if (me?.type === 'arch') {cx.lineCap = 'butt'; line([pos(me.n1), pos(me.n2)], Math.max(1.5, wA * .22), INK); cx.lineCap = 'round'}
  if (!rag) line(B.arch.slice(1, -1).map(nd => {const [x, y] = pos(nd); return [x, y + .75]}), Math.max(1, .3 * s), 'rgba(255,255,255,.55)');
  for (const r of ropes) if (!rag) {const a = r.pts.map(q => [q.x, q.y]), w = rl ? Math.max(3, 1 * s) : Math.max(1.6, .34 * s); line(a, w + 2, INK); line(a, w, '#d6cdbd')}
  for (const t of B.ties) if (!rag) for (const nd of [t.b, t.d]) {const [x, y] = pos(nd); cx.fillStyle = INK; cx.beginPath(); cx.arc(X(x), Y(y), Math.max(1.5, .5 * s), 0, 7); cx.fill()}}
function car(c, f, r) {const s = cam.s, ax = X(f[0]), ay = Y(f[1]), bx = X(r[0]), by = Y(r[1]), an_ = Math.atan2(ay - by, ax - bx); cx.save(); cx.translate((ax + bx) / 2, (ay + by) / 2); cx.rotate(an_); cx.scale(s, -s);
  const l = c.len / 2, R = (x, y, w, h, k, o) => {cx.fillStyle = k; cx.beginPath(); cx.roundRect(x, y, w, h, o || .2); cx.fill()}, pg = (a, k) => {cx.fillStyle = k; cx.beginPath(); a.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fill()};
  const wheels = (xs, z = 1) => {for (const x of xs) {cx.save(); cx.translate(x, 0); cx.scale(z, z); cx.translate(-x, 0); cx.fillStyle = INK; cx.beginPath(); cx.arc(x, .75, .78, 0, 7); cx.fill(); cx.fillStyle = '#a9b3b0'; cx.beginPath(); cx.arc(x, .75, .36, 0, 7); cx.fill(); const w = head / .78; cx.fillStyle = INK; cx.fillRect(x + Math.cos(-w) * .24 - .09, .75 + Math.sin(-w) * .24 - .09, .18, .18); cx.restore()}};
  if (c.k === 'truck') {const q = ['#8a2f4f', '#e8dcc6', '#2f6f78', '#c9824f'][c.i % 4], h = cl(3.1 + (S.cargo - 1) * .35, 2.9, 4.4); R(-l - .1, .9, 2 * l - 3.1, h + .35, INK, .25); R(-l + .1, 1.1, 2 * l - 3.5, h, q, .15); for (let i = 1; i < 6; i++) R(-l + i * 2.1, 1.1, .12, h, 'rgba(16,24,29,.25)', .02);
    pg([[l - 3, .7], [l + .1, .7], [l + .1, 2.4], [l - .7, 3.7], [l - 3, 3.7]], INK); pg([[l - 2.8, .9], [l - .1, .9], [l - .1, 2.3], [l - .85, 3.5], [l - 2.8, 3.5]], q === '#e8dcc6' ? '#5a2140' : '#f1e7d6'); pg([[l - 1.9, 2.2], [l - .35, 2.2], [l - 1, 3.25], [l - 1.9, 3.25]], malam() ? '#ffe2a0' : '#9fd3da'); wheels([-l + 1.6, -l + 3, -l + 4.4, l - 4.6, l - 1.2], .72); cx.restore(); return}
  if (c.k === 'kamaz' || c.k === 'dump') {const q = c.k === 'kamaz' ? '#ef7a1f' : ['#d9893f', '#c9b48a', '#5f7f86', '#b8663c'][c.i % 4], h = cl(1 + (S.cargo - .5) * .5, .7, 2);
    // bak jungkit dan muatannya
    pg([[-l - .1, 1.25], [l - 2.35, 1.25], [l - 2.05, 3.55], [-l - .3, 3.55]], INK); pg([[-l + .1, 1.45], [l - 2.55, 1.45], [l - 2.3, 3.35], [-l - .05, 3.35]], q);
    cx.fillStyle = '#6b5a48'; cx.beginPath(); cx.moveTo(-l + .1, 3.4); for (let i = 0; i <= 5; i++) cx.lineTo(-l + .3 + i * (2 * l - 3.1) / 5, 3.4 + h * (.6 + .4 * Math.sin(i * 1.9 + c.o)) * (i % 5 ? 1 : .3)); cx.lineTo(l - 2.4, 3.4); cx.fill();
    R(-l, .85, 2 * l - .2, .5, INK, .1);
    // kabin di depan
    pg([[l - 2.25, .85], [l + .1, .85], [l + .1, 2.6], [l - .25, 3.6], [l - 2.25, 3.6]], INK); pg([[l - 2.05, 1.05], [l - .1, 1.05], [l - .1, 2.5], [l - .4, 3.4], [l - 2.05, 3.4]], q);
    pg([[l - 1.25, 2.35], [l - .3, 2.35], [l - .55, 3.2], [l - 1.25, 3.2]], malam() ? '#ffe2a0' : '#9fd3da'); R(l - .15, 1.2, .25, .35, '#fff6cf', .1);
    wheels([-l + 1.3, -l + 2.7, l - 1.3], .78); cx.restore(); return}
  if (c.k === 'car') {const q = ['#f1e7d6', '#c9824f', '#8fb9bd', '#8a2f4f'][c.i % 4]; pg([[-l, .35], [l, .35], [l, 1.05], [l - 1, 1.25], [l - 1.7, 1.95], [-l + 1.1, 1.95], [-l + .25, 1.2]], INK); pg([[-l + .12, .45], [l - .12, .45], [l - .12, .98], [l - 1.05, 1.15], [l - 1.75, 1.82], [-l + 1.15, 1.82], [-l + .35, 1.12]], q); pg([[l - 1.4, 1.15], [l - 1.85, 1.68], [-l + 1.3, 1.68], [-l + .9, 1.15]], '#2d4d56'); if (malam()) R(l - .3, .55, .3, .3, '#fff6cf', .1); wheels([-l + 1, l - 1], .46); cx.restore(); return}
  if (c.k === 'bus') {R(-l - .1, .6, 2 * l + .2, 3.1, INK, .4); R(-l + .05, .75, 2 * l - .1, 2.8, '#c9824f', .35); R(-l + .05, 1.35, 2 * l - .1, .3, '#f1e7d6', .05); for (let i = 0; i < 6; i++) R(-l + .6 + i * 1.85, 2, 1.5, 1.1, malam() ? '#ffdf9a' : '#cfe9ea', .12); wheels([-l + 2.4, l - 2.4], .6); cx.restore(); return}
  if (c.k === 'loco' || c.k === 'power') {const m = c.k === 'loco' ? '#5a2140' : '#f1e7d6', st = c.k === 'loco' ? '#f1e7d6' : '#5a2140';
    pg([[-l - .15, 1], [l + .2, 1], [l + .2, 3.2], [l - 1.6, 5.4], [-l - .15, 5.4]], INK); pg([[-l, 1.2], [l, 1.2], [l, 3.1], [l - 1.75, 5.2], [-l, 5.2]], m); R(-l, 2.1, 2 * l - .1, .55, st, .05); R(l - 3.6, 3.5, 1.5, 1.2, '#9fd3da', .15); pg([[l - 1.75, 3.4], [l - .35, 3.4], [l - 1.7, 4.9]], '#bfe6ea');
    if (c.k === 'loco') for (let i = 0; i < 5; i++) R(-l + 2 + i * 2.1, 3.3, 1.5, 1.2, '#3f152c', .1); else for (let i = 0; i < 6; i++) R(-l + 1.4 + i * 2.6, 3.2, 1.8, 1.3, '#ffdf9a', .15);
    R(-l + 3, 5.3, 5, .5, INK, .1); R(l - .5, 1.5, .5, .5, '#fff6cf', .2)}
  else if (c.k === 'coach') {R(-l - .15, 1, 2 * l + .3, 4.6, INK, .6); R(-l, 1.15, 2 * l, 4.3, '#f1e7d6', .5); R(-l, 1.9, 2 * l, .55, '#5a2140', .05); for (let i = 0; i < 8; i++) R(-l + 1.5 + i * 2.75, 3, 1.9, 1.4, '#ffdf9a', .15)}
  else if (c.k === 'tank') {R(-l, 1, 2 * l, .6, INK, .1); R(-l + .4, 1.4, 2 * l - .8, 3.7, INK, 1.8); R(-l + .6, 1.6, 2 * l - 1.2, 3.3, '#c9d2cd', 1.6); R(-l + 1.4, 2.1, 2 * l - 2.8, .6, '#8b9a98', .3); R(-1, 4.8, 2, .8, '#8b9a98', .2)}
  else {const h = cl((S.cargo - .5) * .95, .25, 2.8); cx.fillStyle = '#2b2326'; cx.beginPath(); cx.moveTo(-l + .5, 4.2); for (let i = 0; i <= 6; i++) cx.lineTo(-l + .7 + i * (2 * l - 1.4) / 6, 4.2 + h * (.72 + .28 * Math.sin(i * 2.3 + c.o)) * (i % 6 ? 1 : .35)); cx.lineTo(l - .5, 4.2); cx.fill();
    pg([[-l, 4.6], [l, 4.6], [l - 1.1, 1], [-l + 1.1, 1]], INK); pg([[-l + .25, 4.4], [l - .25, 4.4], [l - 1.25, 1.2], [-l + 1.25, 1.2]], '#4a7079'); for (let i = 1; i < 5; i++) R(-l + i * 2 * l / 5 - .12, 1.2, .25, 3.2, '#2d4d56', .05)}
  wheels([-l * .6 - 1.1, -l * .6 + 1.1, l * .6 - 1.1, l * .6 + 1.1]); cx.restore()}
function train() {if (rag) {for (const t of rag.tr) car(t.c, [t.f.x, t.f.y], [t.r.x, t.r.y]); return}
  const rd = S.bridge === 'road', n = malam();
  if ((!rd || n) && head > -60) {const y = railY(head), x0 = X(head), y0 = Y(y + 2), len = (n ? 60 : 44) * cam.s, g = cx.createLinearGradient(x0, 0, x0 + len, 0); g.addColorStop(0, n ? 'rgba(255,240,190,.75)' : 'rgba(255,240,190,.5)'); g.addColorStop(1, 'rgba(255,240,190,0)'); poly([[x0, y0], [x0 + len, y0 - 3.4 * cam.s], [x0 + len, y0 + 1.9 * cam.s]], g)}
  for (const row of LOADS[S.bridge][S.load].rows > 1 ? [1, 0] : [0]) {const dx = row ? (rd ? -6.5 : 3.4) : 0, dy = row ? 1.5 : 0;
    for (const c of cars) {const f = head - c.o - c.len * .12, r = head - c.o - c.len * .88; if (X(r) > W + 60 || X(f) < -60) continue; car(row ? {...c, i: c.i + 2} : c, [f + dx, railY(f) + dy], [r + dx, railY(r) + dy])}}}
/* Label di atas truk yang dikemudikan Putin */
function putinTag() {if (rag) return;
  if (S.load === 'putin' && head > -40) {const x = head - cars[0].len / 2, px = X(x), py = Y(railY(x) + 6.5); if (px > -40 && px < W + 40) {
    cx.font = '600 13px "Inter Variable",system-ui,sans-serif'; cx.textAlign = 'center'; const t = 'Putin', w = cx.measureText(t).width + 14;
    cx.fillStyle = '#ef7a1f'; cx.beginPath(); cx.roundRect(px - w / 2, py - 18, w, 21, 4); cx.fill(); cx.beginPath(); cx.moveTo(px - 4, py + 3); cx.lineTo(px + 4, py + 3); cx.lineTo(px, py + 8); cx.fill();
    cx.fillStyle = INK; cx.fillText(t, px, py - 3)}}}
/* Bola api, gelombang kejut, cahaya, dan asap yang naik terbawa angin */
function flames() {const s = cam.s, n = malam();
  for (const q of smoke) {if (q.t < 0) continue; const a = (1 - q.t / q.life) * Math.min(1, q.t * 3) * .4, x = X(q.x), y = Y(q.y), r = q.r * s, c = n ? [40 + q.k * 20, 46 + q.k * 20, 56 + q.k * 20] : [62 + q.k * 50, 54 + q.k * 44, 50 + q.k * 40];
    const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.6, `rgba(${c},${a * .6})`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.fillRect(x - r, y - r, 2 * r, 2 * r)}
  for (const f of fx) {const x = X(f.x), y = Y(f.y), t = f.t;
    if (t < .9) {const r = BLAST.reach * 3 * s, g = cx.createRadialGradient(x, y, 0, x, y, r), a = (1 - t / .9) * (n ? .5 : .32); g.addColorStop(0, `rgba(255,196,120,${a})`); g.addColorStop(1, 'rgba(255,196,120,0)'); cx.fillStyle = g; cx.fillRect(x - r, y - r, 2 * r, 2 * r)}
    if (t < .5) {cx.strokeStyle = `rgba(255,246,225,${(1 - t / .5) * .8})`; cx.lineWidth = Math.max(1.5, .4 * s); cx.beginPath(); cx.arc(x, y, BLAST.reach * 1.6 * Math.sqrt(t / .5) * s, 0, 7); cx.stroke()}
    if (t < 1) {const r = BLAST.reach * .55 * (1 - Math.exp(-t * 9)) * s + 2, a = (1 - t) ** 1.5, g = cx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,252,230,${a})`); g.addColorStop(.35, `rgba(255,204,84,${a})`); g.addColorStop(.7, `rgba(238,90,30,${a * .8})`); g.addColorStop(1, 'rgba(120,30,10,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill()}}}
function front() {const y = Y(SEA), P = malam() ? PALET.malam : PALET.senja; cx.fillStyle = rgba(paper(), .72); cx.beginPath(); cx.moveTo(0, H); for (let i = 0; i <= 40; i++) cx.lineTo(i / 40 * W, y + Math.sin(i * 1.3 + time * 1.4) * 1.6); cx.lineTo(W, H); cx.fill();
  cx.strokeStyle = P.ombak; cx.lineWidth = 1.5; for (let i = 0; i < 16; i++) {const x = (i * 97.3 + time * 6) % (W + 60) - 30, q = y + 8 + (i * 37 % Math.max(20, H - y)); cx.beginPath(); cx.moveTo(x, q); cx.lineTo(x + 16 + i % 4 * 7, q); cx.stroke()}
  for (const b of bits) {cx.globalAlpha = cl(b.t * 1.4, 0, 1); cx.fillStyle = b.c; cx.beginPath(); cx.arc(X(b.x), Y(b.y), b.w ? Math.max(2, .8 * cam.s) : Math.max(1.6, .45 * cam.s), 0, 7); cx.fill()} cx.globalAlpha = 1;
  cx.textAlign = 'center'; cx.font = '600 15px "Inter Variable",system-ui,sans-serif'; for (const q of pops) {cx.globalAlpha = cl(q.t, 0, 1); const w = cx.measureText(q.s).width + 16, x = cl(X(q.x), w / 2 + 6, W - w / 2 - 6); cx.fillStyle = INK; cx.beginPath(); cx.roundRect(x - w / 2, Y(q.y) - 13, w, 24, 4); cx.fill(); cx.fillStyle = '#f6efe2'; cx.fillText(q.s, x, Y(q.y) + 5)} cx.globalAlpha = 1}
const force = p => {const f = fmt(Math.abs(p.type ? p.N : p.T)) + ' kN'; return p.type ? `${f} ${p.N < 0 ? 'tekan' : 'tarik'}` : f};
const sisa = p => p.hp < .985 && p.hp > 0 ? `, kekuatan tersisa ${Math.round(p.hp * 100)}%` : '', gone = t => !t.type && (!t.level ? 'tidak ada' : !t.hp ? 'putus akibat ledakan' : '');
function tag() {if (rag || root.dataset.bersih) return; const t = cur(); if (!t) return; const s = gone(t) ? `${label(t)}: ${gone(t)}` : `${label(t)}: ${force(t)}${sisa(t)}`;
  let a = pos(t.type ? t.n1 : t.b); if (t.type) {const b = pos(t.n2); a = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]} const below = t.type === 'deck', x = X(a[0]), y = Y(a[1]) + (below ? Math.max(34, 7 * cam.s) : -Math.max(16, 4 * cam.s));
  cx.font = '600 14px "Inter Variable",system-ui,sans-serif'; cx.textAlign = 'center'; const w = cx.measureText(s).width + 16, q = cl(x, w / 2 + 6, W - w / 2 - 6); cx.fillStyle = INK; cx.beginPath(); cx.roundRect(q - w / 2, y - 17, w, 24, 4); cx.fill(); cx.fillStyle = '#f6efe2'; cx.fillText(s, q, y)}
function draw(dt) {aim(dt); cx.save(); if (shake > 0) {cx.translate((Math.random() - .5) * shake * 14, (Math.random() - .5) * shake * 14)}
  sky(); if (!malam()) camar(cx, W, H, time); ship(); pier(0, 3.6, 1); pier(L, 3.6, 1); approach(); behind(); train(); structure(); flames(); front(); edges(); putinTag(); tag(); cx.restore();
  const fl = fx.length && !calm ? Math.max(0, 1 - fx.at(-1).t / .15) * .35 : 0; if (fl) {cx.fillStyle = `rgba(255,244,220,${fl})`; cx.fillRect(0, 0, W, H)}
  if (fade > 0) {fade = calm ? 0 : Math.max(0, fade - dt * 2.2); cx.fillStyle = `rgba(${(malam() ? PALET.malam : PALET.senja).kabut},${fade})`; cx.fillRect(0, 0, W, H)}}

/* ---------- Pembacaan ---------- */
let tb = [], tp = [], frame = 0, shown = '';
function meterDom() {const P = parts(), n = P.length; $('ties').innerHTML = P.map((t, i) => `<button type="button" data-k="${i}" aria-label="${label(t)}"><i></i><u></u></button>`).join('');
  $('nums').innerHTML = P.map((t, i) => `<span class="${i % 5 === 4 || !i ? '' : 'm'}">${n < 25 || i % 5 === 4 || !i ? i + 1 : ''}</span>`).join(''); tb = [...$('ties').querySelectorAll('i')]; tp = [...$('ties').querySelectorAll('u')]; shown = S.bridge + S.grp}
function meters() {const pc = x => Math.round(x * 100) + '%'; let m = B.ties[0]; const h = $('ties').clientHeight; for (const t of B.ties) if (t.u > m.u) m = t;
  if (shown === S.bridge + S.grp) parts().forEach((t, i) => {const u = rag ? 0 : t.u, neg = (t.type ? t.N : t.T) < 0; tb[i].style.transform = `scaleY(${cl(u, 0, 1)})`; tb[i].style.background = neg ? comp(u) : tens(u); tp[i].style.transform = `translateY(${-cl(t.pk || 0, 0, 1) * (h - 3)}px)`; tb[i].parentNode.classList.toggle('gone', !t.type && !live(t) || !!rag)});
  if (frame++ % 5) return; const mx = (...k) => Math.max(...B.beams.filter(x => k.includes(x.type)).map(x => x.u)); let sag = 0; if (!rag && head > 0) for (const i of B.deck) sag = Math.min(sag, B.u[i * 3 + 1] - uref[i * 3 + 1]);
  $('r1').textContent = rag ? '–' : pc(m.u); $('r1l').textContent = rag ? `${cap(tn())} terberat` : `Terberat: ${tn()} ${m.k + 1}`; $('r2').textContent = rag ? '–' : pc(mx('arch')); $('r3').textContent = rag ? '–' : pc(mx('deck', 'top', 'web')); $('r4').textContent = rag ? '–' : fmt(-sag * 1000) + ' mm';
  const t = cur(); if (t) {if (running && !rag) trace.push([head / (L + trainLen(cars)), t.u]);
    $('trl').textContent = rag ? label(t) : gone(t) ? `${label(t)} ${gone(t)}` : t.type ? `${label(t)}: ${force(t)}, ${pc(t.u)} terpakai termasuk lentur${sisa(t)}` : `${label(t)}${t.level > 1 ? ', ganda' : ''}: ${force(t)} dari ${fmt(t.cap * t.level * t.hp)} kN${sisa(t)}`}
  const c = $('trace'), d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, q = c.clientHeight, g = c.getContext('2d'); if (c.width !== w * d) {c.width = w * d; c.height = q * d} g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, q);
  g.fillStyle = getComputedStyle(c).getPropertyValue('--jk-track').trim() || '#0f3a46'; g.fillRect(0, 0, w, q); g.setLineDash([5, 4]); g.strokeStyle = '#ff6a50'; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.stroke(); g.setLineDash([]);
  g.lineWidth = 2.5; for (let i = 1; i < trace.length; i++) {const [a, b] = trace[i - 1], [e, f] = trace[i]; g.strokeStyle = tens(f); g.beginPath(); g.moveTo(a * w, q - 2 - cl(b, 0, 1) * (q - 4)); g.lineTo(e * w, q - 2 - cl(f, 0, 1) * (q - 4)); g.stroke()}}
const HELP = {inspect: 'Ketuk bagian mana pun untuk mengikutinya: penggantung, lengkung, dek, atau rangka.', remove: 'Ketuk penggantung untuk memutuskannya, bahkan saat ada lalu lintas di atasnya.', fit: 'Ketuk celah untuk memasang penggantung, atau penggantung yang rusak untuk menggantinya.', double: 'Ketuk penggantung untuk memasang satu lagi di sampingnya, sehingga kekuatannya menjadi dua kali lipat.',
  blast: 'Ketuk jembatan untuk meledakkannya. Makin dekat ke ledakan, makin lemah bagiannya.'};
function seg(id, items, now, fn) {$(id).innerHTML = Object.entries(items).map(([k, n]) => `<button type="button" class="jk-btn" id="jk-${id}-${k}" aria-pressed="${k === now}">${n}</button>`).join(''); for (const k in items) $(`${id}-${k}`).onclick = () => fn(k)}
const nm = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.name]));
function mark(id, now) {for (const b of $(id).children) b.setAttribute('aria-pressed', b.id === `jk-${id}-${now}`)}
function ui() {const kit = cfg().kit; mark('tools', S.tool);
  if ($('groups').dataset.k !== S.bridge) {$('groups').dataset.k = S.bridge; seg('groups', {tie: B.T.tie, arch: 'Lengkung', deck: 'Dek', ...(B.top.length ? {truss: 'Rangka'} : {})}, S.grp, g => {S.grp = g; S.sel = parts().length >> 1; trace = []; ui()})} mark('groups', S.grp); mark('bridge', S.bridge);
  if ($('trains').dataset.k !== S.bridge) {$('trains').dataset.k = S.bridge; seg('trains', nm(LOADS[S.bridge]), S.load, setLoad)} mark('trains', S.load); $('mh').textContent = `Beban di setiap ${{tie: tn(), arch: 'segmen lengkung', deck: 'panel dek', truss: 'batang rangka'}[S.grp]}, saat ini`; $('r3l').textContent = S.bridge === 'rail' ? 'Rangka dek, kekuatan terpakai' : 'Gelagar dek, kekuatan terpakai';
  for (const b of $('trains').children) b.disabled = kit !== undefined; $('cargo').disabled = kit !== undefined;
  $('cargo').value = S.cargo * 100; $('cargoO').textContent = Math.round(S.cargo * 100) + '%'; $('speed').value = S.speed; $('speedO').textContent = S.speed + ' km/jam'; $('exag').value = S.exag; $('exagO').textContent = S.exag + '× ukuran nyata';
  $('run').textContent = rag ? 'Coba lagi' : running ? 'Jeda' : head > 0 && !done ? 'Lanjutkan' : S.bridge === 'rail' ? 'Kirim kereta' : 'Kirim lalu lintas'; $('undo').disabled = !S.hist.length;
  if (shown !== S.bridge + S.grp) meterDom(); [...$('ties').children].forEach((b, i) => b.setAttribute('aria-pressed', i === S.sel)); save()}
const DUMP = () => ({mode: S.mode, bridge: S.bridge, load: S.load, cargo: S.cargo, speed: S.speed, exag: S.exag, design: S.design, base: S.base, hurt: S.hurt, sel: S.sel, grp: S.grp});
const KEY = 'jembatan-kerch-1';
function save() {try {localStorage.setItem(KEY, JSON.stringify(DUMP()))} catch (e) {}}

/* ---------- Suara (mati sampai diminta) ---------- */
let au = null, rum = null;
function audio(on) {if (!on) {au?.suspend(); return} if (au) {au.resume(); return} au = new (window.AudioContext || window.webkitAudioContext)(); const n = au.createBuffer(1, au.sampleRate * 2, au.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) {l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 6}
  au.noise = n; const s = au.createBufferSource(), f = au.createBiquadFilter(); rum = au.createGain(); s.buffer = n; s.loop = true; f.type = 'lowpass'; f.frequency.value = 220; rum.gain.value = 0; s.connect(f).connect(rum).connect(au.destination); s.start()}
function sfx(k, i = 0) {if (!au || au.state !== 'running') return; const t = au.currentTime, g = au.createGain(); g.connect(au.destination);
  if (k === 'boom' || k === 'clack') {const s = au.createBufferSource(), f = au.createBiquadFilter(); s.buffer = au.noise; f.type = k === 'boom' ? 'lowpass' : 'bandpass'; f.frequency.value = k === 'boom' ? 300 : 900; g.gain.setValueAtTime(k === 'boom' ? 1.2 : .25, t); g.gain.exponentialRampToValueAtTime(.001, t + (k === 'boom' ? 2.2 : .07)); s.connect(f).connect(g); s.start(t, Math.random()); s.stop(t + 2.3); return}
  const f0 = k === 'fit' ? 520 : 5200 / (B.ties[i].len + 8); g.gain.setValueAtTime(k === 'fit' ? .12 : .35, t); g.gain.exponentialRampToValueAtTime(.001, t + (k === 'fit' ? .2 : 1.4)); for (const m of [1, 2.76, 5.4]) {const o = au.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f0 * m * 1.3, t); o.frequency.exponentialRampToValueAtTime(f0 * m, t + .12); o.connect(g); o.start(t); o.stop(t + 1.5)}}

/* ---------- Kendali ---------- */
/* Alat penggantung: tombol ikon di pojok panggung */
const ico = d => `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICON = {inspect: 'M8.5 3.5a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12.2 12.2L17 17',
  remove: 'M10 2v5.5M10 12.5V18M6.5 11.2l7-2.4M6.5 8.8l7-2.4',
  fit: 'M7 2v16M14 7v6M11 10h6',
  double: 'M7.5 2v16M12.5 2v16',
  blast: 'M10 2l1.5 4.3L15.6 4l-1.3 4.5L18.5 10l-4.2 1.6l1.5 4.6l-4.2-2.2L10 18.5l-1.6-4.5l-4.2 2.2l1.5-4.6L1.5 10l4.2-1.5L4.4 4l4.1 2.3z',
  undo: 'M7 4.5L3.5 8L7 11.5M3.5 8h9a4 4 0 0 1 0 8H9',
  rebuild: 'M16 10a6 6 0 1 1-1.8-4.3M16 3.2v3.6h-3.6'};
const TOOLS = {inspect: 'Periksa', remove: 'Putuskan', fit: 'Pasang', double: 'Gandakan', blast: 'Ledakkan'};
$('tools').innerHTML = Object.entries(TOOLS).map(([k, n]) => `<button type="button" class="jk-btn" id="jk-tools-${k}" aria-pressed="${k === S.tool}" aria-label="${n}" data-tip="${n}">${ico(ICON[k])}</button>`).join('');
for (const k in TOOLS) $(`tools-${k}`).onclick = () => {S.tool = k; say(HELP[k]); ui()};
$('undo').innerHTML = ico(ICON.undo); $('rebuild').innerHTML = ico(ICON.rebuild);
seg('bridge', nm(BRIDGES), S.bridge, setBridge);
function setLoad(k) {S.load = k; if (rag || snapped.length) build(); park(); B.settle(); plan(); ui()}
$('run').onclick = () => {if (rag) {reset(); return} if (running) running = false; else {if (done || head <= 0) {if (snapped.length) build(); park(); B.settle(); rePeak()} running = true; $('banner').textContent = ''} verdict(); ui()};
/* Bangun ulang memperbaiki kerusakan ledakan; penggantung yang diubah sendiri tetap (pakai Urungkan) */
$('rebuild').onclick = () => {if (hurt()) {S.hist.push(keep()); S.hurt = blank()} reset()};
$('undo').onclick = () => {if (!S.hist.length) return; const h = S.hist.pop(); S.design = h.d; S.hurt = h.h; reset()};
const tog = (id, fn) => $(id).onclick = e => {const v = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', v); fn(v)};
tog('slow', v => slow = v); tog('follow', v => follow = v); tog('sound', audio);
let pt = 0; $('cargo').oninput = e => {S.cargo = e.target.value / 100; cars = consist(S.bridge, S.load, S.cargo); $('cargoO').textContent = e.target.value + '%'; clearTimeout(pt); pt = setTimeout(() => {plan(); ui()}, 120)};
$('speed').oninput = e => {S.speed = +e.target.value; $('speedO').textContent = S.speed + ' km/jam'; save()};
$('exag').oninput = e => {S.exag = +e.target.value; $('exagO').textContent = S.exag + '× ukuran nyata'; save()};
$('ties').onclick = e => {const b = e.target.closest('button'); if (b) pick(S.grp, +b.dataset.k)};
const at = e => {const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]};
const near = e => {if (rag || !cam) return null; const [x, y] = at(e), s = cam.s; let hit = null, m = e.pointerType === 'touch' ? 20 : 12;
  const tryIt = (p, n1, n2, half, dy = 0) => {const a = pos(n1), b = pos(n2), d = Math.max(0, segD(x, y, [X(a[0]), Y(a[1] + dy)], [X(b[0]), Y(b[1] + dy)]) - half); if (d < m) {m = d - .01; hit = p}};
  for (const b of B.beams) if (b.type === 'arch') tryIt(b, b.n1, b.n2, 1.3 * s); else if (b.type === 'deck') tryIt(b, b.n1, b.n2, 1.1 * s, -1.3);
  for (const b of B.beams) if (b.type === 'web' || b.type === 'top') tryIt(b, b.n1, b.n2, .5 * s);
  for (const t of B.ties) tryIt(t, t.d, t.b, .6 * s); return hit};
cv.onclick = e => {if (S.tool === 'blast') {if (!cam) return; const [x, y] = at(e); boom(cam.x + (x - W / 2) / cam.s, (H * cam.b - y) / cam.s); return}
  const p = near(e); if (!p) return; const g = Object.keys(GRP).find(k => GRP[k].includes(p.type || 'tie')); S.grp = g; pick(g, parts().indexOf(p))};
cv.onpointermove = e => cv.style.cursor = S.tool === 'blast' ? 'crosshair' : near(e) ? 'pointer' : '';
/* Tombol papan ketik hanya saat fokus ada di panggung, agar spasi tetap menggulir halaman */
const stage = $('stage');
stage.onkeydown = e => {if (e.target !== stage) return; if (e.key === ' ') {e.preventDefault(); $('run').click()} else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {e.preventDefault(); S.sel = (S.sel + (e.key === 'ArrowRight' ? 1 : -1) + parts().length) % parts().length; trace = []; ui()}};

/* ---------- Mulai ---------- */
let last = 0, acc = 0, clk = 0, raf = 0, visible = true, dead = false;
function loop(t) {raf = 0; if (dead) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  slowT = Math.max(0, slowT - dt); shake = Math.max(0, shake - dt); const k = (slow ? .25 : 1) * (slowT > 0 ? .35 : 1); acc += dt * k; while (acc >= DT) {tick(DT); acc -= DT}
  if (rum && au.state === 'running') {const on = running ? cl(Math.min(head, L) / 60, 0, 1) : 0; rum.gain.setTargetAtTime(on * .55 * k, au.currentTime, .1); if (running && head > 0 && Math.floor(head / 7) !== clk) {clk = Math.floor(head / 7); sfx('clack')}}
  draw(dt); meters(); if (visible) raf = requestAnimationFrame(loop)}
let sv = null; try {sv = JSON.parse(localStorage.getItem(KEY))} catch (e) {}
if (sv && MODES[sv.mode] && BRIDGES[sv.bridge] && LOADS[sv.bridge][sv.load] && sv.design?.length === BRIDGES[sv.bridge].make().ties.length) {for (const k of ['mode', 'bridge', 'load', 'cargo', 'speed', 'exag', 'design', 'base', 'sel', 'grp']) if (sv[k] !== undefined) S[k] = sv[k]; if (!GRP[S.grp] || S.grp === 'truss' && S.bridge !== 'rail') S.grp = 'tie';
  const m = BRIDGES[S.bridge].make(); S.hurt = sv.hurt?.t?.length === m.ties.length && sv.hurt?.b?.length === m.bm.length ? sv.hurt : blank(); build(); S.sel = Math.min(S.sel, parts().length - 1); reset()} else setMode('free');
const ro = new ResizeObserver(size); ro.observe(cv); size();
/* dibuka saat kereta sedang menyeberang */
if (fc.own < 1 && fc.peak < 1 && fc.beam < 1) {head = 5; for (let h = 0; h < 70 * 3.6 / S.speed; h += DT) {head += S.speed / 3.6 * DT; B.setLoads(bogies(cars, head)); B.step(DT); notePeak(); if (!(Math.round(h / DT) % 5)) trace.push([head / (L + trainLen(cars)), cur().u])} running = !calm}
ui();
/* Berhenti menghitung saat simulator tidak terlihat */
const io = new IntersectionObserver(([e]) => {visible = e.isIntersecting; if (visible && !raf) {last = performance.now(); raf = requestAnimationFrame(loop)}});
io.observe(root);
raf = requestAnimationFrame(loop);
return () => {dead = true; if (raf) cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); clearTimeout(pt); au?.close()};
}
