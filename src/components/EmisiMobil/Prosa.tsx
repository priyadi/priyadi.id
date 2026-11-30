/**
 * Sentences of the article that are computed: each states one finding for
 * whatever numbers the reader has entered.
 */
import React, {type ReactNode, useEffect, useRef, useState} from 'react';
import {angka, gram, km, persen, rupiah, rupiahKata, ton} from './format';
import {AWAL, NAMA_JENIS, NAMA_NABATI} from './model';
import {alamatKini, usePerbandingan} from './store';
import styles from './styles.module.css';

function usePembuka(): string {
  const {kelas} = usePerbandingan();
  if (!kelas) {
    return 'Dengan isian Anda';
  }
  return kelas.isian === AWAL
    ? 'Dengan angka awal'
    : `Dengan pilihan ${kelas.nama.toLowerCase()}`;
}

const B = ({children}: {children: ReactNode}) => <strong>{children}</strong>;

/** Emissions per km of both cars, and which is lower. */
export function RingkasanEmisi(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const pembuka = usePembuka();
  const {ice, ev} = hasil.emisi;
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();
  const selisih = ev.total / ice.total - 1;

  return (
    <p>
      {pembuka}, mobil {jenis} melepas <B>{gram(ice.total)}</B> CO₂e untuk
      setiap kilometer, dan mobil listrik <B>{gram(ev.total)}</B>.{' '}
      {Math.abs(selisih) < 0.03 ? (
        <>Keduanya kurang lebih sama.</>
      ) : selisih < 0 ? (
        <>
          Emisi mobil listrik <B>{persen(-selisih)} lebih rendah</B>: selama{' '}
          {angka(hasil.jarak)} km, selisihnya{' '}
          {ton(((ice.total - ev.total) * hasil.jarak) / 1e6)} CO₂e.
        </>
      ) : (
        <>
          Emisi mobil listrik <B>{persen(selisih)} lebih tinggi</B>: selama{' '}
          {angka(hasil.jarak)} km, selisihnya{' '}
          {ton(((ev.total - ice.total) * hasil.jarak) / 1e6)} CO₂e.
        </>
      )}
    </p>
  );
}

/** The biofuel in the tank and what it does to the result. */
export function RingkasanNabati(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const nabati = NAMA_NABATI[isian.jenis];
  if (isian.nabati <= 0) {
    return (
      <p>
        Bahan bakar yang dipilih saat ini tidak mengandung bahan bakar nabati.
        Pilih Pertamax Green 95, salah satu solar, atau isi sendiri campurannya
        untuk melihat pengaruhnya.
      </p>
    );
  }
  const murni = (hasil.emisi.ice.fosil / (1 - hasil.bagianNabati)) || 0;
  const kini = hasil.jalan.ice;
  const selisih = kini / murni - 1;
  return (
    <p>
      Dengan campuran <B>{angka(isian.nabati, 1)}% {nabati}</B> yang emisinya{' '}
      <B>{angka(isian.emisiNabati)}%</B> dari bahan bakar fosil, emisi dari bahan
      bakar menjadi <B>{gram(kini)}</B> per km.{' '}
      {Math.abs(selisih) < 0.005 ? (
        <>Itu sama saja dengan bahan bakar fosil murni.</>
      ) : selisih < 0 ? (
        <>
          <B>{persen(-selisih)} Lebih rendah</B> daripada bahan bakar fosil
          murni <B>({gram(murni)})</B>.
        </>
      ) : (
        <>
          <B>{persen(selisih)} Lebih tinggi</B> daripada bahan bakar fosil
          murni <B>({gram(murni)})</B>.
        </>
      )}
    </p>
  );
}

/** When the electric car has made up for building its battery. */
export function ImpasEmisi(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const impas = hasil.impasEmisiKm;
  const hutang = hasil.pabrik.ev - hasil.pabrik.ice;

  return (
    <p>
      Mobil listrik keluar dari pabrik dengan utang karbon{' '}
      <B>{ton(hutang)}</B> CO₂e, yaitu emisi pembuatan baterainya.{' '}
      {impas === undefined ? (
        <>
          Utang itu tidak pernah terbayar: dengan listrik seperti ini, setiap
          kilometer mobil listrik melepas lebih banyak emisi daripada mobil
          pembandingnya.
        </>
      ) : impas <= hasil.jarak ? (
        <>
          Utang itu lunas setelah <B>{km(impas)}</B>, atau{' '}
          {angka(impas / isian.kmTahun, 1)} tahun pemakaian. Sesudahnya, setiap
          kilometer adalah penghematan relatif terhadap mobil BBM.
        </>
      ) : (
        <>
          Utang itu baru lunas setelah <B>{km(impas)}</B>, lebih lama daripada
          masa pakai {angka(isian.tahun, 1)} tahun yang diisikan.
        </>
      )}
    </p>
  );
}

