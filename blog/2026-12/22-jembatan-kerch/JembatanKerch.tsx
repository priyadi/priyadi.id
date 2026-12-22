import React, {type ReactNode, useEffect, useMemo, useRef} from 'react';
import BrowserOnly from '@docusaurus/BrowserOnly';
// @ts-expect-error: modul JavaScript tanpa tipe
import {pasang} from './simulator/app';
// @ts-expect-error: modul JavaScript tanpa tipe
import {BRIDGES, G, compare, consist, trainLen} from './simulator/engine';
import styles from './JembatanKerch.module.css';

function Simulator(): ReactNode {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => (root.current ? pasang(root.current) : undefined), []);

  return (
    <div ref={root} className={styles.root}>
      <section
        id="jk-stage"
        className={styles.stage}
        aria-label="Tampilan jembatan. Spasi menjalankan atau menjeda, panah kiri dan kanan memilih bagian."
        tabIndex={0}>
        <canvas
          id="jk-view"
          role="img"
          aria-label="Tampak samping satu bentang lengkung Jembatan Kerch di atas laut. Setiap bagian diberi warna sesuai bebannya."
        />
        <div id="jk-verdict" className={styles.verdict} aria-live="polite">
          <b />
          <span />
        </div>
        <div id="jk-banner" className={styles.banner} role="status" aria-live="polite" />
        <div className={styles.tools} role="toolbar" aria-label="Alat penggantung" aria-orientation="vertical">
          <div id="jk-tools" className={styles.toolset} />
          <div className={styles.toolset}>
            <button type="button" className="jk-btn" id="jk-undo" aria-label="Urungkan" data-tip="Urungkan" />
            <button type="button" className="jk-btn" id="jk-rebuild" aria-label="Bangun ulang" data-tip="Bangun ulang" />
          </div>
        </div>
      </section>

      <div className={styles.bar} aria-label="Jalannya simulasi" role="group">
        <button type="button" className={`jk-btn ${styles.run}`} id="jk-run">Kirim kereta</button>
        <button type="button" className="jk-btn" id="jk-slow" aria-pressed="false">Gerak lambat</button>
        <button type="button" className="jk-btn" id="jk-follow" aria-pressed="false">Ikut menumpang</button>
        <button type="button" className="jk-btn" id="jk-sound" aria-pressed="false">Suara</button>
      </div>

      <section className={styles.meter} aria-label="Meteran gaya">
        <div className={styles.top}>
          <p className={styles.h} id="jk-mh">Beban di setiap penggantung, saat ini</p>
          <div className={styles.seg} id="jk-groups" role="group" aria-label="Bagian yang ditampilkan meteran" />
          <div className={styles.keys}>
            <span>Tarik <i id="jk-kt" /></span>
            <span>Tekan <i id="jk-kc" /></span>
          </div>
        </div>
        <div id="jk-ties" className={styles.ties} />
        <div id="jk-nums" className={styles.nums} aria-hidden="true" />
        <div className={styles.read}>
          <div><b id="jk-r1">–</b><span id="jk-r1l">Penggantung terberat</span></div>
          <div><b id="jk-r2">–</b><span>Lengkung, kekuatan terpakai</span></div>
          <div><b id="jk-r3">–</b><span id="jk-r3l">Dek, kekuatan terpakai</span></div>
          <div><b id="jk-r4">–</b><span>Lendutan terdalam akibat lalu lintas</span></div>
          <div className={styles.tr}><canvas id="jk-trace" /><span id="jk-trl" /></div>
        </div>
      </section>

      <section className={styles.panel} aria-label="Pengaturan">
        <div>
          <p className={styles.h}>Bentang</p>
          <div className={`${styles.seg} ${styles.pick}`} id="jk-bridge" role="group" aria-label="Pilih bentang" />
          <p className={`${styles.h} ${styles.next}`}>Lalu lintas</p>
          <div className={`${styles.seg} ${styles.pick}`} id="jk-trains" role="group" aria-label="Pilih lalu lintas" />
        </div>
        <div className={styles.knobs}>
          <label className={styles.sl} htmlFor="jk-cargo">Berat muatan <output id="jk-cargoO" />
            <input type="range" id="jk-cargo" min="50" max="450" step="10" defaultValue="100" /></label>
          <label className={styles.sl} htmlFor="jk-speed">Kecepatan <output id="jk-speedO" />
            <input type="range" id="jk-speed" min="20" max="160" step="5" defaultValue="70" /></label>
          <label className={styles.sl} htmlFor="jk-exag">Lendutan ditampilkan <output id="jk-exagO" />
            <input type="range" id="jk-exag" min="1" max="40" step="1" defaultValue="15" /></label>
        </div>
      </section>
    </div>
  );
}

/** Simulator beban dua bentang lengkung. Hanya berjalan di peramban. */
export default function JembatanKerch(): ReactNode {
  return (
    <BrowserOnly fallback={<div className={styles.fallback}>Memuat simulator…</div>}>
      {() => <Simulator />}
    </BrowserOnly>
  );
}

const fmt = (v: number, d = 0) =>
  v.toLocaleString('id-ID', {minimumFractionDigits: d, maximumFractionDigits: d});

/** Dua bentang berdampingan: berat, beban lalu lintas, dan lendutan. */
export function PerbandinganLengkung(): ReactNode {
  const rows = useMemo(() => {
    const R = {rail: compare('rail'), road: compare('road')};
    const per = (k: string, l: string) => {
      const c = consist(k, l, 1);
      return c.reduce((s: number, x: {w: number}) => s + x.w, 0) / G / trainLen(c);
    };
    return [
      {
        h: 'Berat bentang, ton',
        f: (k: string) => BRIDGES[k].tons,
        p: (v: number) => (v === 6000 ? 'lebih dari ' : 'hampir ') + fmt(v),
      },
      {
        h: 'Lalu lintas terberat di model, ton per meter',
        f: (k: string) => per(k, k === 'rail' ? 'double' : 'convoy'),
        p: (v: number) => fmt(v, 1),
      },
      {
        h: 'Lendutan simulasi, beban berat yang sama di separuh bentang, mm',
        f: (k: string) => R[k as 'rail' | 'road'].sag,
        p: (v: number) => fmt(v),
      },
    ];
  }, []);

  return (
    <div className={styles.bars}>
      {rows.map(({h, f, p}) => {
        const a = f('rail'), b = f('road'), m = Math.max(a, b);
        return (
          <div key={h}>
            <p className={styles.barh}>{h}</p>
            {[['Kereta', a, styles.rail], ['Jalan raya', b, styles.road]].map(([n, v, c]) => (
              <div className={styles.row} key={n as string}>
                <span>{n}</span>
                <div>
                  <i className={c as string} style={{width: `${((v as number) / m) * 62}%`}} />
                  <b>{p(v as number)}</b>
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

