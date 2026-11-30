/**
 * The generator post: the electric car charged from a generator that burns
 * the combustion car's own fuel, for each generator in `GENSET`.
 */
import React, {type ReactNode} from 'react';
import {angka, gram, persen, rupiah} from './format';
import {AWAL, GENSET, KELAS, NAMA_JENIS, compute, listrik} from './model';
import {usePerbandingan} from './store';
import styles from './styles.module.css';

/** The comparison as it comes out with each generator. */
function useGenset() {
  const {isian, hasil, kelas} = usePerbandingan();
  const baris = GENSET.map((g) => ({
    ...g,
    listrik: listrik(isian, g.nilai),
    hasil: compute(isian, g.nilai),
  }));
  return {
    isian,
    ice: hasil.emisi.ice.total,
    jaringan: hasil,
    baris,
    pembuka: !kelas
      ? 'Dengan isian Anda'
      : kelas.isian === AWAL
        ? 'Dengan angka awal'
        : `Dengan pilihan ${kelas.nama.toLowerCase()}`,
  };
}

function banding(ev: number, ice: number): string {
  const selisih = ev / ice - 1;
  if (Math.abs(selisih) < 0.005) {
    return 'setara';
  }
  return `${persen(Math.abs(selisih))} ${selisih < 0 ? 'lebih rendah' : 'lebih tinggi'}`;
}

/** +65%, −9%: more or less than the combustion car, in a narrow cell. */
function tanda(ev: number, ice: number): string {
  const selisih = ev / ice - 1;
  if (Math.abs(selisih) < 0.005) {
    return '0%';
  }
  return `${selisih < 0 ? '−' : '+'}${persen(Math.abs(selisih))}`;
}

/** Each generator against the grid, for the cars in the comparison. */
export function TabelGenset(): ReactNode {
  const {isian, ice, jaringan, baris, pembuka} = useGenset();
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();

  return (
    <div className={styles.genset}>
      <table>
        <thead>
          <tr>
            <th scope="col">Sumber listrik</th>
            <th scope="col">Efisiensi</th>
            <th scope="col">g CO₂e per kWh</th>
            <th scope="col">Harga per kWh</th>
            <th scope="col">Emisi mobil listrik per km</th>
            <th scope="col">Dibanding mobil {jenis}</th>
          </tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b.nama}>
              <th scope="row">{b.nama}</th>
              <td>{angka(b.nilai)}%</td>
              <td>{angka(b.listrik.grid)}</td>
              <td>{rupiah(b.listrik.tarif)}</td>
              <td>{gram(b.hasil.emisi.ev.total)}</td>
              <td>{banding(b.hasil.emisi.ev.total, ice)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Listrik PLN</th>
            <td>–</td>
            <td>{angka(jaringan.listrik.grid)}</td>
            <td>
              {rupiah(jaringan.listrik.tarif * (1 + jaringan.listrik.pajak / 100))}
            </td>
            <td>{gram(jaringan.emisi.ev.total)}</td>
            <td>{banding(jaringan.emisi.ev.total, ice)}</td>
          </tr>
        </tbody>
      </table>
      <p className={styles.note}>
        {pembuka}: mobil {jenis} {angka(isian.kmL, 1)} km per liter, yang
        melepas {gram(ice)} CO₂e per km, dan mobil listrik{' '}
        {angka(isian.kwh100, 1)} kWh per 100 km, selama{' '}
        {angka(isian.kmTahun * isian.tahun)} km. Emisi per km sudah termasuk
        pembuatan mobil dan baterainya. Harga listrik generator dihitung dari
        harga bahan bakarnya, {rupiah(isian.hargaBbm)} per liter, tanpa harga
        generatornya.
      </p>
    </div>
  );
}

/**
 * Every pair of cars in `KELAS`, as listed, against each generator and the
 * grid: how much more or less the electric car emits per km.
 */
export function TabelGensetKelas(): ReactNode {
  return (
    <div className={styles.genset}>
      <table>
        <thead>
          <tr>
            <th scope="col">Pasangan mobil</th>
            {GENSET.map((g) => (
              <th key={g.nama} scope="col">
                {g.nama}
              </th>
            ))}
            <th scope="col">Listrik PLN rata-rata</th>
          </tr>
        </thead>
        <tbody>
          {KELAS.map((k) => {
            const ice = compute(k.isian).emisi.ice.total;
            return (
              <tr key={k.id}>
                <th scope="row">
                  {k.nama}
                  <br />
                  <span className={styles.gensetPasang}>{k.pasang}</span>
                </th>
                {GENSET.map((g) => (
                  <td key={g.nama}>
                    {tanda(
                      compute(k.isian, g.nilai).emisi.ev.total,
                      ice,
                    )}
                  </td>
                ))}
                <td>{tanda(compute(k.isian).emisi.ev.total, ice)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={styles.note}>
        Emisi mobil listrik per km dibanding mobil BBM pasangannya, termasuk
        pembuatan keduanya. Tanda minus berarti mobil listrik lebih bersih. Generatornya membakar bahan bakar mobil BBM
        pasangannya. Listrik PLN rata-rata {angka(AWAL.grid)} g CO₂e per kWh.
      </p>
    </div>
  );
}
