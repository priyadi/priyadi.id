/* Model struktur dua bentang lengkung Jembatan Kerch: rangka 2D dengan
   penggantung, langkah waktu Newmark. Satuan kN, m, s. Sisi kiri dan kanan
   jembatan digabung. Diporting dari simulator "Kerch bridge load test". */
/* eslint-disable */
export const L = 227, RISE = 45, G = 9.81, E = 2.1e8, FY = 300000; // bentang dan tinggi lengkung dari sumber; FY nilai permainan
const archY = x => 4 * RISE * x * (L - x) / (L * L);
const sec = (A, I, h) => ({A, I, N: A * FY, M: 1.6 * I / (h / 2) * FY});
export const BRIDGES = {
  rail: {name: 'Lengkung kereta', tie: 'Penggantung', tons: 6000, rigid: true, ea: 2.1e8 * .03, cap: 6600, WD: 135, WT: 35, WA: 88,
    /* 15 penggantung kaku di atas rangka W yang dalam; kereta berjalan di dalam rangka, di batang bawahnya */
    make() {const d = L / 18, X = [0], Y = [0], bm = [], ties = [], deck = [0], arch = [0], top = []; const node = (x, y) => (X.push(x), Y.push(y), X.length - 1);
      for (let k = 0; k < 18; k++) deck.push(node((k + .5) * d, 0)); deck.push(node(L, 0));
      for (let j = 1; j <= 17; j++) arch.push(node(j * d, archY(j * d))); arch.push(deck[19]);
      const h = archY(d); for (let j = 1; j <= 17; j++) top.push(j === 1 || j === 17 ? arch[j] : node(j * d, h));
      const S = {deck: sec(.40, .15, 1.9), arch: sec(.60, .75, 3), top: sec(.22, .03, 1.1), web: sec(.075, .0035, .7)};
      for (const [c, t] of [[deck, 'deck'], [arch, 'arch'], [top, 'top']]) for (let i = 1; i < c.length; i++) bm.push([c[i - 1], c[i], S[t], t]);
      top.forEach((t, i) => {bm.push([t, deck[i + 1], S.web, 'web'], [t, deck[i + 2], S.web, 'web'])});
      for (let j = 1; j <= 15; j++) ties.push([top[j], arch[j + 1]]);
      return {X, Y, bm, ties, deck, arch, top}}},
  road: {name: 'Lengkung jalan raya', tie: 'Kabel', tons: 5000, rigid: false, ea: 1.6e8 * .0054, cap: 4000, WD: 165, WT: 0, WA: 73,
    /* 22 kabel berjarak 9,6 m di bawah lengkung yang lebih ramping, memikul dek yang dangkal */
    make() {const X = [0], Y = [0], bm = [], ties = [], deck = [0], arch = [0]; const node = (x, y) => (X.push(x), Y.push(y), X.length - 1), x0 = (L - 21 * 9.6) / 2;
      for (let k = 0; k < 22; k++) deck.push(node(x0 + k * 9.6, 0)); deck.push(node(L, 0));
      for (let k = 0; k < 22; k++) arch.push(node(x0 + k * 9.6, archY(x0 + k * 9.6))); arch.push(deck[23]);
      const S = {deck: sec(.50, .42, 1.9), arch: sec(.56, .55, 1.7)};
      for (const [c, t] of [[deck, 'deck'], [arch, 'arch']]) for (let i = 1; i < c.length; i++) bm.push([c[i - 1], c[i], S[t], t]);
      for (let k = 1; k <= 22; k++) ties.push([deck[k], arch[k]]);
      return {X, Y, bm, ties, deck, arch, top: []}}}
};
export class Bridge {
  constructor(kind, levels, hurt) {
    const T = BRIDGES[kind], m = T.make(); this.kind = kind; this.T = T; this.X = m.X; this.Y = m.Y; this.deck = m.deck; this.arch = m.arch; this.top = m.top;
    const n = this.n = m.X.length * 3; this.end = m.deck[m.deck.length - 1];
    this.ties = m.ties.map(([d, b], k) => {const dx = m.X[b] - m.X[d], dy = m.Y[b] - m.Y[d], len = Math.hypot(dx, dy);
      return {k, d, b, c: dx / len, s: dy / len, len, ea: T.ea, cap: T.cap, level: levels ? levels[k] : 1, hp: hurt ? hurt.t[k] : 1, on: true, T: 0, u: 0}});
    this.beams = m.bm.map(([a, b, S, t], i) => Object.assign(this.beam(a, b, S, t), {hp: hurt ? hurt.b[i] : 1})); this.span = this.beams.filter(b => b.type === 'deck');
    this.Kb = new Float64Array(n * n); for (const b of this.beams) this.addBeam(b);
    this.M = new Float64Array(n); this.F0 = new Float64Array(n);
    const lump = (chain, w, force) => {for (let i = 1; i < chain.length; i++) {const a = chain[i - 1], b = chain[i], q = w * (this.X[b] - this.X[a]) / 2; for (const k of [a, b]) {this.mass(k, q); if (force) this.F0[k * 3 + 1] -= q}}};
    lump(this.deck, T.WD, false); lump(this.arch, T.WA, true); if (this.top.length) lump(this.top, T.WT * L / (this.X[this.top.at(-1)] - this.X[this.top[0]]), true);
    for (const b of this.span) this.udl(b, T.WD, this.F0);
    this.fix = [0, 1, this.end * 3 + 1];
    this.u = new Float64Array(n); this.v = new Float64Array(n); this.a = new Float64Array(n); this.F = new Float64Array(n);
    this.K = new Float64Array(n * n); this.Q = new Float64Array(n * n); this.dirty = true; this.dirtyStatic = true; this.setLoads([]);
  }
  mass(k, w) {const m = w / G; this.M[k * 3] += m; this.M[k * 3 + 1] += m; this.M[k * 3 + 2] += m * 1.8}
  beam(n1, n2, S, type) {const dx = this.X[n2] - this.X[n1], dy = this.Y[n2] - this.Y[n1], l = Math.hypot(dx, dy); return {n1, n2, S, type, l, c: dx / l, s: dy / l, N: 0, M: 0, u: 0, fe: [0, 0, 0, 0]}}
  /* hp: sisa kekuatan setelah ledakan (1 utuh). Kekakuan ikut turun, dengan batas bawah agar matriks tetap bisa dipecahkan */
  addBeam(b) {const {l, c, s, S} = b, n = this.n, h = Math.max(.04, b.hp ?? 1), EA = E * S.A * h / l, I = E * S.I * h, a = 12 * I / l ** 3, d = 6 * I / l ** 2, e = 4 * I / l, f = 2 * I / l;
    const k = [[EA, 0, 0, -EA, 0, 0], [0, a, d, 0, -a, d], [0, d, e, 0, -d, f], [-EA, 0, 0, EA, 0, 0], [0, -a, -d, 0, a, -d], [0, d, f, 0, -d, e]];
    const R = [[c, s, 0, 0, 0, 0], [-s, c, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, c, s, 0], [0, 0, 0, -s, c, 0], [0, 0, 0, 0, 0, 1]];
    b.k = k; b.dof = [b.n1 * 3, b.n1 * 3 + 1, b.n1 * 3 + 2, b.n2 * 3, b.n2 * 3 + 1, b.n2 * 3 + 2];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {let v = 0; for (let p = 0; p < 6; p++) if (R[p][i]) for (let q = 0; q < 6; q++) v += R[p][i] * k[p][q] * R[q][j]; this.Kb[b.dof[i] * n + b.dof[j]] += v}}
  udl(b, w, F) {const l = b.l, V = w * l / 2, m = w * l * l / 12, d = b.dof; F[d[1]] -= V; F[d[2]] -= m; F[d[4]] -= V; F[d[5]] += m; b.fe0 = [-V, -m, -V, m]}
  /* Panel dek mana yang memuat x, dan seberapa jauh di dalamnya */
  at(x) {let i = 0; const s = this.span; while (i < s.length - 1 && x >= this.X[s[i].n2]) i++; return [s[i], (x - this.X[s[i].n1]) / s[i].l]}
  /* Beban titik [x, kN] di dek menjadi beban simpul setara (fungsi bentuk Hermite) */
  setLoads(list) {this.F.set(this.F0); for (const b of this.span) b.fe = [...b.fe0];
    for (const [x, w] of list) {if (x <= 0 || x >= L) continue; const [b, t] = this.at(x), q = 1 - t, d = b.dof, l = b.l;
      const f = [-w * q * q * (1 + 2 * t), -w * l * t * q * q, -w * t * t * (3 - 2 * t), w * l * t * t * q];
      this.F[d[1]] += f[0]; this.F[d[2]] += f[1]; this.F[d[4]] += f[2]; this.F[d[5]] += f[3]; for (let k = 0; k < 4; k++) b.fe[k] += f[k]}}
  stiff() {const K = this.K, n = this.n; K.set(this.Kb); for (const t of this.ties) {const lv = t.level * t.hp; if (!lv || !t.on) continue; const k = t.ea * lv / t.len, g = [-t.c, -t.s, t.c, t.s], d = [t.d * 3, t.d * 3 + 1, t.b * 3, t.b * 3 + 1];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K[d[i] * n + d[j]] += k * g[i] * g[j]}}
  factor(sk, sm) {const {Q, K, n} = this; for (let i = 0; i < n * n; i++) Q[i] = K[i] * sk; for (let i = 0; i < n; i++) Q[i * n + i] += this.M[i] * sm;
    for (const f of this.fix) {for (let j = 0; j < n; j++) Q[f * n + j] = Q[j * n + f] = 0; Q[f * n + f] = 1}
    for (let j = 0; j < n; j++) {const J = j * n; let s = Q[J + j]; for (let k = 0; k < j; k++) s -= Q[J + k] * Q[J + k]; const d = Math.sqrt(Math.max(s, 1e-9)); Q[J + j] = d;
      for (let i = j + 1; i < n; i++) {const I = i * n; let r = Q[I + j]; for (let k = 0; k < j; k++) r -= Q[I + k] * Q[J + k]; Q[I + j] = r / d}}}
  solve(b) {const {Q, n} = this; for (const f of this.fix) b[f] = 0;
    for (let i = 0; i < n; i++) {let s = b[i]; const I = i * n; for (let k = 0; k < i; k++) s -= Q[I + k] * b[k]; b[i] = s / Q[I + i]}
    for (let i = n - 1; i >= 0; i--) {const v = b[i] /= Q[i * n + i], I = i * n; for (let k = 0; k < i; k++) b[k] -= Q[I + k] * v} return b}
  stretch(t) {const u = this.u; return (u[t.b * 3] - u[t.d * 3]) * t.c + (u[t.b * 3 + 1] - u[t.d * 3 + 1]) * t.s}
  slackCheck() {if (this.T.rigid) return false; let ch = false; for (const t of this.ties) {if (!t.level || !t.hp) continue; const on = this.stretch(t) > -1e-7; if (on !== t.on) {t.on = on; ch = true}} return ch}
  settle(keep) {for (let i = 0; i < 12; i++) {if (!keep || i || this.dirtyStatic) {this.stiff(); this.factor(1, 0)} this.u.set(this.F); this.solve(this.u); if (!this.slackCheck()) {this.dirtyStatic = false; break} this.dirtyStatic = true}
    this.v.fill(0); this.a.fill(0); this.dirty = true; this.forces()}
  step(dt) {const al = .35, be = .0025, a0 = 4 / dt / dt, a1 = 2 / dt, a2 = 4 / dt, {u, v, a, M, K, F, n} = this;
    if (this.dirty || this.dt !== dt) {this.stiff(); this.factor(1 + a1 * be, a0 + a1 * al); this.dirty = false; this.dt = dt}
    const w = this.w || (this.w = new Float64Array(n)), r = this.r || (this.r = new Float64Array(n));
    for (let i = 0; i < n; i++) w[i] = be * (a1 * u[i] + v[i]);
    for (let i = 0; i < n; i++) {let s = 0; for (let j = 0, o = i * n; j < n; j++) s += K[o + j] * w[j]; r[i] = F[i] + M[i] * (a0 * u[i] + a2 * v[i] + a[i] + al * (a1 * u[i] + v[i])) + s}
    this.solve(r);
    for (let i = 0; i < n; i++) {const an = a0 * (r[i] - u[i]) - a2 * v[i] - a[i]; v[i] += dt / 2 * (a[i] + an); a[i] = an; u[i] = r[i]}
    if (this.slackCheck()) this.dirty = true; this.forces()}
  forces() {const u = this.u, rg = this.T.rigid;
    for (const t of this.ties) {const lv = t.level * t.hp, f = lv ? this.stretch(t) * t.ea * lv / t.len : 0; t.T = rg ? f : Math.max(0, f); t.u = lv ? Math.abs(t.T) / (t.cap * lv) : 0}
    for (const b of this.beams) {const d = b.dof, {c, s, k} = b, q = [c * u[d[0]] + s * u[d[1]], -s * u[d[0]] + c * u[d[1]], u[d[2]], c * u[d[3]] + s * u[d[4]], -s * u[d[3]] + c * u[d[4]], u[d[5]]];
      let m1 = 0, m2 = 0; for (let j = 0; j < 6; j++) {m1 += k[2][j] * q[j]; m2 += k[5][j] * q[j]}
      if (b.type === 'deck') {m1 -= b.fe[1]; m2 -= b.fe[3]}
      b.N = k[0][0] * (q[3] - q[0]); b.M = Math.max(Math.abs(m1), Math.abs(m2)); b.u = (Math.abs(b.N) / b.S.N + b.M / b.S.M) / Math.max(.02, b.hp)}}
  set(k, level) {const t = this.ties[k]; t.level = level; t.on = true; this.dirty = true; this.dirtyStatic = true}
  /* Kerusakan ledakan {t: [[k, faktor]], b: [[i, faktor]]}: sisa kekuatan dikalikan, lalu kekakuan disusun ulang */
  harm(hit) {for (const [k, f] of hit.t) {const t = this.ties[k]; t.hp = t.hp * f < .06 ? 0 : t.hp * f} for (const [i, f] of hit.b) this.beams[i].hp *= f;
    this.Kb.fill(0); for (const b of this.beams) this.addBeam(b); this.dirty = true; this.dirtyStatic = true}
  hurt() {return {t: this.ties.map(t => t.hp), b: this.beams.map(b => b.hp)}}
}
/* Ledakan di titik (x, y), koordinat jembatan. Bagian dalam jangkauan kehilangan sebagian kekuatannya, makin dekat
   makin banyak; penggantung di inti ledakan putus. Semua angka di sini nilai permainan, bukan model ledakan. */
