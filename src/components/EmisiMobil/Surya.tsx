import React, {type ReactNode, useId, useRef} from 'react';
import Figure from '@site/src/components/Figure';
import {useWidth} from '@site/src/components/OrbitalDatacenter/useWidth';
import {Tabel} from './Batang';
import {IsianSurya} from './Kalkulator';
import {angka, gram, persen, rupiah, rupiahKata} from './format';
import {
  BATAS,
  MOBIL_M,
  NAMA_JENIS,
  PANEL_KWP,
  SURYA_G_PER_KWH,
  surya,
} from './model';
import {ubah, usePerbandingan} from './store';
import styles from './styles.module.css';

/** Sides of a panel, long over short. */
const RASIO = 2;

/**
 * The panels the car needs, drawn from above at the same scale as the car.
 */
function Denah({panel, luasPanel}: {panel: number; luasPanel: number}): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const lebar = useWidth(ref, 640);

  const pendek = Math.sqrt(luasPanel / RASIO);
  const panjang = pendek * RASIO;
  // About as wide as it is deep, and never deeper than it is wide.
  const kolom = Math.max(1, Math.min(panel, Math.ceil(Math.sqrt(panel * RASIO))));
  const baris = Math.ceil(panel / kolom);

  const sela = 1.2;
  const mLebar = MOBIL_M.panjang + sela + kolom * pendek;
  const mTinggi = Math.max(MOBIL_M.lebar, baris * panjang);
  // Nothing to draw into before the frame has a width.
  const skala = Math.min(46, Math.max(0, lebar - 2) / mLebar);
  const atas = 4;
  const bawah = 26;
  const tinggi = mTinggi * skala + atas + bawah;
  const dasar = atas + mTinggi * skala;

  const mobil = {
    x: 1,
    y: dasar - MOBIL_M.lebar * skala,
    w: MOBIL_M.panjang * skala,
    h: MOBIL_M.lebar * skala,
  };
  const x0 = 1 + (MOBIL_M.panjang + sela) * skala;
  const celah = Math.min(2, skala * 0.05);

  if (skala <= 0) {
    return <div ref={ref} className={styles.denah} />;
  }

  return (
    <div ref={ref} className={styles.denah}>
      <svg
        width={lebar}
        height={tinggi}
        role="img"
        aria-label={`${angka(panel)} panel surya di samping mobil berukuran ${angka(MOBIL_M.panjang)} kali ${angka(MOBIL_M.lebar, 1)} meter, dengan skala yang sama.`}>
        <rect
          className={styles.denahMobil}
          x={mobil.x}
          y={mobil.y}
          width={mobil.w}
          height={mobil.h}
          rx={mobil.h * 0.28}
        />
        <rect
          className={styles.denahKaca}
          x={mobil.x + mobil.w * 0.24}
          y={mobil.y + mobil.h * 0.14}
          width={mobil.w * 0.46}
          height={mobil.h * 0.72}
          rx={mobil.h * 0.12}
        />
        <text className={styles.tick} x={mobil.x} y={dasar + 18}>
          Mobil, {angka(MOBIL_M.panjang)} × {angka(MOBIL_M.lebar, 1)} m
        </text>
        {Array.from({length: panel}, (_, i) => {
          const k = i % kolom;
          const b = Math.floor(i / kolom);
          return (
            <rect
              key={i}
              className={styles.denahPanel}
              x={x0 + k * pendek * skala + celah / 2}
              y={dasar - (b + 1) * panjang * skala + celah / 2}
              width={pendek * skala - celah}
              height={panjang * skala - celah}
              rx={1.5}
            />
          );
        })}
        <text className={styles.tick} x={x0} y={dasar + 18}>
          {angka(panel)} panel {angka(PANEL_KWP * 1000)} Wp
        </text>
      </svg>
    </div>
  );
}