/** How clean the electricity has to be for the two to be level. */
export function ImpasListrik(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const impas = hasil.impasGrid;
  const grid = hasil.listrik.grid;
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();

  if (impas <= 0) {
    return (
      <p>
        Dengan isian ini, mobil listrik tidak bisa menyamai mobil {jenis} itu
        dengan listrik sebersih apa pun: emisi pembuatan baterainya saja sudah
        melebihi seluruh selisihnya.
      </p>
    );
  }
  return (
    <>
      <p>
        Kedua jenis kendaraan memiliki emisi yang setara jika intensitas karbon
        listrik adalah <B>{angka(impas)} g CO₂e per kWh</B>. Di atas itu, mobil
        listrik akan lebih kotor daripada mobil BBM. Di bawah angka tersebut,
        emisi mobil BBM menjadi lebih besar.
      </p>
      <p>
        Intensitas karbon yang diisikan adalah <B>{angka(grid)} g</B>, jadi{' '}
        {grid < impas ? (
          <>mobil listrik masih unggul, dengan jarak <B>{angka(impas - grid)} g</B>.</>
        ) : grid > impas ? (
          <>mobil listrik kalah, dengan jarak <B>{angka(grid - impas)} g</B>.</>
        ) : (
          <>keduanya tepat setara.</>
        )}{' '}
        Jika listriknya tak memiliki emisi, mobil listrik hanya menanggung emisi
        pembuatannya: <B>{gram(hasil.emisi.ev.buat + hasil.emisi.ev.baterai)} per
        km</B>.
      </p>
    </>
  );
}

/** The total cost of ownership, and the running cost per km. */
export function RingkasanBiaya(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const pembuka = usePembuka();
  const {ice, ev} = hasil.biaya;
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();
  const selisih = ev.total - ice.total;

  return (
    <p>
      {pembuka}, memiliki mobil {jenis} selama {angka(isian.tahun, 1)} tahun
      menghabiskan <B>{rupiahKata(ice.total)}</B>, dan mobil listrik{' '}
      <B>{rupiahKata(ev.total)}</B>.{' '}
      {Math.abs(selisih) < 0.01 * ice.total ? (
        <>Keduanya kurang lebih sama.</>
      ) : selisih < 0 ? (
        <>
          Mobil listrik <B>lebih murah {rupiahKata(-selisih)}</B>.
        </>
      ) : (
        <>
          Mobil listrik <B>lebih mahal {rupiahKata(selisih)}</B>.
        </>
      )}{' '}
      Untuk energinya saja, mobil {jenis} butuh {rupiah(hasil.energiPerKm.ice)}{' '}
      per km dan mobil listrik {rupiah(hasil.energiPerKm.ev)} per km.
    </p>
  );
}

/** The year in which the cheaper car changes. */
export function ImpasBiaya(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const impas = hasil.impasBiaya;
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();
  const murahKini = hasil.biaya.ev.total < hasil.biaya.ice.total ? 'listrik' : jenis;

  if (!impas) {
    return (
      <p>
        Dengan isian ini, mobil {murahKini} lebih murah dimiliki berapa lama pun
        mobilnya dipakai, setidaknya sampai 30 tahun.
      </p>
    );
  }
  const murah = impas.murah === 'ev' ? 'listrik' : jenis;
  const mahal = impas.murah === 'ev' ? jenis : 'listrik';
  return (
    <p>
      Titik impasnya ada di <B>tahun ke-{angka(impas.tahun, 1)}</B>. Bila mobil
      dijual sebelum itu, mobil {mahal} lebih murah dimiliki; bila dipakai lebih
      lama, mobil {murah} yang lebih murah.
      {impas.tahun > isian.tahun && (
        <>
          {' '}
          Titik itu berada di luar masa pakai {angka(isian.tahun, 1)} tahun yang
          diisikan.
        </>
      )}
    </p>
  );
}

