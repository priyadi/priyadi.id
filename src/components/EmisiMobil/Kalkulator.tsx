import clsx from 'clsx';
import React, {
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import Disclosure from '@site/src/components/Disclosure';
import {
  angka,
  baca,
  gram,
  persen,
  rupiah,
  rupiahKata,
  rupiahSen,
} from './format';
import {
  BATAS,
  BBM,
  CAMPURAN,
  EMISI_NABATI,
  FOSIL_G_PER_MJ,
  HARGA_KARBON,
  KELAS,
  type Isian,
  type KunciAngka,
  MOBIL_EV,
  MOBIL_ICE,
  NAMA_JENIS,
  NAMA_NABATI,
  SUMBER_LISTRIK,
  SWDKLLJ,
  TARIF,
  hargaJual,
  jepit,
  pajakTahunan,
  premi,
  tarifPremi,
} from './model';
import {
  kembalikan,
  pakaiKelas,
  pakaiBbm,
  pakaiJenis,
  pakaiMobilEv,
  pakaiMobilIce,
  ubah,
  urungkan,
  useAlamat,
  usePerbandingan,
} from './store';
import Mobil from './Mobil';
import styles from './styles.module.css';

/* ---------------------------------------------------------------------------
 * Inputs
 * ------------------------------------------------------------------------ */

type Pilihan = {
  nama: string;
  cocok: boolean;
  pakai: () => void;
  /** The heading it is listed under, if the list has headings. */
  grup?: string;
};

const SENDIRI = 'sendiri';

/** A car as listed in its preset: name and price. */
function namaMobil(mobil: {nama: string; harga: number}): string {
  return `${mobil.nama} (${rupiahKata(mobil.harga)})`;
}

/** A list of presets. Shows "Isian sendiri" when the numbers match none. */
function Preset({
  label,
  pilihan,
}: {
  label: string;
  pilihan: readonly Pilihan[];
}): ReactNode {
  const terpilih = pilihan.findIndex((p) => p.cocok);
  const grup = Array.from(new Set(pilihan.map((p) => p.grup ?? '')));
  const opsi = (p: Pilihan, index: number) => (
    <option key={p.nama} value={index}>
      {p.nama}
    </option>
  );
  return (
    <select
      className={styles.preset}
      aria-label={label}
      value={terpilih < 0 ? SENDIRI : terpilih}
      onChange={(event) => pilihan[Number(event.target.value)]?.pakai()}>
      {terpilih < 0 && <option value={SENDIRI}>Isian sendiri</option>}
      {grup.length > 1
        ? grup.map((g) => (
            <optgroup key={g} label={g}>
              {pilihan.map((p, index) => p.grup === g && opsi(p, index))}
            </optgroup>
          ))
        : pilihan.map(opsi)}
    </select>
  );
}

type AngkaProps = {
  label: string;
  nilai: number;
  onChange: (nilai: number) => void;
  /** Bounds for what may be typed. */
  batas: readonly [number, number];
  /** Decimals shown when the field is not being edited. */
  digit?: number;
  awalan?: string;
  satuan?: ReactNode;
  catatan?: ReactNode;
  /** Said in place of the note while the value looks like a slip. */
  peringatan?: ReactNode;
  preset?: readonly Pilihan[];
  /** Controls set beside the label, such as a choice of unit. */
  samping?: ReactNode;
};

/** What became of the last thing typed, when it could not be taken as is. */
type Pesan =
  | {jenis: 'takTerbaca'; teks: string; nilai: number}
  | {jenis: 'jepit'; nilai: number};

const sama = (a: number, b: number): boolean =>
  Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));

/** The mark in front of a message that asks for attention. */
function Tanda(): ReactNode {
  return (
    <svg
      className={styles.teguranTanda}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <circle cx="12" cy="12" r="9.25" />
      <path d="M12 7.5v5.25M12 16.25v.25" />
    </svg>
  );
}

/**
 * A number typed freely, with or without a list of presets above it. While
 * the field has the focus it shows what was typed; otherwise the value in
 * Indonesian notation. What cannot be read, or lies outside the bounds, is
 * settled when the field is left, and the note below says what was done.
 */
