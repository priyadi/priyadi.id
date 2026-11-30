import React, {type ReactNode, useId} from 'react';
import Figure from '@site/src/components/Figure';
import Batang, {type Baris, Tabel} from './Batang';
import {angka, gram, km, persen, rupiah, rupiahKata, rupiahPendek, ton} from './format';
import Garis from './Garis';
import {IsianOffset} from './Kalkulator';
import {
  BATAS,
  NAMA_JENIS,
  NAMA_NABATI,
  type Sisi,
  biayaSampai,
  emisiSampai,
} from './model';
import {ubah, usePerbandingan} from './store';
import styles from './styles.module.css';

function useNama(): Record<Sisi, string> {
  const {isian} = usePerbandingan();
  return {ice: `Mobil ${NAMA_JENIS[isian.jenis].toLowerCase()}`, ev: 'Mobil listrik'};
}

const SUMBER_EMISI = (
  <>
    hitungan sendiri dari isian di atas; faktor emisi bahan bakar dari{' '}
    <a href="https://eur-lex.europa.eu/eli/dir/2018/2001/oj">
      Directive (EU) 2018/2001
    </a>
  </>
);

/** Emissions per km by where they come from. */
export function GambarEmisi(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const nama = useNama();
  const {ice, ev} = hasil.emisi;

  const baris: Baris[] = [
    {kunci: 'buat', label: 'Pembuatan mobil', ice: ice.buat, ev: ev.buat},
    {kunci: 'baterai', label: 'Pembuatan baterai', ev: ev.baterai},
    {kunci: 'fosil', label: 'Bahan bakar fosil', ice: ice.fosil},
    ...(isian.nabati > 0
      ? [
          {
            kunci: 'nabati',
            label: `Bahan bakar nabati (${NAMA_NABATI[isian.jenis]})`,
            ice: ice.nabati,
          },
        ]
      : []),
    {kunci: 'listrik', label: 'Pembangkitan listrik', ev: ev.listrik},
    {kunci: 'total', label: 'Total', ice: ice.total, ev: ev.total, total: true},
  ];
  const teks = (nilai: number) => `${gram(nilai)}/km`;

  return (
    <Figure
      title="Emisi per kilometer, dari pabrik sampai jalan"
      caption={`Gram CO₂e per km, dirata-ratakan selama ${angka(hasil.jarak)} km pemakaian. Emisi bahan bakar dihitung sejak ditambang atau ditanam sampai dibakar.`}
      source={SUMBER_EMISI}
      footer={
        <Tabel
          kepala={['', nama.ice, nama.ev]}
          baris={baris.map((b) => [
            b.label,
            b.ice === undefined ? '–' : teks(b.ice),
            b.ev === undefined ? '–' : teks(b.ev),
          ])}
        />
      }>
      <Batang
        baris={baris}
        nama={nama}
        teks={teks}
        rinci={(b, sisi) => {
          const nilai = b[sisi];
          return nilai === undefined ? (
            <>{nama[sisi]}: tidak ada</>
          ) : (
            <>
              {nama[sisi]}: <b>{ton((nilai * hasil.jarak) / 1e6)}</b> CO₂e selama
              pemakaian
            </>
          );
        }}
      />
    </Figure>
  );
}

/** Emissions added up over the distance driven. */
export function GambarEmisiKumulatif(): ReactNode {
  const {hasil} = usePerbandingan();
  const nama = useNama();
  const impas = hasil.impasEmisiKm;
  const contoh = [0, 0.25, 0.5, 0.75, 1].map((bagian) => bagian * hasil.jarak);

  return (
    <Figure
      title="Emisi kumulatif berdasarkan lama mobil digunakan"
      caption="Ton CO₂e sejak mobil keluar dari pabrik. Garis mulai dari emisi pembuatannya, lalu naik seiring jarak yang ditempuh."
      source="hitungan sendiri dari isian di atas"
      footer={
        <Tabel
          kepala={['Jarak', nama.ice, nama.ev]}
          baris={contoh.map((x) => [
            `${angka(x)} km`,
            ton(emisiSampai(hasil, 'ice', x)),
            ton(emisiSampai(hasil, 'ev', x)),
          ])}
        />
      }>
      <Garis
        xMaks={hasil.jarak}
        nilai={(sisi, x) => emisiSampai(hasil, sisi, x)}
        nama={nama}
        xTeks={(x) => `${angka(Math.round(x / 100) * 100)} km`}
        xTik={(x) => angka(x)}
        yTeks={ton}
        xJudul="Jarak yang sudah ditempuh, km"
        titik={
          impas !== undefined && impas < hasil.jarak
            ? {x: impas, label: `Impas di ${km(impas)}`}
            : undefined
        }
        ringkas={`Emisi kumulatif kedua mobil sampai ${angka(hasil.jarak)} km.`}
      />
    </Figure>
  );
}