export const BLAST = {core: 2.5, reach: 15, loss: .7, kick: .5};
export function blast(br, x, y) {const {X, Y} = br, {core, reach, loss} = BLAST;
  const d = (a, b) => {const dx = X[b] - X[a], dy = Y[b] - Y[a], s = Math.max(0, Math.min(1, ((x - X[a]) * dx + (y - Y[a]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - X[a] - dx * s, y - Y[a] - dy * s)};
  const f = r => 1 - loss * Math.max(0, Math.min(1, (reach - r) / (reach - core))) ** 1.5, t = [], b = [];
  for (const e of br.ties) {if (!e.level || !e.hp) continue; const r = d(e.d, e.b); if (r < core * 1.2) t.push([e.k, 0]); else if (f(r) < 1) t.push([e.k, f(r)])}
  br.beams.forEach((e, i) => {const r = d(e.n1, e.n2); if (f(r) < 1) b.push([i, f(r)])});
  return {t, b}}
/* Lalu lintas: kendaraan adalah [jenis, panjang m, berat kN]; masing-masing bertumpu di dua titik. rows = berapa yang berjalan berdampingan */
const times = (n, a) => Array.from({length: n}, (_, i) => a[i % a.length]);
export const LOADS = {
  rail: {freight: {name: 'Kereta barang', rows: 1, gap: 1.2, cars: [...times(2, [['loco', 20, 1300]]), ...times(12, [['hopper', 14, 920], ['hopper', 14, 920], ['tank', 14, 920], ['hopper', 14, 920]])]},
    double: {name: 'Dua kereta barang', rows: 2, gap: 1.2, cars: [...times(2, [['loco', 20, 1300]]), ...times(12, [['hopper', 14, 920], ['tank', 14, 920], ['hopper', 14, 920]])]},
    commuter: {name: 'Kereta penumpang', rows: 1, gap: 1.2, cars: [['power', 22, 620], ...times(7, [['coach', 24, 560]])]}},
  road: {convoy: {name: 'Konvoi truk, 4 lajur', rows: 4, gap: 3.5, cars: times(13, [['truck', 16.5, 440]])},
    mixed: {name: 'Lalu lintas harian', rows: 2, gap: 7, cars: times(22, [['car', 4.6, 18], ['car', 4.6, 16], ['truck', 16.5, 440], ['car', 4.6, 18], ['bus', 12, 170], ['car', 4.6, 17], ['car', 4.6, 20]])},
    single: {name: 'Satu truk', rows: 1, gap: 0, cars: [['truck', 16.5, 440]]},
    /* Peresmian 15 Mei 2018: KamAZ oranye yang dikemudikan Putin di depan 36 truk proyek.
       Panjang, berat dan jarak antartruk adalah nilai simulasi. */
    putin: {name: 'Vladimir Putin', rows: 1, gap: 9, cars: [['kamaz', 8.5, 0], ...times(36, [['dump', 8.5, 0]])]}}
};
export function consist(kind, load, cargo) {let o = 0; const T = LOADS[kind][load]; return T.cars.map(([k, len, w], i) => {const c = {k, len, i, w: T.rows * (k === 'hopper' || k === 'tank' ? 230 + 690 * cargo : k === 'truck' ? 150 + 290 * cargo : k === 'kamaz' || k === 'dump' ? 120 + 130 * cargo : k === 'coach' || k === 'bus' ? w * (.7 + .3 * cargo) : w), o}; o += len + T.gap; return c})}
export const trainLen = cs => {const c = cs[cs.length - 1]; return c.o + c.len};
export const bogies = (cs, head) => {const r = []; for (const c of cs) {r.push([head - c.o - c.len * .2, c.w / 2], [head - c.o - c.len * .8, c.w / 2])} return r};
/* Uji merayap pelan: beban terburuk yang akan diterima tiap bagian, tanpa getaran */
export function forecast(kind, levels, cs, hurt) {const b = new Bridge(kind, levels, hurt); b.settle();
  const own = Math.max(...b.ties.map(t => t.u), ...b.beams.map(m => m.u)); let peak = 0, who = 0, beam = 0, part = 'deck';
  for (let h = 0; h <= L + trainLen(cs); h += 6) {b.setLoads(bogies(cs, h)); b.settle(true);
    for (const t of b.ties) if (t.u > peak) {peak = t.u; who = t.k} for (const m of b.beams) if (m.u > beam) {beam = m.u; part = m.type}}
  return {own, peak, who, beam, part}}
/* Dua uji yang sama pada kedua jembatan */
export function compare(kind) {const b = new Bridge(kind); b.settle(); const r = b.u.slice(), mid = b.ties.length >> 1, near = [mid - 1, mid + 1], T0 = near.map(k => b.ties[k].T);
  const w = []; for (let x = 2; x < L / 2; x += 4) w.push([x, 66 * 4]); b.setLoads(w); b.settle(); const sag = Math.max(...b.deck.map(n => r[n * 3 + 1] - b.u[n * 3 + 1])) * 1000;
  b.setLoads([]); b.set(mid, 0); b.settle(); return {sag, extra: Math.max(...near.map((k, i) => b.ties[k].T / T0[i] - 1)) * 100}}
export const MODES = {
  free: {name: 'Bebas', goal: 'Tanpa batas. Putuskan penggantung, pasang lagi, tambah muatan, lalu lihat apa yang bertahan.', rail: {load: 'freight', cargo: 1, gone: []}, road: {load: 'convoy', cargo: 1, gone: []}}
};
