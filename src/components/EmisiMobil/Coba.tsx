/**
 * Buttons set into the article's suggestions, so that a reader can try one
 * without scrolling up to the calculator. Each sets one or two numbers of the
 * comparison, and shows as pressed while the numbers are what it sets. Under
 * the group pressed last, a line says what the change did to the cost.
 */
import React, {type MouseEvent, type ReactNode, useId} from 'react';
import {angka, rupiah, rupiahKata} from './format';
import {
  type Isian,
  type KunciAngka,
  NAMA_JENIS,
  TARIF,
  bbmOf,
  jepit,
} from './model';
import {ambil, pakaiBbm, ubah, usePerbandingan} from './store';
import styles from './styles.module.css';

type Pilihan = {nama: string; cocok: boolean; pakai: () => void};

const dekat = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;

/**
 * The group pressed last: the numbers the press left behind, and how far
 * apart the two cars' costs were just before it. It only changes together
 * with the numbers, so every group reads it afresh when they do.
 */
let tekanan: {grup: string; isian?: Isian; sebelum: number; acuan: number} | undefined;

/** "lebih murah Rp60,7 juta": the electric car's cost beside the other's. */
function beda(selisih: number, acuan: number): string {
  if (Math.abs(selisih) < 0.01 * acuan) {
    return 'kurang lebih sama';
  }
  return `${selisih < 0 ? 'lebih murah' : 'lebih mahal'} ${rupiahKata(Math.abs(selisih))}`;
}

function Tombol({
  label,
  pilihan,
}: {
  label: string;
  pilihan: readonly Pilihan[];
}): ReactNode {
  const grup = useId();
  const {isian, hasil} = usePerbandingan();
  const {ice, ev} = hasil.biaya;
  const selisih = ev.total - ice.total;

  const tekan = (event: MouseEvent<HTMLButtonElement>, p: Pilihan) => {
    const tombol = event.currentTarget;
    const letak = tombol.getBoundingClientRect().top;
    tekanan = {grup, sebelum: selisih, acuan: ice.total};
    p.pakai();
    tekanan.isian = ambil();
    // The sentences above grow and shrink with the numbers, and the line
    // below another group goes away: hold the pressed button where it is.
    window.requestAnimationFrame(() => {
      const geser = tombol.getBoundingClientRect().top - letak;
      if (Math.abs(geser) >= 1) {
        window.scrollBy({top: geser, behavior: 'instant'});
      }
    });
  };

  const tampil = tekanan?.grup === grup ? tekanan : undefined;
  const kini = beda(selisih, ice.total);
  // "Before" only holds while nothing else has changed since the press.
  const dulu =
    tampil && tampil.isian === isian
      ? beda(tampil.sebelum, tampil.acuan)
      : undefined;
  const searah =
    tampil !== undefined &&
    Math.sign(tampil.sebelum) === Math.sign(selisih) &&
    dulu !== 'kurang lebih sama' &&
    kini !== 'kurang lebih sama';

  return (
    <>
      <span className={styles.coba} role="group" aria-label={label}>
        <span className={styles.cobaLabel} aria-hidden>
          Coba:
        </span>
        {pilihan.map((p) => (
          <button
            key={p.nama}
            type="button"
            aria-pressed={p.cocok}
            onClick={(event) => tekan(event, p)}>
            {p.nama}
          </button>
        ))}
      </span>
      <span className={styles.cobaHasil} role="status">
        {tampil && (
          <>
            <span>
              <i className={styles.ice} />
              {NAMA_JENIS[isian.jenis]} <b>{rupiahKata(ice.total)}</b>
            </span>
            <span>
              <i className={styles.ev} />
              Listrik <b>{rupiahKata(ev.total)}</b>
            </span>
            <em>
              Selama {angka(isian.tahun, 1)} tahun, mobil listrik {kini}
              {dulu !== undefined &&
                dulu !== kini &&
                (searah && tampil ? (
                  <>, tadinya {rupiahKata(Math.abs(tampil.sebelum))}</>
                ) : (
                  <>, tadinya {dulu}</>
                ))}
              .
            </em>
          </>
        )}
      </span>
    </>
  );
}

