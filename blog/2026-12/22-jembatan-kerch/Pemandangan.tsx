import React, {type ReactNode, useEffect, useRef} from 'react';
import {createPortal} from 'react-dom';
import BrowserOnly from '@docusaurus/BrowserOnly';
// @ts-expect-error: modul JavaScript tanpa tipe
import {langit, camar, kapal, acak} from './simulator/scene';

/*
 * Latar seluruh halaman: Selat Kerch saat senja (mode terang) atau malam
 * (mode gelap). Langit ada di belakang judul; cakrawala jatuh di celah di
 * bawah kepala tulisan, dan tulisannya berjalan di atas laut, yang makin
 * dalam makin gelap sampai sama dengan warna kertas halaman.
 *
 * Kanvasnya tetap di layar (position: fixed) dan digambar ulang mengikuti
 * gulungan, jadi cakrawala bergerak bersama tulisan.
 */

const STOPS = {
  senja: (f: number) => [[0, '#0f3d4b'], [1 - f, '#1b5864'], [1 - f * 0.55, '#2b7680'], [1 - f * 0.2, '#d9a98a'], [1, '#ffcf9a']],
  malam: (f: number) => [[0, '#040a14'], [1 - f, '#0a1a2e'], [1 - f * 0.45, '#132b44'], [1, '#2a4862']],
};
const LAUT = {
  senja: [[0, '#d99f80'], [0.05, '#4b7f86'], [0.22, '#17515e'], [1, '#0b2f3a']],
  malam: [[0, '#2a4760'], [0.05, '#15304a'], [0.22, '#0b1c2d'], [1, '#07121c']],
};

