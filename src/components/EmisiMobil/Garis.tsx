import React, {type ReactNode, useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import {useWidth} from '@site/src/components/OrbitalDatacenter/useWidth';
import type {Sisi} from './model';
import styles from './styles.module.css';

/** The plot itself, without its margins: lower when marks are named above. */
const TINGGI_PLOT = 232;
const TINGGI_PLOT_TANDA = 202;
const BAWAH = 44;
/** Line height of the chart's 12px text. */
const BARIS = 16;
const SISI: readonly Sisi[] = ['ice', 'ev'];

/** Round tick values from zero up to a bound. */
function ticks(batas: number, kira: number): number[] {
  const kasar = batas / kira;
  const besaran = 10 ** Math.floor(Math.log10(kasar));
  const langkah = [1, 2, 2.5, 5, 10]
    .map((k) => k * besaran)
    .find((l) => l >= kasar)!;
  const hasil: number[] = [];
  for (let nilai = 0; nilai <= batas * 1.0001; nilai += langkah) {
    hasil.push(Number(nilai.toPrecision(12)));
  }
  return hasil;
}

/**
 * About how wide a label is at the chart's 12px: enough to keep labels off
 * each other without measuring them.
 */
const lebarTeks = (teks: string, tebal = false): number =>
  teks.length * (tebal ? 7.1 : 6.5);

type Kotak = {kiri: number; kanan: number; atas: number; bawah: number};

const tumpang = (a: Kotak, b: Kotak, sela = 0): boolean =>
  a.kiri < b.kanan + sela &&
  a.kanan > b.kiri - sela &&
  a.atas < b.bawah + sela &&
  a.bawah > b.atas - sela;

export type Tanda = {
  x: number;
  label: string;
  /** Said instead where the plot is narrow. */
  pendek?: string;
};

type Jangkar = 'start' | 'middle' | 'end';

type Props = {
  /** The horizontal axis runs from zero to here. */
  xMaks: number;
  nilai: (sisi: Sisi, x: number) => number;
  nama: Record<Sisi, string>;
  /** An x in full, with its unit: for the tooltip. */
  xTeks: (x: number) => string;
  /** An x on the axis, whose title carries the unit. Defaults to `xTeks`. */
  xTik?: (x: number) => string;
  yTeks: (y: number) => string;
  /** Printed under the horizontal axis. */
  xJudul: string;
  /** Vertical marks with a label at the top: named points on the axis. */
  tanda?: readonly Tanda[];
  /** A point to circle and label on the lines: where they cross, or "now". */
  titik?: {x: number; label: string};
  /** Called with the x under the mouse when the plot is clicked. */
  onPilih?: (x: number) => void;
  /** Described for screen readers. */
  ringkas: string;
};

/**
 * Two lines over a shared axis that starts at zero, one per car, each named
 * at its end, with a crosshair that reads both values at the pointer.
 */
export default function Garis({
  xMaks,
  nilai,
  nama,
  xTeks,
  xTik = xTeks,
  yTeks,
  xJudul,
  tanda = [],
  titik,
  onPilih,
  ringkas,
}: Props): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const lebar = useWidth(ref, 640);
  const [hover, setHover] = useState<number>();
  // What the pointer last put down was: only a mouse click sets a value, so
  // that a finger scrolling past changes nothing.
  const penunjuk = useRef('');

  // A reading opened by touch stays until something else is touched.
  useEffect(() => {
    const tutup = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        setHover(undefined);
      }
    };
    document.addEventListener('pointerdown', tutup);
    return () => document.removeEventListener('pointerdown', tutup);
  }, []);

  const yMaks =
    Math.max(...SISI.flatMap((s) => [nilai(s, 0), nilai(s, xMaks)]), 1e-9) *
    1.08;
  const yTicks = ticks(yMaks, 4);
  const yAtas = Math.max(yMaks, yTicks[yTicks.length - 1]);

  const sempit = lebar < 480;
  // As wide as the longest label on the vertical axis needs.
  const kiri = Math.ceil(
    Math.max(...yTicks.map((t) => lebarTeks(yTeks(t)))) + 12,
  );
  const kanan = sempit ? 12 : 16;
  const w = Math.max(40, lebar - kiri - kanan);
  const px = (x: number) => kiri + (x / xMaks) * w;

  // The named marks, in as many rows as keep their labels off each other;
  // row 0 is the one nearest the plot.
  const letakTanda = [...tanda]
    .sort((a, b) => a.x - b.x)
    .reduce<
      {tanda: Tanda; label: string; x: number; jangkar: Jangkar; kiri: number; kanan: number; baris: number}[]
    >((letak, t) => {
      const label = sempit && t.pendek ? t.pendek : t.label;
      const l = lebarTeks(label);
      const x = px(t.x);
      let jangkar: Jangkar = 'middle';
      let a = x - l / 2;
      if (a < 0) {
        jangkar = 'start';
        a = x;
      } else if (a + l > lebar) {
        jangkar = 'end';
        a = x - l;
      }
      let baris = 0;
      while (
        letak.some(
          (o) => o.baris === baris && a < o.kanan + 10 && a + l > o.kiri - 10,
        )
      ) {
        baris++;
      }
      return [...letak, {tanda: t, label, x, jangkar, kiri: a, kanan: a + l, baris}];
    }, []);
  const barisTanda = letakTanda.reduce((n, l) => Math.max(n, l.baris + 1), 0);

  const atas = barisTanda ? 12 + BARIS * barisTanda : 14;
  const h = barisTanda ? TINGGI_PLOT_TANDA : TINGGI_PLOT;
  const tinggi = atas + h + BAWAH;

  const py = (y: number) => atas + h - (y / yAtas) * h;
  const xDariPx = (x: number) =>
    Math.min(xMaks, Math.max(0, ((x - kiri) / w) * xMaks));

  // Fewer labels on a narrow axis, and none that would run into the last.
  const xTicks = ticks(xMaks, sempit ? 3 : 5)
    .filter((t) => t <= xMaks)
    .reduce<{t: number; teks: string; jangkar: Jangkar; kanan: number}[]>(
      (jadi, t) => {
        const teks = xTik(t);
        const l = lebarTeks(teks);
        const jangkar: Jangkar =
          t === 0 ? 'start' : px(t) > kiri + w - 30 ? 'end' : 'middle';
        const a =
          jangkar === 'start'
            ? px(t)
            : jangkar === 'end'
              ? px(t) - l
              : px(t) - l / 2;
        const sebelum = jadi[jadi.length - 1];
        return sebelum && a < sebelum.kanan + 10
          ? jadi
          : [...jadi, {t, teks, jangkar, kanan: a + l}];
      },
      [],
    );

  const jalur = (sisi: Sisi) =>
    Array.from({length: 49}, (_, i) => {
      const x = (xMaks * i) / 48;
      return `${i ? 'L' : 'M'}${px(x).toFixed(1)},${py(nilai(sisi, x)).toFixed(1)}`;
    }).join('');

  const xDari = (clientX: number): number | undefined => {
    const kotak = ref.current?.getBoundingClientRect();
    return kotak ? xDariPx(clientX - kotak.left) : undefined;
  };

  /** How much of a box the two lines and the marks run through. */
  const ramai = (kotak: Kotak): number => {
    let skor = 0;
    for (let i = 0; i <= 8; i++) {
      const x = xDariPx(kotak.kiri + ((kotak.kanan - kotak.kiri) * i) / 8);
      for (const sisi of SISI) {
        const y = py(nilai(sisi, x));
        if (y > kotak.atas - 4 && y < kotak.bawah + 4) {
          skor++;
        }
      }
    }
    for (const l of letakTanda) {
      if (l.x > kotak.kiri && l.x < kotak.kanan) {
        skor += 0.5;
      }
    }
    return skor;
  };

  const titikTampil = titik && titik.x > 0 && titik.x <= xMaks ? titik : undefined;

  // Each line is named at one end, the upper one above it and the lower one
  // below, so that they are told apart without their colours: at the right
  // end, unless the circled point and its label need the room there.
  const lebarNama = Math.max(...SISI.map((sisi) => lebarTeks(nama[sisi])));
  const diKiri =
    titikTampil !== undefined &&
    px(titikTampil.x) > kiri + w - lebarNama - 44;
  const ujung = diKiri ? kiri + 6 : kiri + w - 4;
  const xUjung = diKiri ? 0 : xMaks;
  const atasDulu = nilai('ice', xUjung) >= nilai('ev', xUjung) ? 'ice' : 'ev';
  const namaGaris = SISI.map((sisi) => {
    // Clear of its line along the whole name, however steep the line is.
    const l = lebarTeks(nama[sisi]);
    const [a, b] = diKiri ? [ujung, ujung + l] : [ujung - l, ujung];
    const ys = [a, b].map((x) => py(nilai(sisi, xDariPx(x))));
    const diAtas = Math.min(...ys) - 8;
    const diBawah = Math.max(...ys) + 16;
    // Under the lower line only while that is still inside the plot.
    const dasar =
      sisi === atasDulu || diBawah + 3 > atas + h - 2 ? diAtas : diBawah;
    return {
      sisi,
      dasar,
      kotak: {kiri: a, kanan: b, atas: dasar - 11, bawah: dasar + 3},
    };
  });
  // Two lines that start together leave room for one name only.
  const namaTampil = tumpang(namaGaris[0].kotak, namaGaris[1].kotak, 2)
    ? []
    : namaGaris;

  // The circled point's label goes wherever the lines, the names and the
  // marks leave the most room, pushed sideways to stay inside the plot.
  const labelTitik = (() => {
    if (!titikTampil) {
      return undefined;
    }
    const x = px(titikTampil.x);
    const ys = SISI.map((sisi) => py(nilai(sisi, titikTampil.x)));
    const tinggiTitik = Math.min(...ys);
    const rendah = Math.max(...ys);
    const tengah = (tinggiTitik + rendah) / 2 + 4;
    const l = lebarTeks(titikTampil.label, true);
    // The left edge and the baseline of each place to try, best first.
    const calon: readonly (readonly [number, number])[] = [
      [x + 10, rendah + 19],
      [x - 10 - l, rendah + 19],
      [x - l / 2, rendah + 22],
      [x + 10, tinggiTitik - 10],
      [x - 10 - l, tinggiTitik - 10],
      [x - l / 2, tinggiTitik - 12],
      [x + 12, tengah],
      [x - 12 - l, tengah],
    ];
    const tandaKotak = letakTanda.map((t) => ({
      kiri: t.kiri,
      kanan: t.kanan,
      atas: atas - 21 - BARIS * t.baris,
      bawah: atas - 7 - BARIS * t.baris,
    }));
    let terbaik: {x: number; dasar: number; skor: number} | undefined;
    for (const [mau, dasar] of calon) {
      const a = Math.min(kiri + w + kanan - 2 - l, Math.max(kiri + 2, mau));
      const kotak = {kiri: a, kanan: a + l, atas: dasar - 11, bawah: dasar + 3};
      if (kotak.atas < atas - 8 || kotak.bawah > atas + h - 2) {
        continue;
      }
      const skor =
        ramai(kotak) +
        // Over the points themselves, when it had to be pushed onto them.
        ys.filter(
          (y) => x > a - 6 && x < a + l + 6 && y > kotak.atas - 6 && y < kotak.bawah + 6,
        ).length * 3 +
        namaTampil.filter((n) => tumpang(kotak, n.kotak, 4)).length * 4 +
        tandaKotak.filter((t) => tumpang(kotak, t, 2)).length * 4;
      if (!terbaik || skor < terbaik.skor) {
        terbaik = {x: a, dasar, skor};
      }
    }
    return terbaik ?? {x: Math.max(kiri + 2, x - l / 2), dasar: rendah + 22, skor: 0};
  })();

  // The tooltip flips to the left of the crosshair in the right half.
  const kananKah = hover !== undefined && px(hover) > lebar / 2;

  return (
    <div ref={ref} className={styles.plotFrame}>
      <ul className={styles.legend}>
        {SISI.map((sisi) => (
          <li key={sisi}>
            <i className={styles[sisi]} />
            {nama[sisi]}
          </li>
        ))}
      </ul>
      <svg
        className={clsx(styles.plot, onPilih && styles.plotPilih)}
        width={lebar}
        height={tinggi}
        role="img"
        aria-label={ringkas}
        onPointerDown={(event) => {
          penunjuk.current = event.pointerType;
          if (event.pointerType !== 'mouse') {
            setHover(xDari(event.clientX));
          }
        }}
        onPointerMove={(event) => setHover(xDari(event.clientX))}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') {
            setHover(undefined);
          }
        }}
        onClick={(event) => {
          const x = xDari(event.clientX);
          if (x !== undefined && penunjuk.current === 'mouse') {
            onPilih?.(x);
          }
        }}>
        {yTicks.map((t) => (
          <g key={t}>
            <line
              className={t === 0 ? styles.axis : styles.grid}
              x1={kiri}
              x2={kiri + w}
              y1={py(t)}
              y2={py(t)}
            />
            <text className={styles.tick} x={kiri - 8} y={py(t)} dy="0.32em" textAnchor="end">
              {yTeks(t)}
            </text>
          </g>
        ))}
        {xTicks.map(({t, teks, jangkar}) => (
          <text
            key={t}
            className={styles.tick}
            x={px(t)}
            y={atas + h + 18}
            textAnchor={jangkar}>
            {teks}
          </text>
        ))}
        <text
          className={styles.axisTitle}
          x={kiri + w}
          y={tinggi - 4}
          textAnchor="end">
          {xJudul}
        </text>

        {letakTanda.map((l) => (
          <line
            key={l.tanda.label}
            className={styles.tandaGaris}
            x1={l.x}
            x2={l.x}
            y1={atas - 6 - BARIS * l.baris}
            y2={atas + h}
          />
        ))}
        {/* Over the marks' lines: one that passes a label goes behind it. */}
        {letakTanda.map((l) => (
          <text
            key={l.tanda.label}
            className={styles.tandaTeks}
            x={l.x}
            y={atas - 10 - BARIS * l.baris}
            textAnchor={l.jangkar}>
            {l.label}
          </text>
        ))}

        {SISI.map((sisi) => (
          <path key={sisi} className={clsx(styles.line, styles[`${sisi}Line`])} d={jalur(sisi)} />
        ))}
        {namaTampil.map((n) => (
          <text
            key={n.sisi}
            className={styles.namaGaris}
            x={ujung}
            y={n.dasar}
            textAnchor={diKiri ? 'start' : 'end'}>
            {nama[n.sisi]}
          </text>
        ))}

        {titikTampil && labelTitik && hover === undefined && (
          <g>
            {SISI.map((sisi) => (
              <circle
                key={sisi}
                className={clsx(styles.dot, styles[`${sisi}Dot`])}
                cx={px(titikTampil.x)}
                cy={py(nilai(sisi, titikTampil.x))}
                r={4.5}
              />
            ))}
            <text
              className={styles.pointLabel}
              x={labelTitik.x}
              y={labelTitik.dasar}>
              {titikTampil.label}
            </text>
          </g>
        )}

        {hover !== undefined && (
          <g>
            <line
              className={styles.crosshair}
              x1={px(hover)}
              x2={px(hover)}
              y1={atas}
              y2={atas + h}
            />
            {SISI.map((sisi) => (
              <circle
                key={sisi}
                className={clsx(styles.dot, styles[`${sisi}Dot`])}
                cx={px(hover)}
                cy={py(nilai(sisi, hover))}
                r={4.5}
              />
            ))}
          </g>
        )}
      </svg>

      {hover !== undefined && (
        <div
          className={clsx(styles.tooltip, kananKah && styles.tooltipKiri)}
          // Anchored by the edge it opens away from, so that it is sized by
          // the room on that side and not by what is left on the other.
          style={
            kananKah
              ? {right: lebar - px(hover), top: atas + 8}
              : {left: px(hover), top: atas + 8}
          }
          role="status">
          <p className={styles.tooltipTitle}>{xTeks(hover)}</p>
          {SISI.map((sisi) => (
            <p key={sisi}>
              <i className={clsx(styles.key, styles[sisi])} />
              {nama[sisi]} <b>{yTeks(nilai(sisi, hover))}</b>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
