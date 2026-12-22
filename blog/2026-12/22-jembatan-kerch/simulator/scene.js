/* Pemandangan Selat Kerch, dipakai bersama oleh latar halaman dan simulator:
   langit, matahari atau bulan, bintang, awan, bukit, laut dan pantulannya.
   Dua versi: senja (mode terang) dan malam (mode gelap). */

export const PALET = {
  senja: {
    langit: [[0, '#0f3d4b'], [.55, '#2b7680'], [.86, '#d9a98a'], [1, '#ffcf9a']],
    laut: [[0, '#d99f80'], [.1, '#4b7f86'], [.4, '#17515e'], [1, '#0b2f3a']],
    dalam: '#0b2f3a',
    benda: '#ffe3b8', // matahari
    awan: 'rgba(255,226,190,.2)',
    bukit: ['#7d8c8c', '#3f6a73'],
    kilau: 'rgba(255,224,180,.55)',
    ombak: 'rgba(216,240,238,.28)',
    depan: 'rgba(11,47,58,.72)',
    kabut: '11,47,58',
  },
  malam: {
    langit: [[0, '#040a14'], [.5, '#0a1a2e'], [.85, '#173049'], [1, '#2a4862']],
    laut: [[0, '#2a4760'], [.1, '#15304a'], [.4, '#0b1c2d'], [1, '#07121c']],
    dalam: '#07121c',
    benda: '#f3f0e2', // bulan
    awan: 'rgba(160,185,215,.09)',
    bukit: ['#1b2d40', '#0e1b28'],
    kilau: 'rgba(225,232,240,.42)',
    ombak: 'rgba(190,210,230,.16)',
    depan: 'rgba(7,18,28,.74)',
    kabut: '7,18,28',
  },
};

/** Angka acak yang tetap untuk indeks yang sama. */
export const acak = i => {const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s)};

const gradasi = (cx, y0, y1, stops) => {const g = cx.createLinearGradient(0, y0, 0, y1); for (const [t, c] of stops) g.addColorStop(t, c); return g};

const poly = (cx, a, c) => {cx.beginPath(); a.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fillStyle = c; cx.fill()};

/** Tinggi punggung bukit lapisan `lapis` (0 jauh, 1 dekat) di x (0–1). */
function punggung(x, i, lapis) {
  const [h, f, sh] = lapis ? [.05, 1.7, 4] : [.085, .9, 1], e = Math.abs(x - .5) * 2;
  return h * (.12 + e * e) * (1 + .45 * Math.sin(i * 1.7 + sh) + .25 * Math.sin(i * 3.1 * f));
}

/**
 * Melukis langit, bukit dan laut ke kanvas.
 * o: {W, H, hz: garis cakrawala (px), time, malam, px: geser paralaks,
 *     sx, sr: posisi dan jari-jari matahari/bulan, by: ketinggian bulan,
 *     laut: tinggi gradasi laut (px), skala: ukuran relatif bukit (px)}
 */
