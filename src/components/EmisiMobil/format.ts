/** A number in Indonesian notation: 1.234,5 */
export function angka(nilai: number, digit = 0): string {
  return nilai.toLocaleString('id-ID', {maximumFractionDigits: digit});
}

/** Rp1.234.567 */
export function rupiah(nilai: number, digit = 0): string {
  return `Rp${angka(nilai, digit)}`;
}

/** Rp1,2 M, Rp240 jt, Rp850 rb: for labels in a chart. */
export function rupiahPendek(nilai: number): string {
  const mutlak = Math.abs(nilai);
  if (mutlak >= 999.5e6) {
    return `Rp${angka(nilai / 1e9, 2)} M`;
  }
  if (mutlak >= 999.5e3) {
    return `Rp${angka(nilai / 1e6, mutlak >= 99.5e6 ? 0 : 1)} jt`;
  }
  if (mutlak >= 1e3) {
    return `Rp${angka(nilai / 1e3, 0)} rb`;
  }
  return `Rp${angka(nilai, 0)}`;
}

/**
 * Rp1,29 miliar, Rp240 juta, Rp60,7 juta, Rp1,65 juta: three significant
 * digits, for running text.
 */
export function rupiahKata(nilai: number): string {
  const mutlak = Math.abs(nilai);
  if (mutlak >= 999.5e6) {
    return `Rp${angka(nilai / 1e9, 2)} miliar`;
  }
  if (mutlak >= 999.5e3) {
    const digit = mutlak >= 99.5e6 ? 0 : mutlak >= 9.95e6 ? 1 : 2;
    return `Rp${angka(nilai / 1e6, digit)} juta`;
  }
  return rupiah(nilai);
}

/** Rp1.444,70: a price with cents keeps both of them. */
export function rupiahSen(nilai: number): string {
  const sen = Number.isInteger(nilai) ? 0 : 2;
  return `Rp${nilai.toLocaleString('id-ID', {
    minimumFractionDigits: sen,
    maximumFractionDigits: 2,
  })}`;
}

/** 215 g */
export function gram(nilai: number): string {
  return `${angka(nilai, nilai < 9.95 ? 1 : 0)} g`;
}

/** 32,4 t */
export function ton(nilai: number): string {
  return `${angka(nilai, nilai < 99.5 ? 1 : 0)} t`;
}

/** 45.000 km */
export function km(nilai: number): string {
  const bulat = nilai >= 10_000 ? Math.round(nilai / 1000) * 1000 : Math.round(nilai / 100) * 100;
  return `${angka(bulat)} km`;
}

/** 44% */
export function persen(bagian: number, digit = 0): string {
  return `${angka(bagian * 100, digit)}%`;
}

/** 6,5 tahun; whole years lose the decimal. */
export function tahun(nilai: number): string {
  return `${angka(nilai, 1)} tahun`;
}

/** Words for a thousand, a million and a billion, as typed after a number. */
const SATUAN: readonly (readonly [RegExp, number])[] = [
  [/(?:ribu|rb|k)$/i, 1e3],
  [/(?:juta|jt)$/i, 1e6],
  [/(?:miliar|milyar|m)$/i, 1e9],
];

/**
 * Reads a number typed the Indonesian way (1.444,70) or the English way
 * (13.5). A lone dot followed by exactly three digits is a thousands
 * separator when the field takes large numbers. Such a field also takes the
 * words prices are said with: "250 juta", "250jt", "1,2 miliar", "15 rb".
 */
export function baca(teks: string, besar: boolean): number | undefined {
  let bersih = teks.trim().replace(/\s|rp/gi, '');
  let kali = 1;
  if (besar) {
    for (const [pola, nilai] of SATUAN) {
      if (pola.test(bersih)) {
        kali = nilai;
        bersih = bersih.replace(pola, '');
        break;
      }
    }
  }
  if (!bersih) {
    return undefined;
  }
  if (bersih.includes(',')) {
    bersih = bersih.replace(/\./g, '').replace(',', '.');
  } else {
    const titik = bersih.split('.');
    const ribuan =
      titik.length > 2 ||
      (titik.length === 2 && titik[1].length === 3 && besar && kali === 1);
    if (ribuan) {
      bersih = titik.join('');
    }
  }
  if (!/^-?\d*\.?\d*$/.test(bersih) || !/\d/.test(bersih)) {
    return undefined;
  }
  const nilai = Number(bersih);
  if (!Number.isFinite(nilai)) {
    return undefined;
  }
  // 2,3 juta is 2.300.000, not 2.299.999,9999999995.
  return kali === 1 ? nilai : Math.round(nilai * kali);
}