/** Fuel products, by id, with a shorter name than in the calculator. */
function Bbm({
  label,
  pilihan,
}: {
  label: string;
  pilihan: readonly (readonly [id: string, nama: string])[];
}): ReactNode {
  const {isian} = usePerbandingan();
  return (
    <Tombol
      label={label}
      pilihan={pilihan.map(([id, nama]) => {
        const bbm = bbmOf(id);
        return {
          nama: `${nama} ${rupiah(bbm.harga)}`,
          cocok:
            isian.jenis === bbm.jenis &&
            dekat(isian.nabati, bbm.nabati) &&
            isian.hargaBbm === bbm.harga,
          pakai: () => pakaiBbm(id),
        };
      })}
    />
  );
}

/** One number of the comparison, set to each of a few values. */
function Nilai({
  label,
  kunci,
  nilai,
  teks,
}: {
  label: string;
  kunci: KunciAngka;
  nilai: readonly number[];
  teks: (nilai: number) => string;
}): ReactNode {
  const {isian} = usePerbandingan();
  return (
    <Tombol
      label={label}
      pilihan={nilai.map((n) => ({
        nama: teks(n),
        cocok: dekat(isian[kunci], n),
        pakai: () => ubah({[kunci]: jepit(kunci, n)}),
      }))}
    />
  );
}

export function CobaPertamax(): ReactNode {
  return (
    <Bbm
      label="Coba bahan bakar"
      pilihan={[
        ['pertalite', 'Pertalite'],
        ['pertamax', 'Pertamax'],
      ]}
    />
  );
}

export function CobaSubsidi(): ReactNode {
  return (
    <Bbm
      label="Coba harga bensin tanpa subsidi"
      pilihan={[
        ['pertalite', 'Pertalite'],
        ['pertalite-asli', 'Keekonomian'],
        ['ph', 'Filipina'],
        ['th', 'Thailand'],
        ['sg', 'Singapura'],
      ]}
    />
  );
}

/** Where the electric car is charged, with the tax that comes with it. */
export function CobaSpklu(): ReactNode {
  const {isian} = usePerbandingan();
  const pilihan: readonly (readonly [id: string, nama: string])[] = [
    ['rumah-kecil', 'Rumah 1.300–2.200 VA'],
    ['rumah', 'Rumah 3.500–5.500 VA'],
    ['wall-charger', 'Wall charger 7.700 VA'],
    ['spklu', 'SPKLU'],
    ['spklu-cepat', 'SPKLU cepat'],
  ];
  return (
    <Tombol
      label="Coba tempat mengisi daya"
      pilihan={pilihan.map(([id, nama]) => {
        const tarif = TARIF.find((t) => t.id === id)!;
        return {
          nama,
          cocok:
            dekat(isian.tarif, tarif.nilai) &&
            dekat(isian.pajakListrik, tarif.pajak),
          pakai: () => ubah({tarif: tarif.nilai, pajakListrik: tarif.pajak}),
        };
      })}
    />
  );
}

export function CobaPajakListrik(): ReactNode {
  return (
    <Nilai
      label="Coba pajak atas tagihan listrik"
      kunci="pajakListrik"
      nilai={[2.4, 3, 6, 10, 18]}
      teks={(n) => `${angka(n, 1)}%`}
    />
  );
}

export function CobaSusutEv(): ReactNode {
  return (
    <Nilai
      label="Coba penyusutan mobil listrik"
      kunci="susutEv"
      nilai={[10, 15, 20, 25]}
      teks={(n) => `${angka(n)}% setahun`}
    />
  );
}

export function CobaJarak(): ReactNode {
  return (
    <Nilai
      label="Coba jarak tempuh setahun"
      kunci="kmTahun"
      nilai={[5_000, 10_000, 15_000, 25_000, 40_000]}
      teks={(n) => `${angka(n)} km`}
    />
  );
}