export function langit(cx, o) {
  const {W, H, hz, time, malam, px = 0, sx, sr} = o, P = malam ? PALET.malam : PALET.senja, skala = o.skala ?? H;
  // Parallax: o.gulir adalah jarak gulir (px) dari posisi diam. Lapisan yang lebih
  // jauh tertinggal lebih banyak, sehingga tampak bergerak lebih lambat daripada jembatan.
  const g = o.gulir ?? 0, d = k => -g * k;
  if (hz > 0) {
    cx.fillStyle = gradasi(cx, Math.min(0, hz - (o.langitH ?? hz)), hz, o.stops ?? P.langit); cx.fillRect(0, 0, W, hz + 2);
    const by = (malam ? (o.by ?? hz * .32) : hz - sr * .35) + d(o.bendaK ?? .45);
    if (malam) {
      // bintang, lebih jarang di dekat cakrawala
      const n = Math.round(W * hz / 5200);
      for (let i = 0; i < n; i++) {
        const y = acak(i + .5) ** 1.6 * hz * .9 + d(.5), x = ((acak(i) * W * 1.1 + px * .2) % (W * 1.1)) - W * .05;
        const a = .35 + .35 * Math.sin(time * (.6 + acak(i * 3) * 1.8) + i) * (acak(i * 7) > .7 ? 1 : .3);
        cx.fillStyle = `rgba(236,240,250,${Math.max(.08, a * (1 - y / hz * .8))})`;
        const r = acak(i * 11) > .93 ? 1.6 : acak(i * 13) > .6 ? 1.1 : .7;
        cx.fillRect(x, y, r, r);
      }
      // cahaya bulan
      const g = cx.createRadialGradient(sx, by, sr * .8, sx, by, sr * 6);
      g.addColorStop(0, 'rgba(220,232,245,.22)'); g.addColorStop(1, 'rgba(220,232,245,0)');
      cx.fillStyle = g; cx.fillRect(sx - sr * 6, by - sr * 6, sr * 12, sr * 12);
      cx.fillStyle = P.benda; cx.beginPath(); cx.arc(sx, by, sr, 0, 7); cx.fill();
      cx.fillStyle = 'rgba(150,160,170,.22)';
      for (const [dx, dy, r] of [[-.3, -.2, .28], [.25, .15, .2], [-.05, .4, .14], [.38, -.35, .1]]) {cx.beginPath(); cx.arc(sx + dx * sr, by + dy * sr, r * sr, 0, 7); cx.fill()}
    } else {
      cx.fillStyle = P.benda; cx.beginPath(); cx.arc(sx, by, sr, 0, 7); cx.fill();
    }
    // awan
    cx.fillStyle = P.awan;
    for (const [x, y, w] of [[.12, .5, .2], [.3, .42, .13], [.63, .36, .2], [.88, .52, .16]]) {
      const a = ((x * W + px * .6 + time * 1.2) % (W * 1.2)) - W * .1, b = (o.awanY ? o.awanY(y) : y * hz) + d(.3), q = w * W;
      cx.beginPath(); cx.roundRect(a, b, q, 7, 4); cx.roundRect(a + q * .2, b - 7, q * .55, 8, 4); cx.fill();
    }
    // bukit, dua lapis
    for (const lapis of [0, 1]) {
      const f = lapis ? 1.7 : .9, a = [[0, hz + 2]];
      const dy = d(lapis ? .08 : .18);
      for (let i = 0; i <= 24; i++) {const x = i / 24; a.push([x * W + px * f * .5, Math.min(hz, hz - skala * punggung(x, i, lapis) + dy)])}
      a.push([W, hz + 2], [W + 60, hz + 2]); poly(cx, a, P.bukit[lapis]);
    }
    // lampu kampung di bukit dekat, hanya malam
    if (malam) for (let k = 0; k < 26; k++) {
      const i = Math.floor(acak(k + 40) * 24), t = acak(k + 80);
      const x = (i + t) / 24, top = Math.min(hz, hz - skala * (punggung(i / 24, i, 1) * (1 - t) + punggung((i + 1) / 24, i + 1, 1) * t) + d(.08));
      const y = top + (hz - top) * (.35 + acak(k + 9) * .55);
      if (hz - y < 2) continue;
      cx.fillStyle = `rgba(255,${200 + Math.round(acak(k) * 40)},140,${.55 + .35 * Math.sin(time * 2 + k * 5) ** 2})`;
      cx.fillRect(x * W + px * 1.7 * .5, y, 1.6, 1.6);
    }
  }
  // laut
  const top = Math.max(0, hz);
  if (top < H) {
    const lh = o.laut ?? H - hz;
    cx.fillStyle = gradasi(cx, hz, hz + lh, o.lautStops ?? P.laut); cx.fillRect(0, top, W, H - top);
    const kh = o.kilauH ?? lh;
    // pantulan matahari atau bulan
    cx.fillStyle = P.kilau;
    const n = malam ? 12 : 9;
    for (let i = 0; i < n; i++) {
      const q = kh * (i + .6) / (n + 2) * (malam && o.kilauH == null ? 1.2 : 1), y = hz + q;
      if (y < top - 2 || y > H) continue;
      const ww = sr * (1.7 - i * (malam ? .1 : .13) * (9 / n)) * (.8 + .2 * Math.sin(time * 1.6 + i * 2));
      cx.fillRect(sx - ww / 2 + Math.sin(time + i) * 3, y, ww, 2);
    }
  }
}

/** Camar terbang, hanya saat senja. */
export function camar(cx, W, H, time, y0 = .3, gap = H * .05) {
  cx.strokeStyle = '#f6efe2'; cx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const x = (time * (9 + i * 2) + i * W * .27) % (W + 80) - 40, y = H * y0 + gap * i + Math.sin(time * .7 + i * 2) * 8, f = 3 + 3 * Math.sin(time * 6 + i);
    cx.beginPath(); cx.moveTo(x - 7, y - f); cx.quadraticCurveTo(x - 3, y - 2, x, y); cx.quadraticCurveTo(x + 3, y - 2, x + 7, y - f); cx.stroke();
  }
}

/** Kapal kargo. q(titik, warna) melukis poligon dalam koordinat kapal (m). */
export function kapal(q, malam) {
  q([[0, 0], [46, 0], [51, 5], [-3, 5]], malam ? '#1f1a24' : '#5b2333');
  q([[-3, 5], [51, 5], [50.4, 4], [-2.4, 4]], malam ? '#4a4f58' : '#f0d9bd');
  q([[3, 5], [12, 5], [12, 13], [4, 13]], malam ? '#3a414c' : '#f3e6d2');
  q([[5, 13], [10, 13], [10, 16], [6, 16]], malam ? '#2a2f38' : '#c98c5f');
  const peti = malam ? ['#1d3540', '#3a2a2a', '#40392b', '#263241'] : ['#2f6f78', '#b86b4b', '#e0b37d', '#476a86'];
  for (let i = 0; i < 4; i++) q([[15 + i * 7.6, 5], [21.8 + i * 7.6, 5], [21.8 + i * 7.6, i % 2 ? 9.5 : 8], [15 + i * 7.6, i % 2 ? 9.5 : 8]], peti[i]);
  if (malam) {
    for (const x of [5, 7.2, 9.4]) q([[x, 10], [x + 1.2, 10], [x + 1.2, 11.2], [x, 11.2]], '#ffd98a');
    q([[50.2, 6.2], [51, 6.2], [51, 7], [50.2, 7]], '#ff5a4a');
    q([[7.6, 16], [8.4, 16], [8.4, 16.8], [7.6, 16.8]], '#f4f6ff');
  }
}
