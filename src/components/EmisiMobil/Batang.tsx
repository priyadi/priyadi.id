import React, {type ReactNode, useRef, useState} from 'react';
import clsx from 'clsx';
import Disclosure from '@site/src/components/Disclosure';
import type {Sisi} from './model';
import styles from './styles.module.css';

export type Baris = {
  kunci: string;
  label: string;
  ice?: number;
  ev?: number;
  /** A total: set apart from the lines that add up to it. */
  total?: boolean;
};

const SISI: readonly Sisi[] = ['ice', 'ev'];

type Props = {
  baris: readonly Baris[];
  /** What each side is called in the legend. */
  nama: Record<Sisi, string>;
  /** The value as printed at the end of a bar. */
  teks: (nilai: number) => string;
  /** One line of the tooltip: more than the label at the bar already says. */
  rinci: (baris: Baris, sisi: Sisi) => ReactNode;
};

/**
 * Horizontal bars, one row per line item, with the two cars side by side.
 * Every bar carries its value; hovering or focusing a row adds detail.
 */
export default function Batang({baris, nama, teks, rinci}: Props): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{kunci: string; x: number; y: number}>();

  const skala = Math.max(
    1e-9,
    ...baris.flatMap((b) => SISI.map((sisi) => b[sisi] ?? 0)),
  );
  const disorot = baris.find((b) => b.kunci === hover?.kunci);

  const taruh = (kunci: string, clientX: number, clientY: number) => {
    const kotak = ref.current?.getBoundingClientRect();
    if (kotak) {
      // Kept inside the chart, so it never runs off a phone's screen.
      const x = Math.min(clientX - kotak.left, Math.max(0, kotak.width - 220));
      setHover({kunci, x, y: clientY - kotak.top});
    }
  };

  return (
    <div ref={ref} className={styles.chart}>
      <ul className={styles.legend}>
        {SISI.map((sisi) => (
          <li key={sisi}>
            <i className={styles[sisi]} />
            {nama[sisi]}
          </li>
        ))}
      </ul>

      <div role="list">
        {baris.map((b) => (
          <div
            key={b.kunci}
            role="listitem"
            tabIndex={0}
            className={clsx(
              styles.row,
              b.total && styles.totalRow,
              b.kunci === hover?.kunci && styles.rowActive,
            )}
            aria-label={`${b.label}: ${SISI.map(
              (sisi) =>
                `${nama[sisi]} ${b[sisi] === undefined ? 'tidak ada' : teks(b[sisi])}`,
            ).join(', ')}`}
            onPointerMove={(event) => taruh(b.kunci, event.clientX, event.clientY)}
            onPointerLeave={() => setHover(undefined)}
            onFocus={(event) => {
              const kotak = event.currentTarget.getBoundingClientRect();
              taruh(b.kunci, kotak.left + kotak.width / 2, kotak.bottom);
            }}
            onBlur={() => setHover(undefined)}>
            <div className={styles.rowLabel}>{b.label}</div>
            <div>
              {SISI.map((sisi) => {
                const nilai = b[sisi];
                return (
                  <div key={sisi} className={styles.barLine}>
                    {nilai !== undefined && nilai > 0 && (
                      <span
                        className={clsx(styles.mark, styles[sisi])}
                        // The widest bar leaves room for its own value label.
                        style={{
                          width: `max(2px, calc((100% - 5.5rem) * ${nilai / skala}))`,
                        }}
                      />
                    )}
                    <span className={styles.value}>
                      {nilai === undefined ? '–' : teks(nilai)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {hover && disorot && (
        <div
          className={styles.tooltip}
          style={{left: hover.x, top: hover.y}}
          role="status">
          <p className={styles.tooltipTitle}>{disorot.label}</p>
          {SISI.map((sisi) => (
            <p key={sisi}>
              <i className={clsx(styles.key, styles[sisi])} />
              {rinci(disorot, sisi)}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** The same numbers as a table, for readers who want or need one. */
export function Tabel({
  kepala,
  baris,
}: {
  kepala: readonly string[];
  baris: readonly (readonly string[])[];
}): ReactNode {
  return (
    <Disclosure className={styles.more} summary="Lihat sebagai tabel">
      <table>
        <thead>
          <tr>
            {kepala.map((sel) => (
              <th key={sel} scope="col">
                {sel}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {baris.map(([nama, ...sel]) => (
            <tr key={nama}>
              <th scope="row">{nama}</th>
              {sel.map((isi, index) => (
                <td key={index}>{isi}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Disclosure>
  );
}