function Kanvas(): ReactNode {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!, cx = cv.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, raf = 0, last = 0, t0 = performance.now();

    const size = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * d); cv.height = Math.round(H * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
    };

    /** Jembatan di kejauhan: jalan kereta utuh, jalan raya putus di bentang lengkungnya. */
    const jembatan = (hz: number, band: number, time: number, malam: boolean) => {
      const x0 = -20, x1 = W * (W < 700 ? 0.7 : 0.58), dek = hz - band * 0.07, ax = x1 - (x1 - x0) * 0.28, aw = Math.min(64, W * 0.09);
      const tiang = malam ? '#122233' : '#53727a', badan = malam ? '#0d1a28' : '#3c5f68';
      cx.fillStyle = tiang;
      for (let x = x0; x < x1; x += 11) if (Math.abs(x - ax) > aw * 0.55) cx.fillRect(x, dek, 1.4, hz - dek);
      cx.fillRect(ax - aw * 0.5 - 2, dek, 3, hz - dek); cx.fillRect(ax + aw * 0.5 - 1, dek, 3, hz - dek);
      // jalan kereta (belakang): dek dan lengkungnya
      cx.fillStyle = badan; cx.fillRect(x0, dek - 2.2, x1 - x0, 2.2);
      cx.strokeStyle = badan; cx.lineWidth = 1.6; cx.beginPath();
      for (let i = 0; i <= 20; i++) {const u = i / 20, x = ax - aw / 2 + u * aw, y = dek - 2.2 - 4 * band * 0.08 * u * (1 - u); i ? cx.lineTo(x, y) : cx.moveTo(x, y)}
      cx.stroke(); cx.lineWidth = 0.7; cx.beginPath();
      for (let i = 2; i < 20; i += 2) {const u = i / 20, x = ax - aw / 2 + u * aw; cx.moveTo(x, dek - 2.2); cx.lineTo(x, dek - 2.2 - 4 * band * 0.08 * u * (1 - u))}
      cx.stroke();
      // jalan raya (depan), putus di bentang yang runtuh
      const y = dek + 2.4, gap0 = ax + aw * 0.6, gap1 = gap0 + aw;
      cx.fillStyle = badan; cx.fillRect(x0, y, gap0 - x0, 1.8); cx.fillRect(gap1, y, x1 - gap1, 1.8);
      if (malam) {
        for (let x = x0 + 4, i = 0; x < x1; x += 9, i++) {
          if (x > gap0 && x < gap1) continue;
          cx.fillStyle = `rgba(255,214,140,${0.55 + 0.25 * Math.sin(time * 1.3 + i)})`; cx.fillRect(x, y - 1.2, 1.3, 1.3);
        }
        cx.fillStyle = 'rgba(255,90,70,.8)'; cx.fillRect(ax - 0.6, dek - 2.2 - band * 0.08 - 2, 1.4, 1.4);
      }
    };

    const draw = (now: number) => {
      raf = 0;
      if (now - last < 32 && !calm) {raf = requestAnimationFrame(draw); return}
      last = now;
      const time = calm ? 40 : (now - t0) / 1000;
      const head = document.querySelector('article > header');
      if (!head) {raf = calm ? 0 : requestAnimationFrame(draw); return}
      const malam = document.documentElement.dataset.theme === 'dark';
      const pad = parseFloat(getComputedStyle(head).paddingBottom) || 160;
      const r = head.getBoundingClientRect(), hz = r.bottom - pad * 0.42, band = pad * 0.58;
      const skyH = hz + scrollY, f = Math.min(0.6, band * 1.5 / Math.max(skyH, 1));
      const sx = W * (W < 700 ? 0.74 : 0.8), sr = Math.max(14, band * 0.26);
      langit(cx, {
        W, H, hz, time, malam, px: 0, sx, sr,
        by: hz - band * 0.62, langitH: skyH, skala: band * 1.35,
        // parallax: bulan dan bukit tertinggal saat halaman digulir
        gulir: calm ? 0 : -scrollY * 0.5, bendaK: malam ? 0.2 : 0.06,
        stops: (malam ? STOPS.malam : STOPS.senja)(f),
        lautStops: malam ? LAUT.malam : LAUT.senja,
        laut: Math.max(H, pad * 3), kilauH: pad * 0.5,
        // awan hanya di celah antara kepala tulisan dan cakrawala
        awanY: (y: number) => hz - band * (0.35 + (0.55 - y) * 2.6),
      });
      if (hz > -band && hz < H + band) {
        jembatan(hz, band, time, malam);
        // kapal kecil yang berlayar di dekat cakrawala
        const s = band / 150, x = ((time * 6 + W * 0.3) % (W + 160)) - 80, yb = hz + band * 0.12 + Math.sin(time * 0.8) * 0.4;
        kapal((a: number[][], c: string) => {
          cx.beginPath(); a.forEach(([i, j], k) => (k ? cx.lineTo(x + i * s, yb - j * s) : cx.moveTo(x + i * s, yb - j * s))); cx.closePath(); cx.fillStyle = c; cx.fill();
        }, malam);
        if (!malam) camar(cx, W, 1, time, hz - band * 0.8, band * 0.1);
      }
      // ombak, terikat pada halaman sehingga ikut tergulung
      const top = Math.max(0, hz + pad * 0.3);
      cx.lineWidth = 1.2;
      const span = 140, first = Math.floor((top + scrollY) / span) - 1;
      for (let k = first; k * span - scrollY < H + span; k++) {
        for (let j = 0; j < 3; j++) {
          const i = k * 3 + j, y = k * span + acak(i) * span - scrollY;
          if (y < top) continue;
          const x = ((acak(i + 0.3) * (W + 80) + time * (4 + acak(i) * 4)) % (W + 80)) - 40;
          const a = malam ? 0.07 + 0.05 * acak(i * 2) : 0.09 + 0.07 * acak(i * 2);
          cx.strokeStyle = malam ? `rgba(190,210,235,${a})` : `rgba(216,240,238,${a})`;
          cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 14 + acak(i * 5) * 26, y); cx.stroke();
        }
      }
      if (!calm && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const again = () => {if (!raf) raf = requestAnimationFrame(draw)};
    const onResize = () => {size(); again()};
    size();
    addEventListener('resize', onResize);
    addEventListener('scroll', again, {passive: true});
    document.addEventListener('visibilitychange', again);
    const mo = new MutationObserver(again);
    mo.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      removeEventListener('scroll', again);
      document.removeEventListener('visibilitychange', again);
      mo.disconnect();
    };
  }, []);

  return createPortal(<canvas ref={ref} className="pemandangan" aria-hidden="true" />, document.body);
}

/** Pemandangan selat di belakang seluruh halaman. */
export default function Pemandangan(): ReactNode {
  return <BrowserOnly>{() => <Kanvas />}</BrowserOnly>;
}