const TANDA_LISTRIK = [
  {x: 30, label: 'Surya, air, angin, panas bumi', pendek: 'Energi terbarukan'},
  {x: 490, label: 'Gas'},
  {x: 680, label: 'Rata-rata Indonesia'},
  {x: 820, label: 'Batu bara'},
];

/** How the comparison moves with the carbon intensity of the grid. */
export function GambarListrik(): ReactNode {
  const {hasil} = usePerbandingan();
  const nama = useNama();
  const id = useId();
  const grid = hasil.listrik.grid;
  // Wide enough to show where both cars are equal, with room past it, and
  // the reader's own intensity.
  const impas = Number.isFinite(hasil.impasGrid) ? hasil.impasGrid : 0;
  const xMaks = Math.max(
    1000,
    Math.ceil((impas + 100) / 100) * 100,
    Math.ceil(grid / 100) * 100,
  );
  const tetap = hasil.emisi.ev.buat + hasil.emisi.ev.baterai;
  const nilai = (sisi: Sisi, x: number) =>
    sisi === 'ice' ? hasil.emisi.ice.total : tetap + hasil.kwhPembangkitPerKm * x;

  return (
    <Figure
      title="Emisi per kilometer menurut sumber listriknya"
      caption={
        <>
          Gram CO₂e per km, termasuk pembuatan mobil dan baterai. Geser
          penggeser untuk mengganti intensitas karbon listrik; dengan tetikus,
          grafiknya juga bisa diklik.
        </>
      }
      source={
        <>
          hitungan sendiri; intensitas pembangkit dari{' '}
          <a href="https://www.ipcc.ch/site/assets/uploads/2018/02/ipcc_wg3_ar5_annex-iii.pdf">
            IPCC AR5 WG3, Annex III
          </a>
          , rata-rata Indonesia dari{' '}
          <a href="https://ourworldindata.org/grapher/carbon-intensity-electricity?country=~IDN">
            Ember
          </a>
        </>
      }
      footer={
        <Tabel
          kepala={['Listrik', nama.ice, nama.ev]}
          baris={[...TANDA_LISTRIK, {x: grid, label: 'Isian Anda'}].map(
            (t) => [
              `${t.label} (${angka(t.x)} g/kWh)`,
              `${gram(nilai('ice', t.x))}/km`,
              `${gram(nilai('ev', t.x))}/km`,
            ],
          )}
        />
      }>
      <div className={styles.slider}>
        <div className={styles.sliderHead}>
          <label htmlFor={id}>Intensitas karbon listrik</label>
          <output htmlFor={id}>{angka(grid)} g CO₂e/kWh</output>
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={Math.min(xMaks, BATAS.grid[1])}
          step={10}
          value={grid}
          onChange={(event) => ubah({grid: Number(event.target.value)})}
        />
      </div>
      <Garis
        xMaks={xMaks}
        nilai={nilai}
        nama={nama}
        xTeks={(x) => `${angka(Math.round(x / 10) * 10)} g/kWh`}
        xTik={(x) => angka(x)}
        yTeks={gram}
        xJudul="Intensitas karbon listrik, g CO₂e per kWh"
        tanda={TANDA_LISTRIK}
        titik={{x: grid, label: `Isian Anda: ${gram(hasil.emisi.ev.total)}/km`}}
        onPilih={(x) =>
          ubah({
            grid: Math.min(BATAS.grid[1], Math.max(0, Math.round(x / 10) * 10)),
          })
        }
        ringkas={`Emisi mobil listrik per km naik dari ${gram(nilai('ev', 0))} pada listrik tanpa emisi sampai ${gram(nilai('ev', xMaks))} pada ${angka(xMaks)} g CO₂e per kWh; mobil pembanding tetap ${gram(hasil.emisi.ice.total)}.`}
      />
    </Figure>
  );
}

