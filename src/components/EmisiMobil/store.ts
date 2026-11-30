/**
 * The reader's numbers, shared by every piece of the article without a
 * wrapping provider, and mirrored in the address bar so that a link opens the
 * same comparison. Only what differs from the defaults goes in the address.
 */
import {useEffect, useMemo, useSyncExternalStore} from 'react';
import {
  AWAL,
  BATAS,
  type Bentuk,
  EMISI_NABATI_AWAL,
  type Hasil,
  type Isian,
  type Jenis,
  KELAS,
  type Kelas,
  type KunciAngka,
  type MobilEv,
  type MobilIce,
  type Sisi,
  bbmOf,
  bentukDari,
  compute,
  jepit,
  kelasDari,
} from './model';

let current = AWAL;
/** The pair of cars last started from: what "Kembalikan" returns to. */
let dasar: Kelas = KELAS.find((k) => k.isian === AWAL)!;
/** The body each car is drawn with: that of the car last picked from a list. */
let bentuk: Record<Sisi, Bentuk> = bentukDari(AWAL);
/** What a preset or a reset has just replaced, for one step back. */
let lama: {isian: Isian; dasar: Kelas; bentuk: Record<Sisi, Bentuk>} | undefined;
const listeners = new Set<() => void>();

function set(next: Isian): void {
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The numbers as they are now, outside a render. */
export function ambil(): Isian {
  return current;
}

export function ubah(perubahan: Partial<Isian>): void {
  // A change made by hand settles what came before it.
  lama = undefined;
  set({...current, ...perubahan});
}

/**
 * Replaces every number with those of a pair of cars. Numbers the reader
 * entered are kept for one step back; an untouched pair is not, since it can
 * be picked again.
 */
function ganti(kelas: Kelas): void {
  lama = kelasDari(current) ? undefined : {isian: current, dasar, bentuk};
  dasar = kelas;
  bentuk = bentukDari(kelas.isian);
  set(kelas.isian);
}

/** Start over from one of the pairs of cars. */
export function pakaiKelas(id: string): void {
  const kelas = KELAS.find((k) => k.id === id);
  if (kelas) {
    ganti(kelas);
  }
}

/** Back to the pair of cars last started from. */
export function kembalikan(): void {
  ganti(dasar);
}

/** Takes back the last replacement of every number. */
export function urungkan(): void {
  if (lama) {
    const sebelum = lama;
    lama = undefined;
    dasar = sebelum.dasar;
    bentuk = sebelum.bentuk;
    set(sebelum.isian);
  }
}

/** A fuel product sets what is in it and what it costs. */
export function pakaiBbm(id: string): void {
  const bbm = bbmOf(id);
  ubah({
    jenis: bbm.jenis,
    nabati: bbm.nabati,
    hargaBbm: bbm.harga,
    ...(bbm.jenis !== current.jenis && {
      emisiNabati: EMISI_NABATI_AWAL[bbm.jenis],
    }),
  });
}

/** Petrol or diesel, with the fuel most cars of that kind are filled with. */
export function pakaiJenis(jenis: Jenis): void {
  if (jenis !== current.jenis) {
    pakaiBbm(jenis === 'bensin' ? 'pertalite' : 'biosolar');
  }
}

export function pakaiMobilIce(mobil: MobilIce): void {
  bentuk = {...bentuk, ice: mobil.bentuk ?? 'hatchback'};
  pakaiBbm(mobil.bbm);
  ubah({kmL: mobil.kmL, hargaIce: mobil.harga});
}

export function pakaiMobilEv(mobil: MobilEv): void {
  bentuk = {...bentuk, ev: mobil.bentuk ?? 'hatchback'};
  ubah({kwh100: mobil.kwh100, baterai: mobil.baterai, hargaEv: mobil.harga});
}

/* ---------------------------------------------------------------------------
 * The address bar
 * ------------------------------------------------------------------------ */

const ANGKA = Object.keys(BATAS) as KunciAngka[];

function dariAlamat(search: string): Isian | undefined {
  const query = new URLSearchParams(search);
  const isian: Isian = {...AWAL};
  let berubah = false;

  const jenis = query.get('jenis');
  if (jenis === 'bensin' || jenis === 'solar') {
    isian.jenis = jenis;
    berubah = true;
  }
  for (const kunci of ANGKA) {
    const teks = query.get(kunci);
    const nilai = teks === null || teks === '' ? NaN : Number(teks);
    if (Number.isFinite(nilai)) {
      isian[kunci] = jepit(kunci, nilai);
      berubah = true;
    }
  }
  return berubah ? isian : undefined;
}

function keAlamat(isian: Isian): string {
  const query = new URLSearchParams(window.location.search);
  for (const kunci of ['jenis', ...ANGKA] as const) {
    if (isian[kunci] === AWAL[kunci]) {
      query.delete(kunci);
    } else {
      query.set(kunci, String(isian[kunci]));
    }
  }
  const search = query.toString();
  return window.location.pathname + (search ? `?${search}` : '');
}

/** The address that opens the comparison as it is now: for sharing. */
export function alamatKini(): string {
  return window.location.origin + keAlamat(current);
}

/**
 * Ties the numbers to the address bar for as long as the calling component
 * is mounted. The address decides them on arrival; after that they decide
 * the address.
 */
export function useAlamat(): void {
  useEffect(() => {
    const isian = dariAlamat(window.location.search);
    if (isian) {
      dasar = kelasDari(isian) ?? dasar;
      bentuk = bentukDari(isian);
      set(isian);
    }

    let timer: number | undefined;
    const unsubscribe = subscribe(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const address = keAlamat(current) + window.location.hash;
        const now =
          window.location.pathname +
          window.location.search +
          window.location.hash;
        if (address !== now) {
          window.history.replaceState(window.history.state, '', address);
        }
      }, 250);
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, []);
}

export type Perbandingan = {
  isian: Isian;
  hasil: Hasil;
  /** The pair of cars the numbers are, if nothing else was changed. */
  kelas: Kelas | undefined;
  /** The pair of cars last started from. */
  dasar: Kelas;
  /** Whether a replacement of every number can be taken back. */
  urung: boolean;
  /** The body each car is drawn with. */
  bentuk: Record<Sisi, Bentuk>;
};

export function usePerbandingan(): Perbandingan {
  const isian = useSyncExternalStore(
    subscribe,
    () => current,
    () => AWAL,
  );
  // The rest of the state only changes together with the numbers.
  return useMemo(
    () => ({
      isian,
      hasil: compute(isian),
      kelas: kelasDari(isian),
      dasar,
      urung: lama !== undefined,
      bentuk,
    }),
    [isian],
  );
}