function Angka({
  label,
  nilai,
  onChange,
  batas,
  digit = 0,
  awalan,
  satuan,
  catatan,
  peringatan,
  preset,
  samping,
}: AngkaProps): ReactNode {
  const id = useId();
  const catatanId = useId();
  const [ketikan, setKetikan] = useState<string>();
  const [pesan, setPesan] = useState<Pesan>();
  const besar = batas[1] >= 1000;

  const terbaca = ketikan === undefined ? undefined : baca(ketikan, besar);
  const salah =
    ketikan !== undefined &&
    ketikan.trim() !== '' &&
    (terbaca === undefined || terbaca < batas[0] || terbaca > batas[1]);

  const tulis = (n: number): string =>
    awalan === 'Rp' && Math.abs(n) >= 999.5e3
      ? rupiahKata(n)
      : `${awalan ?? ''}${angka(n, digit)}`;

  // A message is about the value it left behind: stale once that changes.
  const kabar = pesan && sama(pesan.nilai, nilai) ? pesan : undefined;
  const teguran: ReactNode =
    kabar?.jenis === 'takTerbaca' ? (
      <>
        “{kabar.teks}” tidak terbaca sebagai angka. Isian tetap {tulis(nilai)}.
      </>
    ) : kabar?.jenis === 'jepit' ? (
      <>
        Di luar rentang {tulis(batas[0])} sampai {tulis(batas[1])}, jadi diisi{' '}
        {tulis(nilai)}.
      </>
    ) : ketikan === undefined ? (
      peringatan
    ) : undefined;

  return (
    <div className={styles.field}>
      <div className={styles.fieldHead}>
        <label htmlFor={id}>{label}</label>
        {samping}
      </div>
      {preset && <Preset label={`${label}: pilihan`} pilihan={preset} />}
      <div className={styles.angka}>
        {awalan && <span>{awalan}</span>}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={salah || undefined}
          aria-describedby={teguran || catatan ? catatanId : undefined}
          value={ketikan ?? angka(nilai, digit)}
          onFocus={(event) => {
            setKetikan(angka(nilai, digit));
            event.target.select();
          }}
          onChange={(event) => {
            setKetikan(event.target.value);
            setPesan(undefined);
            const baru = baca(event.target.value, besar);
            if (baru !== undefined && baru >= batas[0] && baru <= batas[1]) {
              onChange(baru);
            }
          }}
          onBlur={() => {
            if (ketikan !== undefined) {
              const teks = ketikan.trim();
              if (terbaca === undefined) {
                if (teks) {
                  setPesan({
                    jenis: 'takTerbaca',
                    teks: teks.length > 24 ? `${teks.slice(0, 24)}…` : teks,
                    nilai,
                  });
                }
              } else {
                const jadi = Math.min(batas[1], Math.max(batas[0], terbaca));
                onChange(jadi);
                if (jadi !== terbaca) {
                  setPesan({jenis: 'jepit', nilai: jadi});
                }
              }
            }
            setKetikan(undefined);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }
          }}
        />
        {satuan && <span>{satuan}</span>}
      </div>
      {teguran ? (
        <p
          id={catatanId}
          className={clsx(styles.note, styles.teguran)}
          role="alert">
          <Tanda />
          <span>{teguran}</span>
        </p>
      ) : (
        catatan && (
          <p id={catatanId} className={styles.note}>
            {catatan}
          </p>
        )
      )}
    </div>
  );
}

/** A field bound to one number of the model. */
function Isi({
  kunci,
  isian,
  ...props
}: {kunci: KunciAngka; isian: Isian} & Omit<
  AngkaProps,
  'nilai' | 'onChange' | 'batas'
>): ReactNode {
  return (
    <Angka
      nilai={isian[kunci]}
      batas={BATAS[kunci]}
      onChange={(nilai) => ubah({[kunci]: jepit(kunci, nilai)})}
      {...props}
    />
  );
}

/** One of two choices, as a pair of buttons. */
function Dua<T extends string>({
  label,
  nilai,
  pilihan,
  onChange,
}: {
  label: string;
  nilai: T;
  pilihan: readonly {nilai: T; nama: string}[];
  onChange: (nilai: T) => void;
}): ReactNode {
  return (
    <span className={styles.seg} role="group" aria-label={label}>
      {pilihan.map((p) => (
        <button
          key={p.nilai}
          type="button"
          aria-pressed={p.nilai === nilai}
          onClick={() => onChange(p.nilai)}>
          {p.nama}
        </button>
      ))}
    </span>
  );
}

/** A titled part of a group: the car itself, or what it runs on. */
function Bagian({
  judul,
  children,
}: {
  judul: string;
  children: ReactNode;
}): ReactNode {
  const id = useId();
  return (
    <div className={styles.bagian} role="group" aria-labelledby={id}>
      <p id={id} className={styles.bagianJudul}>
        {judul}
      </p>
      {children}
    </div>
  );
}

const dekat = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;

/* ---------------------------------------------------------------------------
 * The readout
 * ------------------------------------------------------------------------ */

/** "25% lebih rendah", comparing the electric car with the other one. */
function banding(
  ev: number,
  ice: number,
  kurang: string,
  lebih: string,
): string {
  if (ice <= 0) {
    return '';
  }
  const selisih = ev / ice - 1;
  if (Math.abs(selisih) < 0.005) {
    return 'sama';
  }
  return `${persen(Math.abs(selisih))} ${selisih < 0 ? kurang : lebih}`;
}