/** How much roof it takes to run the electric car on its own solar panels. */
export function GambarSurya(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const id = useId();
  const s = surya(isian, hasil);
  const luasPanel = PANEL_KWP * isian.luasSurya;

  const butir: readonly [string, string][] = [
    ['Listrik untuk mobil', `${angka(s.kwhTahun)} kWh/tahun`],
    ['Kapasitas PLTS', `${angka(s.kwp, 2)} kWp`],
    ['Luas atap', `${angka(s.luas, 1)} m²`],
    ['Biaya pasang', rupiahKata(s.biaya)],
  ];

  return (
    <Figure
      title="PLTS atap yang mencukupi listrik mobil selama setahun"
      caption={
        <>
          Tampak atas, dengan skala yang sama. Panel {angka(PANEL_KWP * 1000)}{' '}
          Wp, masing-masing memakan {angka(luasPanel, 1)} m² atap; jumlahnya
          dibulatkan ke atas.
        </>
      }
      source={
        <>
          hitungan sendiri; hasil PLTS dari{' '}
          <a href="https://globalsolaratlas.info/map?c=-6.2,106.8,9&s=-6.2,106.8&m=site">
            Global Solar Atlas
          </a>
        </>
      }
      footer={
        <>
          <IsianSurya />
          <Tabel
            kepala={['', 'Nilai']}
            baris={[
              ...butir,
              ['Jumlah panel', `${angka(s.panel)} panel ${angka(PANEL_KWP * 1000)} Wp`],
              ['Listrik PLN yang digantikan', `${rupiahKata(s.hematTahun)} setahun`],
            ]}
          />
        </>
      }>
      <div className={styles.slider}>
        <div className={styles.sliderHead}>
          <label htmlFor={id}>Hasil PLTS atap</label>
          <output htmlFor={id}>
            {angka(isian.hasilSurya, 1)} kWh per kWp sehari
          </output>
        </div>
        <input
          id={id}
          type="range"
          min={2.5}
          max={5.5}
          step={0.1}
          value={Math.min(5.5, Math.max(2.5, isian.hasilSurya))}
          onChange={(event) =>
            ubah({
              hasilSurya: Math.min(
                BATAS.hasilSurya[1],
                Math.max(BATAS.hasilSurya[0], Number(event.target.value)),
              ),
            })
          }
        />
      </div>
      <dl className={styles.butir}>
        {butir.map(([nama, nilai]) => (
          <div key={nama}>
            <dt>{nama}</dt>
            <dd>{nilai}</dd>
          </div>
        ))}
      </dl>
      <Denah panel={s.panel} luasPanel={luasPanel} />
    </Figure>
  );
}

const B = ({children}: {children: ReactNode}) => <strong>{children}</strong>;

/** The size of the solar roof, in a sentence. */
export function RingkasanSurya(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const s = surya(isian, hasil);
  const luasMobil = MOBIL_M.panjang * MOBIL_M.lebar;

  return (
    <p>
      Untuk menempuh {angka(isian.kmTahun)} km setahun, mobil listrik ini
      menarik <B>{angka(s.kwhTahun)} kWh</B> dari meteran, atau{' '}
      {angka(s.kwhTahun / 365, 1)} kWh sehari. Satu kWp panel menghasilkan
      sekitar {angka(isian.hasilSurya * 365)} kWh setahun, sehingga yang
      dibutuhkan adalah <B>{angka(s.kwp, 2)} kWp</B>: {angka(s.panel)} panel,
      di atap seluas <B>{angka(s.luas, 1)} m²</B>. Itu{' '}
      {s.luas < luasMobil * 0.9
        ? 'lebih kecil daripada'
        : s.luas > luasMobil * 1.1
          ? `${angka(s.luas / luasMobil, 1)} kali`
          : 'kira-kira sama dengan'}{' '}
      luas tapak mobilnya sendiri.
    </p>
  );
}

/** What the solar roof does to the emissions and what it costs. */
export function AkibatSurya(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const s = surya(isian, hasil);
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();
  const ice = hasil.emisi.ice.total;
  const balik = s.hematTahun > 0 ? s.biaya / s.hematTahun : undefined;

  return (
    <p>
      Dengan listrik dari atap sendiri, emisi mobil listrik turun dari{' '}
      {gram(hasil.emisi.ev.total)} menjadi <B>{gram(s.emisi)}</B> per km,{' '}
      {s.emisi < ice ? (
        <>
          <B>{persen(1 - s.emisi / ice)} lebih rendah</B> daripada mobil {jenis}
        </>
      ) : (
        <>masih di atas mobil {jenis}</>
      )}
      . Hampir semuanya adalah emisi pembuatan mobil dan baterainya; panelnya
      sendiri dihitung {SURYA_G_PER_KWH} gram per kWh, dari pembuatannya.
      Memasangnya kira-kira <B>{rupiahKata(s.biaya)}</B>
      {balik === undefined ? (
        '.'
      ) : (
        <>
          , dan listrik PLN yang digantikannya bernilai{' '}
          {rupiahKata(s.hematTahun)} setahun ({rupiah(hasil.listrik.tarif * (1 + hasil.listrik.pajak / 100))}{' '}
          per kWh), jadi modalnya kembali dalam{' '}
          <B>{angka(balik, 1)} tahun</B> bila seluruh listriknya terpakai.
        </>
      )}
    </p>
  );
}