/** What it costs to offset everything each car emits. */
export function RingkasanOffset(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();
  const {ice, ev} = hasil.biaya;
  const tonIce = (hasil.emisi.ice.total * hasil.jarak) / 1e6;
  const tonEv = (hasil.emisi.ev.total * hasil.jarak) / 1e6;

  if (isian.hargaKarbon <= 0) {
    return (
      <p>
        Harga offset karbon di bawah ini sedang nol. Selama{' '}
        {angka(isian.tahun, 1)} tahun, mobil {jenis} melepas{' '}
        <B>{ton(tonIce)}</B> CO₂e dan mobil listrik <B>{ton(tonEv)}</B>; isi
        harganya untuk melihat biaya meng-offset semuanya.
      </p>
    );
  }
  const totalIce = ice.total + hasil.offset.ice;
  const totalEv = ev.total + hasil.offset.ev;
  const selisih = totalEv - totalIce;
  return (
    <p>
      Selama {angka(isian.tahun, 1)} tahun, mobil {jenis} melepas{' '}
      <B>{ton(tonIce)}</B> CO₂e dan mobil listrik <B>{ton(tonEv)}</B>. Dengan
      harga {rupiahKata(isian.hargaKarbon)} per ton, meng-offset semuanya
      menambah <B>{rupiahKata(hasil.offset.ice)}</B> untuk mobil {jenis} dan{' '}
      <B>{rupiahKata(hasil.offset.ev)}</B> untuk mobil listrik. Total biaya
      memilikinya menjadi {rupiahKata(totalIce)} dan {rupiahKata(totalEv)}:{' '}
      {Math.abs(selisih) < 0.01 * totalIce ? (
        <>keduanya kurang lebih sama.</>
      ) : selisih < 0 ? (
        <>
          mobil listrik <B>lebih murah {rupiahKata(-selisih)}</B>.
        </>
      ) : (
        <>
          mobil listrik <B>lebih mahal {rupiahKata(selisih)}</B>.
        </>
      )}
    </p>
  );
}

/**
 * Copies the address of the comparison as it is now. Where the browser will
 * not copy, as inside some apps, the address is shown to be copied by hand.
 */
function SalinTautan(): ReactNode {
  const [keadaan, setKeadaan] = useState<'siap' | 'tersalin' | 'gagal'>('siap');
  const [alamat, setAlamat] = useState('');
  const waktu = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(waktu.current), []);

  const salin = async () => {
    const tautan = alamatKini();
    setAlamat(tautan);
    try {
      await navigator.clipboard.writeText(tautan);
      setKeadaan('tersalin');
      window.clearTimeout(waktu.current);
      waktu.current = window.setTimeout(() => setKeadaan('siap'), 2500);
    } catch {
      setKeadaan('gagal');
    }
  };

  return (
    <div className={styles.bagikan}>
      <button type="button" onClick={salin}>
        Salin tautan perbandingan ini
      </button>
      <span role="status">
        {keadaan === 'tersalin' && 'Tautan tersalin.'}
        {keadaan === 'gagal' && 'Tidak bisa menyalin otomatis. Salin alamat ini:'}
      </span>
      {keadaan === 'gagal' && (
        <input
          type="text"
          readOnly
          aria-label="Alamat perbandingan ini"
          value={alamat}
          onFocus={(event) => event.target.select()}
        />
      )}
    </div>
  );
}

/**
 * The reader's own result, at the end of the article: both answers in one
 * sentence, and a way to pass the comparison on.
 */
export function HasilAnda(): ReactNode {
  const {isian, hasil} = usePerbandingan();
  const pembuka = usePembuka();
  const jenis = NAMA_JENIS[isian.jenis].toLowerCase();
  const {ice, ev} = hasil.biaya;
  const biaya = ev.total - ice.total;
  const emisi = hasil.emisi.ev.total / hasil.emisi.ice.total - 1;

  return (
    <>
      <p>
        {pembuka},{' '}
        {Math.abs(biaya) < 0.01 * ice.total ? (
          <>
            biaya memiliki mobil listrik selama {angka(isian.tahun, 1)} tahun
            kurang lebih sama dengan mobil {jenis}
          </>
        ) : (
          <>
            memiliki mobil listrik selama {angka(isian.tahun, 1)} tahun{' '}
            <B>
              {biaya < 0 ? 'lebih murah' : 'lebih mahal'}{' '}
              {rupiahKata(Math.abs(biaya))}
            </B>{' '}
            daripada mobil {jenis}
          </>
        )}
        , dan emisinya{' '}
        {Math.abs(emisi) < 0.03 ? (
          <>kurang lebih sama</>
        ) : (
          <B>
            {persen(Math.abs(emisi))} {emisi < 0 ? 'lebih rendah' : 'lebih tinggi'}
          </B>
        )}
        .
      </p>
      <SalinTautan />
    </>
  );
}