/**
 * True once the element has scrolled above the window, for as long as the
 * article is being read. (As in the scenario bar of the orbital datacenter
 * article: sticky positioning would hold the readout only inside the
 * calculator.)
 */
function useSemat(ref: RefObject<HTMLElement | null>): boolean {
  const [semat, setSemat] = useState(false);

  useEffect(() => {
    const elemen = ref.current;
    const artikel = elemen?.closest('article');
    if (!elemen || !artikel) {
      return undefined;
    }

    let frame = 0;
    const ukur = () => {
      frame = 0;
      setSemat(
        elemen.getBoundingClientRect().top < 0 &&
          artikel.getBoundingClientRect().bottom > 160,
      );
    };
    const jadwal = () => {
      frame ||= window.requestAnimationFrame(ukur);
    };

    ukur();
    window.addEventListener('scroll', jadwal, {passive: true});
    window.addEventListener('resize', jadwal);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', jadwal);
      window.removeEventListener('resize', jadwal);
    };
  }, [ref]);

  return semat;
}

/**
 * The two answers. They stay at the top of the window from the calculator
 * to the end of the article, so the effect of any change is always in view,
 * and while they are held there they lead back to the calculator's head.
 */
function Hasil({alat}: {alat: string}): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const slot = useRef<HTMLDivElement>(null);
  const semat = useSemat(slot);
  const [tinggi, setTinggi] = useState<number>();
  const nama = NAMA_JENIS[isian.jenis];
  const biayaKm = {
    ice: hasil.biaya.ice.total / hasil.jarak,
    ev: hasil.biaya.ev.total / hasil.jarak,
  };

  // The slot keeps the readout's place in the calculator while it is held
  // at the top, and anything scrolled to stops below it.
  useEffect(() => {
    const batang = slot.current?.firstElementChild;
    if (!batang) {
      return undefined;
    }
    const kini = batang.getBoundingClientRect().height;
    if (!semat) {
      setTinggi(kini);
      return undefined;
    }
    const akar = document.documentElement;
    akar.style.scrollPaddingTop = `${Math.ceil(kini) + 12}px`;
    return () => {
      akar.style.scrollPaddingTop = '';
    };
  }, [semat, isian.jenis]);

  const baris = (
    label: string,
    ice: string,
    ev: string,
    selisih: string,
  ): ReactNode => (
    <p className={styles.hasilBaris}>
      <span className={styles.hasilLabel}>{label}</span>
      <span className={styles.hasilNilai}>
        <i className={styles.ice} />
        <span className={styles.hasilNama}>{nama} </span>
        <b>{ice}</b>
      </span>
      <span className={styles.hasilNilai}>
        <i className={styles.ev} />
        <span className={styles.hasilNama}>Listrik </span>
        <b>{ev}</b>
      </span>
      <em>{selisih}</em>
    </p>
  );

  return (
    <div
      ref={slot}
      className={styles.hasilSlot}
      style={semat ? {height: tinggi} : undefined}>
      <div
        className={clsx(styles.hasil, semat && styles.hasilSemat)}
        role="group"
        aria-label="Hasil perbandingan">
        <div className={styles.hasilDalam}>
          <div className={styles.hasilIsi} aria-live="polite">
            {/* On a narrow screen the cars are named once, above their
                columns; the names in the rows are then left to be read out. */}
            <p className={styles.hasilKepala} aria-hidden="true">
              <span>
                <i className={styles.ice} />
                {nama}
              </span>
              <span>
                <i className={styles.ev} />
                Listrik
              </span>
            </p>
            {baris(
              'Emisi per km',
              gram(hasil.emisi.ice.total),
              gram(hasil.emisi.ev.total),
              banding(
                hasil.emisi.ev.total,
                hasil.emisi.ice.total,
                'lebih rendah',
                'lebih tinggi',
              ),
            )}
            {baris(
              'Biaya per km',
              rupiah(biayaKm.ice),
              rupiah(biayaKm.ev),
              banding(biayaKm.ev, biayaKm.ice, 'lebih murah', 'lebih mahal'),
            )}
          </div>
          {semat && (
            <a
              className={styles.hasilTaut}
              href={`#${alat}`}
              // The readout goes back to its place there: nothing to clear.
              onClick={() => {
                document.documentElement.style.scrollPaddingTop = '';
              }}>
              Ubah angka
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * The calculator
 * ------------------------------------------------------------------------ */

type Satuan = 'kml' | 'l100';

/** The calculator's own anchor: where the pinned readout leads back to. */
const ALAT = 'formulir-angka';

/** A price that small was probably meant in millions. */
function terlaluMurah(harga: number): ReactNode {
  return harga > 0 && harga < 1e6 ? (
    <>
      Hanya {rupiah(harga)}? Untuk {rupiahKata(harga * 1e6)}, ketik “
      {angka(harga, 2)} juta”.
    </>
  ) : undefined;
}

/**
 * Every number of the comparison in one place: how the cars are used, the
 * combustion car and its fuel, the electric car and its electricity, and the
 * remaining assumptions behind a disclosure.
 */
export default function Kalkulator(): ReactNode {
  useAlamat();
  const {isian, hasil, kelas, dasar, urung, bentuk} = usePerbandingan();
  const [satuan, setSatuan] = useState<Satuan>('kml');
  const nabati = NAMA_NABATI[isian.jenis];
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();

  const mobilIce = MOBIL_ICE.map((mobil) => {
    const bbm = BBM.find((b) => b.id === mobil.bbm)!;
    return {
      nama: namaMobil(mobil),
      cocok:
        dekat(isian.kmL, mobil.kmL) &&
        isian.hargaIce === mobil.harga &&
        isian.jenis === bbm.jenis,
      pakai: () => pakaiMobilIce(mobil),
    };
  });
  const mobilEv = MOBIL_EV.map((mobil) => ({
    nama: namaMobil(mobil),
    cocok:
      dekat(isian.kwh100, mobil.kwh100) &&
      dekat(isian.baterai, mobil.baterai) &&
      isian.hargaEv === mobil.harga,
    pakai: () => pakaiMobilEv(mobil),
  }));
  const bbm = BBM.filter((b) => b.jenis === isian.jenis).map((b) => ({
    nama: `${b.nama} (${rupiah(b.harga)})`,
    grup: b.grup,
    cocok:
      dekat(isian.nabati, b.nabati) &&
      isian.hargaBbm === b.harga,
    pakai: () => pakaiBbm(b.id),
  }));
  const campuran = CAMPURAN.filter((c) => c.jenis === isian.jenis).map((c) => ({
    nama: c.nama,
    cocok: dekat(isian.nabati, c.nabati),
    pakai: () => ubah({nabati: c.nabati}),
  }));
  const dari = (
    daftar: readonly {nama: string; nilai: number; grup?: string}[],
    kunci: KunciAngka,
    teks: (nilai: number) => string,
  ) =>
    daftar.map((d) => ({
      nama: `${d.nama} (${teks(d.nilai)})`,
      grup: d.grup,
      cocok: dekat(isian[kunci], d.nilai),
      pakai: () => ubah({[kunci]: d.nilai}),
    }));

  return (
    <section
      id={ALAT}
      className={styles.kalkulator}
      aria-label="Pembanding emisi dan biaya">
      <div className={styles.kepala}>
        <p className={styles.judul}>Bandingkan dengan angka Anda sendiri</p>
        <label className={styles.kelas}>
          <span>Prasetel</span>
          <Preset
            label="Prasetel kelas mobil"
            pilihan={KELAS.map((k) => ({
              nama: `${k.nama}: ${k.pasang}`,
              grup: k.grup,
              cocok: k === kelas,
              pakai: () => pakaiKelas(k.id),
            }))}
          />
        </label>
        {/* Always there, so that the form below never moves when the first
            number is changed. One step back while there is one to take;
            otherwise back to the pair last started from. */}
        <button
          type="button"
          className={styles.reset}
          disabled={!urung && kelas !== undefined}
          title={
            urung
              ? 'Kembalikan angka yang baru saja diganti'
              : `Kembalikan semua angka ke prasetel ${dasar.nama.toLowerCase()}`
          }
          onClick={urung ? urungkan : kembalikan}>
          {urung ? 'Urungkan' : 'Kembalikan'}
        </button>
        <p className={styles.kelasCatatan} role="status">
          {urung
            ? 'Semua angka diganti. Urungkan bila tidak sengaja.'
            : 'Memilih prasetel mengganti semua angka di bawah.'}
        </p>
      </div>

      <Hasil alat={ALAT} />

      <div className={styles.pemakaian}>
        <Bagian judul="Pemakaian">
          <div className={styles.baris}>
            <Isi
              kunci="kmTahun"
              isian={isian}
              label="Jarak tempuh setahun"
              satuan="km"
              catatan={`Sekitar ${angka(isian.kmTahun / 365)} km sehari.`}
            />
            <Isi
              kunci="tahun"
              isian={isian}
              label="Lama pemakaian"
              digit={1}
              satuan="tahun"
              catatan={`${angka(hasil.jarak)} km sampai mobil dijual.`}
            />
          </div>
        </Bagian>
      </div>

      <div className={styles.kolom}>
        <div
          className={styles.sisi}
          role="group"
          aria-label={`Mobil ${jenis}`}>
          <div className={styles.blok}>
            <p className={styles.sisiJudul}>
              <i className={styles.ice} />
              Mobil {jenis}
            </p>
            <Mobil sisi="ice" bentuk={bentuk.ice} />

            <Bagian judul="Mobilnya">
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Mobil</span>
                <Preset label="Mobil BBM" pilihan={mobilIce} />
                <p className={styles.note}>
                  Mengisi konsumsi, harga, dan bahan bakar yang biasa
                  dipakainya.
                </p>
              </div>

              <Isi
                kunci="hargaIce"
                isian={isian}
                label="Harga mobil"
                awalan="Rp"
                catatan={`${rupiahKata(isian.hargaIce)}.`}
                peringatan={terlaluMurah(isian.hargaIce)}
              />

              <div className={styles.field}>
                <div className={styles.fieldHead}>
                  <span className={styles.fieldLabel}>Jenis mesin</span>
                  <Dua
                    label="Jenis mesin"
                    nilai={isian.jenis}
                    onChange={pakaiJenis}
                    pilihan={[
                      {nilai: 'bensin', nama: 'Bensin'},
                      {nilai: 'solar', nama: 'Diesel'},
                    ]}
                  />
                </div>
                <p className={styles.note}>
                  {isian.jenis === 'bensin'
                    ? 'Diisi bensin, yang bisa dicampur etanol.'
                    : 'Diisi solar, yang bisa dicampur biodiesel.'}
                </p>
              </div>

              <Angka
                label="Konsumsi bahan bakar"
                nilai={satuan === 'kml' ? isian.kmL : 100 / isian.kmL}
                batas={
                  satuan === 'kml'
                    ? BATAS.kmL
                    : [100 / BATAS.kmL[1], 100 / BATAS.kmL[0]]
                }
                digit={satuan === 'kml' ? 1 : 2}
                onChange={(nilai) =>
                  ubah({
                    kmL: jepit('kmL', satuan === 'kml' ? nilai : 100 / nilai),
                  })
                }
                satuan={satuan === 'kml' ? 'km/liter' : 'liter/100 km'}
                samping={
                  <Dua
                    label="Satuan konsumsi"
                    nilai={satuan}
                    onChange={setSatuan}
                    pilihan={[
                      {nilai: 'kml', nama: 'km/liter'},
                      {nilai: 'l100', nama: 'liter/100 km'},
                    ]}
                  />
                }
                catatan={
                  satuan === 'kml'
                    ? `Sama dengan ${angka(100 / isian.kmL, 1)} liter per 100 km.`
                    : `Sama dengan ${angka(isian.kmL, 1)} km per liter.`
                }
              />
            </Bagian>
          </div>
          <div className={styles.blok}>
            <Bagian judul="Bahan bakarnya">
              <div className={styles.field}>
                <span className={styles.fieldLabel}>
                  {isian.jenis === 'bensin' ? 'Bensin' : 'Solar'}
                </span>
                <Preset label="Produk bahan bakar" pilihan={bbm} />
                <p className={styles.note}>
                  Mengisi harga dan kadar {nabati} di dalamnya. Pilihannya
                  mengikuti jenis mesin.
                </p>
              </div>

              <Isi
                kunci="hargaBbm"
                isian={isian}
                label="Harga bahan bakar"
                awalan="Rp"
                satuan="per liter"
                catatan={`${rupiah(hasil.energiPerKm.ice)} per km.`}
              />

              <Isi
                kunci="nabati"
                isian={isian}
                label={`Campuran ${nabati}`}
                digit={1}
                satuan="% volume"
                preset={campuran}
                catatan={
                  isian.nabati > 0
                    ? `${persen(hasil.bagianNabati)} energinya dari ${nabati}. Isinya lebih sedikit per liter, jadi mobil menghabiskan ${angka(hasil.literPerKm * 100, 1)} liter per 100 km.`
                    : 'Seluruhnya bahan bakar fosil.'
                }
              />
            </Bagian>
          </div>
        </div>

        <div className={styles.sisi} role="group" aria-label="Mobil listrik">
          <div className={styles.blok}>
            <p className={styles.sisiJudul}>
              <i className={styles.ev} />
              Mobil listrik
            </p>
            <Mobil sisi="ev" bentuk={bentuk.ev} />

            <Bagian judul="Mobilnya">
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Mobil</span>
                <Preset label="Mobil listrik" pilihan={mobilEv} />
                <p className={styles.note}>
                  Mengisi konsumsi, kapasitas baterai, dan harganya.
                </p>
              </div>

              <Isi
                kunci="hargaEv"
                isian={isian}
                label="Harga mobil"
                awalan="Rp"
                catatan={`${rupiahKata(isian.hargaEv)}.`}
                peringatan={terlaluMurah(isian.hargaEv)}
              />

              <Isi
                kunci="kwh100"
                isian={isian}
                label="Konsumsi listrik"
                digit={1}
                satuan="kWh/100 km"
                catatan={`Seperti yang tampil di dasbor. Sama dengan ${angka(100 / isian.kwh100, 1)} km per kWh.`}
              />

              <Isi
                kunci="baterai"
                isian={isian}
                label="Kapasitas baterai"
                digit={1}
                satuan="kWh"
                catatan={`Sekali pengisian penuh dapat menempuh jarak ${angka(Math.round(isian.baterai / isian.kwh100 * 10) * 10)} km dengan konsumsi di atas. Proses pembuatan baterai akan melepas ${angka((isian.baterai * isian.buatBaterai) / 1000, 1)} ton CO₂e.`}
              />
            </Bagian>
          </div>
          <div className={styles.blok}>
            <Bagian judul="Listriknya">
              <Isi
                kunci="tarif"
                isian={isian}
                label="Harga listrik"
                digit={2}
                awalan="Rp"
                satuan="per kWh"
                preset={TARIF.map((t) => ({
                  nama: `${t.nama} (${rupiahSen(t.nilai)}${t.pajak ? ` + pajak ${angka(t.pajak)}%` : ''})`,
                  cocok:
                    dekat(isian.tarif, t.nilai) &&
                    dekat(isian.pajakListrik, t.pajak),
                  pakai: () => ubah({tarif: t.nilai, pajakListrik: t.pajak}),
                }))}
                catatan={
                  <>
                    Sebelum pajak. {rupiah(hasil.energiPerKm.ev)} per km,
                    termasuk pajak {angka(isian.pajakListrik, 1)}% dan rugi
                    pengisian.
                  </>
                }
              />

              <Isi
                kunci="grid"
                isian={isian}
                label="Intensitas karbon listrik"
                satuan="g CO₂e/kWh"
                preset={dari(SUMBER_LISTRIK, 'grid', (nilai) => angka(nilai))}
                catatan="Emisi untuk membangkitkan satu kWh, dihitung di pembangkit. Angka jaringan dari ESDM hanya menghitung pembakaran di pembangkit, dan bisa tidak memasukkan PLTA, panas bumi, surya, dan angin."
              />
            </Bagian>
          </div>
        </div>
      </div>

      <Disclosure className={styles.lain} summary="Asumsi lain">
        <div className={styles.lainIsi}>
          <Bagian judul="Biaya tahunan">
            <div className={styles.baris}>
              <Isi
                kunci="servisIce"
                isian={isian}
                label={`Servis dan perawatan, mobil ${jenis}`}
                awalan="Rp"
                satuan="per tahun"
              />
              <Isi
                kunci="servisEv"
                isian={isian}
                label="Servis dan perawatan, mobil listrik"
                awalan="Rp"
                satuan="per tahun"
              />
              <Isi
                kunci="pajakIce"
                isian={isian}
                label={`PKB dan opsen, mobil ${jenis}`}
                digit={2}
                satuan="% harga mobil"
                catatan={`${rupiahKata((isian.pajakIce / 100) * isian.hargaIce)} setahun. Bersama SWDKLLJ ${rupiah(SWDKLLJ)}, yang dibayar saat perpanjangan STNK: ${rupiahKata(pajakTahunan(isian, 'ice'))}.`}
              />
              <Isi
                kunci="pajakEv"
                isian={isian}
                label="PKB dan opsen, mobil listrik"
                digit={2}
                satuan="% harga mobil"
                catatan={`${isian.pajakEv > 0 ? `${rupiahKata((isian.pajakEv / 100) * isian.hargaEv)} setahun.` : 'Nol selama daerah Anda masih membebaskan PKB mobil listrik.'} SWDKLLJ ${rupiah(SWDKLLJ)} tetap dibayar saat perpanjangan STNK.`}
              />
              <Isi
                kunci="asuransiTahun"
                isian={isian}
                label="Lama diasuransikan all risk"
                digit={1}
                satuan="tahun"
                catatan={
                  isian.asuransiTahun > 0
                    ? `Premi tahun pertama ${rupiahKata(premi(isian, 'ice', 0))} untuk mobil ${jenis} (${angka(tarifPremi(isian.hargaIce), 2)}% harganya) dan ${rupiahKata(premi(isian, 'ev', 0))} untuk mobil listrik. Tarif terendah OJK untuk pelat Jabodetabek, dari nilai mobil setiap tahunnya. Isi nol bila tidak diasuransikan.`
                    : 'Tidak diasuransikan.'
                }
              />
              <Isi
                kunci="premiEv"
                isian={isian}
                label="Premi mobil listrik di atas mobil BBM"
                digit={1}
                satuan="%"
                catatan="Tabel tarif OJK sama untuk keduanya, dan batas atasnya sekitar 10% di atas batas bawah. OJK menyebut premi mobil listrik di berbagai negara sekitar 20% lebih tinggi."
              />
            </div>
          </Bagian>

          <Bagian judul="Harga jual kembali">
            <div className={styles.baris}>
              <Isi
                kunci="susutIce"
                isian={isian}
                label={`Penyusutan harga, mobil ${jenis}`}
                digit={1}
                satuan="% per tahun"
                catatan={`Laku ${rupiahKata(hargaJual({...isian, inflasi: 0}, 'ice', isian.tahun))} setelah ${angka(isian.tahun, 1)} tahun, senilai ${rupiahKata(hargaJual(isian, 'ice', isian.tahun))} hari ini.`}
              />
              <Isi
                kunci="susutEv"
                isian={isian}
                label="Penyusutan harga, mobil listrik"
                digit={1}
                satuan="% per tahun"
                catatan={`Laku ${rupiahKata(hargaJual({...isian, inflasi: 0}, 'ev', isian.tahun))} setelah ${angka(isian.tahun, 1)} tahun, senilai ${rupiahKata(hargaJual(isian, 'ev', isian.tahun))} hari ini.`}
              />
              <Isi
                kunci="inflasi"
                isian={isian}
                label="Inflasi"
                digit={1}
                satuan="% per tahun"
                catatan="Semua biaya dihitung dalam rupiah hari ini. Inflasi dipakai untuk menilai harga jual mobil kelak, yang dibayar dengan rupiah yang nilainya sudah turun."
              />
            </div>
          </Bagian>

          <Bagian judul="Harga energi">
            <div className={styles.baris}>
              <Isi
                kunci="naikBbm"
                isian={isian}
                label="Kenaikan harga bahan bakar di atas inflasi"
                digit={1}
                satuan="% per tahun"
                catatan={`Nol berarti harganya naik seirama inflasi; negatif berarti harganya ditahan. Pada tahun ke-${angka(isian.tahun, 1)}: ${rupiah(isian.hargaBbm * (1 + isian.naikBbm / 100) ** isian.tahun)} per liter, dalam rupiah hari ini.`}
              />
              <Isi
                kunci="naikListrik"
                isian={isian}
                label="Kenaikan harga listrik di atas inflasi"
                digit={1}
                satuan="% per tahun"
                catatan={`Pada tahun ke-${angka(isian.tahun, 1)}: ${rupiah(isian.tarif * (1 + isian.naikListrik / 100) ** isian.tahun, 2)} per kWh sebelum pajak, dalam rupiah hari ini.`}
              />
              <Isi
                kunci="pajakListrik"
                isian={isian}
                label="Pajak atas tagihan listrik"
                digit={1}
                satuan="%"
                catatan={`Tarif listrik belum termasuk pajak; harga BBM sudah. Pilihan harga listrik mengisinya: 3% untuk rumah (pajak penerangan jalan, PPJ), 18% untuk daya di atas 6.600 VA yang juga dikenai PPN. PPJ berbeda di tiap daerah. Dengan pajak: ${rupiah(isian.tarif * (1 + isian.pajakListrik / 100), 2)} per kWh.`}
              />
            </div>
          </Bagian>

          <Bagian judul="Emisi">
            <div className={styles.baris}>
              <Isi
                kunci="emisiNabati"
                isian={isian}
                label={`Emisi ${nabati}, dibanding bahan bakar fosil`}
                satuan="%"
                preset={dari(
                  EMISI_NABATI,
                  'emisiNabati',
                  (nilai) => `${angka(nilai)}%`,
                )}
                catatan={`${angka((FOSIL_G_PER_MJ * isian.emisiNabati) / 100)} g CO₂e per MJ, dari kebun sampai knalpot. Bahan bakar fosil: ${FOSIL_G_PER_MJ} g.`}
              />
              <Isi
                kunci="buatMobil"
                isian={isian}
                label="Emisi pembuatan mobil, tanpa baterai"
                digit={1}
                satuan="ton CO₂e"
                catatan="Dianggap sama untuk kedua mobil."
              />
              <Isi
                kunci="buatBaterai"
                isian={isian}
                label="Emisi pembuatan baterai"
                satuan="kg CO₂e/kWh"
              />
              <Isi
                kunci="rugiCas"
                isian={isian}
                label="Rugi pengisian baterai"
                digit={1}
                satuan="%"
                catatan="Listrik yang hilang sebagai panas antara meteran dan baterai."
              />
              <Isi
                kunci="susutJaringan"
                isian={isian}
                label="Susut jaringan listrik"
                digit={1}
                satuan="%"
                catatan="Listrik yang hilang antara pembangkit dan meteran. Untuk PLTS atap sendiri, isi nol."
              />
            </div>
          </Bagian>
        </div>
      </Disclosure>
    </section>
  );
}

/**
 * The price of offsetting a tonne, set where the article works out what
 * offsetting costs: nothing else uses it.
 */
export function IsianOffset(): ReactNode {
  const {isian} = usePerbandingan();
  return (
    <div className={clsx(styles.kalkulator, styles.sisip)}>
      <Isi
        kunci="hargaKarbon"
        isian={isian}
        label="Harga offset karbon"
        awalan="Rp"
        satuan="per ton CO₂e"
        preset={HARGA_KARBON.map((h) => ({
          nama: `${h.nama} (${rupiahKata(h.nilai)})`,
          cocok: dekat(isian.hargaKarbon, h.nilai),
          pakai: () => ubah({hargaKarbon: h.nilai}),
        }))}
      />
    </div>
  );
}

/**
 * The few numbers the rooftop solar article needs, for an article of its own:
 * the electric car, how far it goes, the electricity the panels replace, and
 * the combustion car it is held against. Everything else stays as in the
 * comparison, and the address carries it all, as there.
 */
export function FormulirSurya(): ReactNode {
  useAlamat();
  const {isian, hasil} = usePerbandingan();
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();
  const dibeli = TARIF.filter((t) => t.id !== 'plts');

  return (
    <section className={styles.kalkulator} aria-label="Isian PLTS atap">
      <p className={styles.judul}>Mobil dan listriknya</p>
      <div className={clsx(styles.baris, styles.suryaIsi)}>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Mobil listrik</span>
          <Preset
            label="Mobil listrik"
            pilihan={MOBIL_EV.map((mobil) => ({
              nama: namaMobil(mobil),
              cocok:
                dekat(isian.kwh100, mobil.kwh100) &&
                dekat(isian.baterai, mobil.baterai) &&
                isian.hargaEv === mobil.harga,
              pakai: () => pakaiMobilEv(mobil),
            }))}
          />
          <p className={styles.note}>
            {angka(isian.kwh100, 1)} kWh per 100 km, baterai{' '}
            {angka(isian.baterai, 1)} kWh.
          </p>
        </div>

        <Isi
          kunci="kmTahun"
          isian={isian}
          label="Jarak tempuh setahun"
          satuan="km"
          catatan={`Sekitar ${angka(isian.kmTahun / 365)} km sehari.`}
        />

        <Isi
          kunci="tarif"
          isian={isian}
          label="Harga listrik yang digantikan"
          digit={2}
          awalan="Rp"
          satuan="per kWh"
          preset={dibeli.map((t) => ({
            nama: `${t.nama} (${rupiahSen(t.nilai)}${t.pajak ? ` + pajak ${angka(t.pajak)}%` : ''})`,
            cocok:
              dekat(isian.tarif, t.nilai) &&
              dekat(isian.pajakListrik, t.pajak),
            pakai: () => ubah({tarif: t.nilai, pajakListrik: t.pajak}),
          }))}
          catatan={`Sebelum pajak; pajaknya ${angka(hasil.listrik.pajak, 1)}%.`}
        />

        <Isi
          kunci="grid"
          isian={isian}
          label="Intensitas karbon listrik yang digantikan"
          satuan="g CO₂e/kWh"
          preset={SUMBER_LISTRIK.map((s) => ({
            nama: `${s.nama} (${angka(s.nilai)})`,
            grup: s.grup,
            cocok: dekat(isian.grid, s.nilai),
            pakai: () => ubah({grid: s.nilai}),
          }))}
          catatan="Emisi untuk membangkitkan satu kWh, dihitung di pembangkit. Angka jaringan dari ESDM hanya menghitung pembakaran di pembangkit, dan bisa tidak memasukkan PLTA, panas bumi, surya, dan angin."
        />

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Mobil BBM pembanding</span>
          <Preset
            label="Mobil BBM pembanding"
            pilihan={MOBIL_ICE.map((mobil) => {
              const bbm = BBM.find((b) => b.id === mobil.bbm)!;
              return {
                nama: namaMobil(mobil),
                cocok:
                  dekat(isian.kmL, mobil.kmL) &&
                  isian.hargaIce === mobil.harga &&
                  isian.jenis === bbm.jenis,
                pakai: () => pakaiMobilIce(mobil),
              };
            })}
          />
          <p className={styles.note}>
            Mobil {jenis}, {angka(isian.kmL, 1)} km per liter.
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * What a kWp of rooftop solar takes up and costs, set beside the figure
 * that draws the roof: nothing else uses them. The yield has its slider.
 */
export function IsianSurya(): ReactNode {
  const {isian} = usePerbandingan();
  return (
    <Disclosure className={styles.more} summary="Ubah asumsi panel">
      <div className={clsx(styles.kalkulator, styles.sisip, styles.baris)}>
        <Isi
          kunci="luasSurya"
          isian={isian}
          label="Luas atap untuk PLTS"
          digit={1}
          satuan="m² per kWp"
          catatan="Luas panel ditambah jarak di sekelilingnya."
        />
        <Isi
          kunci="hargaSurya"
          isian={isian}
          label="Harga PLTS atap terpasang"
          awalan="Rp"
          satuan="per kWp"
          catatan={`${rupiahKata(isian.hargaSurya)}.`}
        />
      </div>
    </Disclosure>
  );
}
