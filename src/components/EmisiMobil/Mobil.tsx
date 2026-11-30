import React, {type ReactNode} from 'react';
import type {Bentuk, Sisi} from './model';
import styles from './styles.module.css';

/**
 * The bodies, all on the same wheels and with the same nose, so that the
 * exhaust, the filler cap, the charging port and its cable stay where they
 * are whichever is drawn. `garis` holds the pillars and seams.
 */
const BADAN: Record<Bentuk, {badan: string; kaca: string; garis: string}> = {
  // Two boxes: the roof falls to a short tail.
  hatchback: {
    badan:
      'M12 62V46q0-4 3-6l29-21q4-3 12-3h84q10 0 18 6l24 18 32 6q12 2 12 12v4h-30a16 16 0 0 0-32 0H74a16 16 0 0 0-32 0z',
    kaca: 'M58 22h54v16H36zM118 22h24q6 0 11 4l17 12h-52z',
    garis: 'M115 38v22M84 22v16M36 38h134',
  },
  // Three boxes: a boot behind the cabin.
  sedan: {
    badan:
      'M12 62V50q0-6 8-8l32-4 22-18q4-4 12-4h54q10 0 18 6l24 18 32 6q12 2 12 12v4h-30a16 16 0 0 0-32 0H74a16 16 0 0 0-32 0z',
    kaca: 'M82 22h30v16H62zM118 22h24q6 0 11 4l17 12h-52z',
    garis: 'M115 38v22M62 38h108',
  },
  // Tall and long-roofed, with three rows of windows.
  mpv: {
    badan:
      'M12 62V22q0-10 10-10h124q9 0 15 7l19 21 34 7q12 2 12 12v3h-30a16 16 0 0 0-32 0H74a16 16 0 0 0-32 0z',
    kaca: 'M24 18h44v20H24zM74 18h38v20H74zM118 18h26q6 0 10 5l14 15h-50z',
    garis: 'M115 38v22M71 38v22M24 38h146',
  },
  // A box with a cab: panels where the rear windows would be.
  van: {
    badan:
      'M12 62V18q0-8 8-8h136q7 0 11 7l15 23 32 7q12 2 12 12v3h-30a16 16 0 0 0-32 0H74a16 16 0 0 0-32 0z',
    kaca: 'M124 17h28q5 0 8 5l11 16h-47z',
    garis: 'M118 17v43M66 17v43M118 38h53',
  },
};

/**
 * A small side view of the car a group of fields describes: the same wheels
 * for both, told apart by an exhaust and a filler cap, or a plug and a cable.
 */
export default function Mobil({
  sisi,
  bentuk = 'hatchback',
}: {
  sisi: Sisi;
  bentuk?: Bentuk;
}): ReactNode {
  const {badan, kaca, garis} = BADAN[bentuk];
  return (
    <svg
      className={styles.mobil}
      viewBox="-34 4 284 80"
      aria-hidden="true"
      focusable="false">
      <line className={styles.mobilTanah} x1={-34} x2={250} y1={76} y2={76} />
      <path className={styles.mobilBadan} d={badan} />
      <path className={styles.mobilKaca} d={kaca} />
      <path className={styles.mobilGaris} d={garis} />
      {[58, 180].map((x) => (
        <g key={x}>
          <circle className={styles.mobilRoda} cx={x} cy={62} r={12} />
          <circle className={styles.mobilGaris} cx={x} cy={62} r={4.5} />
        </g>
      ))}
      {sisi === 'ice' ? (
        <g className={styles[sisi]}>
          <path className={styles.mobilTanda} d="M12 59H3" />
          <circle className={styles.mobilTanda} cx={36} cy={48} r={3.5} />
          <circle className={styles.mobilAsap} cx={-5} cy={55} r={4} />
          <circle className={styles.mobilAsap} cx={-15} cy={47} r={6} />
          <circle className={styles.mobilAsap} cx={-25} cy={36} r={8} />
        </g>
      ) : (
        <g className={styles[sisi]}>
          <rect
            className={styles.mobilTanda}
            x={194}
            y={50}
            width={8}
            height={7}
            rx={1.5}
          />
          <path
            className={styles.mobilTanda}
            d="M202 53.5h8q8 0 8 8v2q0 8 8 8t8-8V48"
          />
          <rect
            className={styles.mobilTanda}
            x={226}
            y={24}
            width={16}
            height={24}
            rx={2}
          />
          <path className={styles.mobilTanda} d="M234 48v28" />
          <path
            className={styles.mobilIsi}
            d="M106 42l-9 12h7l-3 10 11-14h-7z"
          />
        </g>
      )}
    </svg>
  );
}