/** What owning each car costs over the period, by line item. */
export function GambarBiaya(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const nama = useNama();
  const {ice, ev} = hasil.biaya;

  const baris: Baris[] = [
    {
      kunci: 'susut',
      label: 'Pengadaan: harga beli dikurangi harga jual',
      ice: ice.susut,
      ev: ev.susut,
    },
    {
      kunci: 'energi',
      label: 'Bahan bakar atau listrik',
      ice: ice.energi,
      ev: ev.energi,
    },
    {kunci: 'servis', label: 'Servis dan perawatan', ice: ice.servis, ev: ev.servis},
    {kunci: 'pajak', label: 'Pajak tahunan', ice: ice.pajak, ev: ev.pajak},
    {
      kunci: 'asuransi',
      label: 'Asuransi all risk',
      ice: ice.asuransi,
      ev: ev.asuransi,
    },
    {kunci: 'total', label: 'Total', ice: ice.total, ev: ev.total, total: true},
  ];

  return (
    <Figure
      title={`Biaya memiliki mobil selama ${angka(isian.tahun, 1)} tahun`}
      caption={`Rupiah hari ini, untuk ${angka(hasil.jarak)} km. Mobil dianggap dibeli tunai dan dijual lagi di akhir masa pakai.`}
      source="hitungan sendiri dari isian di atas"
      footer={
        <Tabel
          kepala={['', nama.ice, nama.ev]}
          baris={baris.map((b) => [
            b.label,
            rupiahKata(b.ice ?? 0),
            rupiahKata(b.ev ?? 0),
          ])}
        />
      }>
      <Batang
        baris={baris}
        nama={nama}
        teks={rupiahPendek}
        rinci={(b, sisi) => (
          <>
            {nama[sisi]}: <b>{rupiah((b[sisi] ?? 0) / hasil.jarak)}</b> per km
            {!b.total && hasil.biaya[sisi].total > 0 && (
              <>, {persen((b[sisi] ?? 0) / hasil.biaya[sisi].total)} dari total</>
            )}
          </>
        )}
      />
    </Figure>
  );
}

/** The cost of ownership with every tonne emitted offset. */
export function GambarOffset(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const nama = useNama();
  const {ice, ev} = hasil.biaya;
  const tonIce = (hasil.emisi.ice.total * hasil.jarak) / 1e6;
  const tonEv = (hasil.emisi.ev.total * hasil.jarak) / 1e6;

  const baris: Baris[] = [
    {kunci: 'biaya', label: 'Biaya memiliki, tanpa offset', ice: ice.total, ev: ev.total},
    {
      kunci: 'offset',
      label: 'Offset seluruh emisi',
      ice: hasil.offset.ice,
      ev: hasil.offset.ev,
    },
    {
      kunci: 'total',
      label: 'Total dengan offset',
      ice: ice.total + hasil.offset.ice,
      ev: ev.total + hasil.offset.ev,
      total: true,
    },
  ];

  return (
    <Figure
      title={`Biaya memiliki mobil selama ${angka(isian.tahun, 1)} tahun, bila seluruh emisinya di-offset`}
      caption={`Rupiah hari ini. Yang di-offset adalah emisi dari pabrik sampai jalan selama ${angka(hasil.jarak)} km: ${ton(tonIce)} CO₂e untuk ${nama.ice.toLowerCase()} dan ${ton(tonEv)} untuk mobil listrik.`}
      source="hitungan sendiri dari isian di atas"
      footer={
        <Tabel
          kepala={['', nama.ice, nama.ev]}
          baris={baris.map((b) => [
            b.label,
            rupiahKata(b.ice ?? 0),
            rupiahKata(b.ev ?? 0),
          ])}
        />
      }>
      <IsianOffset />
      <Batang
        baris={baris}
        nama={nama}
        teks={rupiahPendek}
        rinci={(b, sisi) => (
          <>
            {nama[sisi]}: <b>{rupiah((b[sisi] ?? 0) / hasil.jarak)}</b> per km
          </>
        )}
      />
    </Figure>
  );
}

/** The cost of ownership if the car is sold in a given year. */
export function GambarBiayaKumulatif(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const nama = useNama();
  const impas = hasil.impasBiaya;
  const tahunTeks = (x: number) => `${angka(x, 1)} tahun`;
  const contoh = Array.from(
    new Set([1, 3, 5, 8, 10, isian.tahun].filter((t) => t <= isian.tahun)),
  ).sort((a, b) => a - b);

  return (
    <Figure
      title="Biaya memiliki mobil, bila dijual pada tahun tertentu"
      caption="Nilai mobil yang hilang ditambah biaya jalan sampai tahun itu. Mobil yang garisnya lebih rendah lebih murah dimiliki sampai saat itu."
      source="hitungan sendiri dari isian di atas"
      footer={
        <Tabel
          kepala={['Dijual setelah', nama.ice, nama.ev]}
          baris={contoh.map((t) => [
            tahunTeks(t),
            rupiahKata(biayaSampai(isian, hasil, 'ice', t)),
            rupiahKata(biayaSampai(isian, hasil, 'ev', t)),
          ])}
        />
      }>
      <Garis
        xMaks={isian.tahun}
        nilai={(sisi, x) => biayaSampai(isian, hasil, sisi, x)}
        nama={nama}
        xTeks={tahunTeks}
        xTik={(x) => angka(x, 1)}
        yTeks={rupiahPendek}
        xJudul="Lama pemakaian, tahun"
        titik={
          impas && impas.tahun < isian.tahun
            ? {x: impas.tahun, label: `Impas di tahun ke-${angka(impas.tahun, 1)}`}
            : undefined
        }
        ringkas={`Biaya kepemilikan kedua mobil dari tahun pertama sampai tahun ke-${angka(isian.tahun, 1)}.`}
      />
    </Figure>
  );
}
