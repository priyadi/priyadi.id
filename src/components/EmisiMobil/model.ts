/**
 * The model behind the article: emissions and cost of one combustion car and
 * one electric car, from the reader's own numbers. Every constant names its
 * source; the presets are starting points, not measurements.
 */

export type Jenis = 'bensin' | 'solar';

/** Everything the reader can change. Percentages are 0–100. */
export type Isian = {
  /** Distance driven in a year, km. */
  kmTahun: number;
  /** How long the car is kept, years. */
  tahun: number;

  jenis: Jenis;
  /** Consumption on pure fossil fuel, km per litre. */
  kmL: number;
  /** Share of biofuel in the blend, % by volume (the 10 of E10). */
  nabati: number;
  /** Life-cycle emissions of the biofuel, % of the fossil fuel it replaces. */
  emisiNabati: number;
  /** Fuel price, rupiah per litre. */
  hargaBbm: number;
  hargaIce: number;
  /** Routine service, rupiah per year. */
  servisIce: number;
  /**
   * Vehicle tax (PKB) and the regency's or city's opsen on it, % of the
   * purchase price a year. SWDKLLJ comes on top: see `SWDKLLJ`.
   */
  pajakIce: number;
  /** Loss of resale value, % per year. */
  susutIce: number;

  /** Consumption as the car reports it, kWh per 100 km. */
  kwh100: number;
  /** Battery capacity, kWh. */
  baterai: number;
  /** Carbon intensity of the electricity, g CO₂e per kWh generated. */
  grid: number;
  /** Electricity price before tax, rupiah per kWh. */
  tarif: number;
  /** Tax added to the electricity bill (PPJ, and PPN where it applies), %. */
  pajakListrik: number;
  hargaEv: number;
  servisEv: number;
  /** As `pajakIce`; zero while the region exempts electric cars. */
  pajakEv: number;
  susutEv: number;

  /** Years the cars are insured all risk; none after that. */
  asuransiTahun: number;
  /** What the electric car's premium rate is above the other's, %. */
  premiEv: number;

  /** Energy lost between the meter and the battery, %. */
  rugiCas: number;
  /** Energy lost between the power plant and the meter, %. */
  susutJaringan: number;
  /** Building a car without its traction battery, tonnes CO₂e. */
  buatMobil: number;
  /** Building the battery, kg CO₂e per kWh of capacity. */
  buatBaterai: number;

  /** What offsetting a tonne of CO₂e costs, rupiah. */
  hargaKarbon: number;

  /**
   * General inflation, % per year. Costs are in today's rupiah; this turns
   * the resale price, which the depreciation rates give in the rupiah of the
   * year of sale, into today's.
   */
  inflasi: number;
  /** How much faster than inflation fuel gets dearer, % per year. */
  naikBbm: number;
  /** The same for electricity. */
  naikListrik: number;

  /** What rooftop solar yields, kWh a day per kWp installed. */
  hasilSurya: number;
  /** Roof taken up by a kWp of panels, m². */
  luasSurya: number;
  /** Rooftop solar installed, rupiah per kWp. */
  hargaSurya: number;
};

export type Kunci = keyof Isian;
export type KunciAngka = Exclude<Kunci, 'jenis'>;

/* ---------------------------------------------------------------------------
 * Constants
 * ------------------------------------------------------------------------ */

/**
 * Energy in a litre of fuel, MJ (lower heating value).
 * Directive (EU) 2018/2001 (RED II), Annex III.
 */
export const MJ_PER_LITER = {
  bensin: 32,
  solar: 36,
  etanol: 21,
  fame: 33,
} as const;

/**
 * Life-cycle emissions of fossil petrol and diesel, from the well to the
 * exhaust, g CO₂e per MJ: the fossil fuel comparator of RED II, Annex V.
 */
export const FOSIL_G_PER_MJ = 94;

export const NAMA_JENIS: Record<Jenis, string> = {
  bensin: 'Bensin',
  solar: 'Diesel',
};

/** What the biofuel in each kind of fuel is called. */
export const NAMA_NABATI: Record<Jenis, string> = {
  bensin: 'etanol',
  solar: 'biodiesel',
};

/**
 * All-risk ("comprehensive") premium rates for passenger cars, % of the sum
 * insured a year, by sum insured: SEOJK 6/SEOJK.05/2017, Lampiran IV,
 * Tabel IV.A, for Wilayah II (DKI Jakarta, Jawa Barat, Banten). The same
 * table holds for electric cars. Insurers may charge anywhere from `bawah`
 * to `atas`; `bawah` is used here. The rates are for cars up to five years
 * old: older ones pay at least 5% more (or a deductible of Rp500.000).
 */
export const PREMI: readonly {sampai: number; bawah: number; atas: number}[] = [
  {sampai: 125e6, bawah: 3.26, atas: 3.59},
  {sampai: 200e6, bawah: 2.47, atas: 2.72},
  {sampai: 400e6, bawah: 2.08, atas: 2.29},
  {sampai: 800e6, bawah: 1.2, atas: 1.32},
  {sampai: Infinity, bawah: 1.05, atas: 1.16},
];

/** Premium rate for a sum insured, % a year, at the bottom of the band. */
export function tarifPremi(nilai: number): number {
  return PREMI.find((p) => nilai <= p.sampai)!.bawah;
}

/** The oldest car, years, that the table's rates are for. */
const USIA_PREMI = 5;
/** What a car older than that pays on top, %. */
const PREMI_TUA = 5;

/**
 * Paid with the vehicle tax at every yearly STNK renewal, by every private
 * car, sedan to pick-up up to 2,400 cc, electric ones too, rupiah: the road
 * accident fund levy (SWDKLLJ, Rp140.000, PMK 16/PMK.010/2017) and a Rp3.000
 * administration fee. Pajakku, May 2026; Fortune IDN.
 */
export const SWDKLLJ = 143_000;

/**
 * What is paid at the yearly STNK renewal, rupiah: the vehicle tax with its
 * opsen, as a share of the price, and SWDKLLJ.
 */
export function pajakTahunan(isian: Isian, sisi: Sisi): number {
  const harga = sisi === 'ice' ? isian.hargaIce : isian.hargaEv;
  const tarif = sisi === 'ice' ? isian.pajakIce : isian.pajakEv;
  return (tarif / 100) * harga + SWDKLLJ;
}

/* ---------------------------------------------------------------------------
 * Presets
 * ------------------------------------------------------------------------ */

export type Bbm = {
  id: string;
  nama: string;
  jenis: Jenis;
  nabati: number;
  harga: number;
  /** The heading it is listed under. */
  grup: string;
};

const DIJUAL = 'Dijual di Indonesia';
const TANPA_SUBSIDI = 'Seandainya tanpa subsidi';
const TETANGGA = 'Seharga di negara tetangga';

/**
 * Pertamina's prices in Jabodetabek, November 2026. Diesel carries the B50
 * mandate (in force since 1 July 2026); Pertamax Green 95 is the E5 product.
 */
export const BBM: readonly Bbm[] = [
  {id: 'pertalite', nama: 'Pertalite', jenis: 'bensin', nabati: 0, harga: 10_000, grup: DIJUAL},
  {id: 'pertamax', nama: 'Pertamax', jenis: 'bensin', nabati: 0, harga: 15_950, grup: DIJUAL},
  {
    id: 'green95',
    nama: 'Pertamax Green 95 (E5)',
    jenis: 'bensin',
    nabati: 5,
    harga: 19_150,
    grup: DIJUAL,
  },
  {
    id: 'turbo',
    nama: 'Pertamax Turbo',
    jenis: 'bensin',
    nabati: 0,
    harga: 19_600,
    grup: DIJUAL,
  },
  {
    id: 'biosolar',
    nama: 'Biosolar subsidi (B50)',
    jenis: 'solar',
    nabati: 50,
    harga: 6_800,
    grup: DIJUAL,
  },
  {
    id: 'dexlite',
    nama: 'Dexlite (B50)',
    jenis: 'solar',
    nabati: 50,
    harga: 23_700,
    grup: DIJUAL,
  },
  {
    id: 'dex',
    nama: 'Pertamina Dex (B50)',
    jenis: 'solar',
    nabati: 50,
    harga: 25_200,
    grup: DIJUAL,
  },

  // What the subsidised fuels would cost at their "harga keekonomian": the
  // price the government compensates Pertamina against. Pertalite Rp18.102
  // in October 2026 (Ministry of Finance, 13 November 2026); subsidised
  // diesel "above Rp21.000".
  {
    id: 'pertalite-asli',
    nama: 'Pertalite, harga keekonomian',
    jenis: 'bensin',
    nabati: 0,
    harga: 18_100,
    grup: TANPA_SUBSIDI,
  },
  {
    id: 'biosolar-asli',
    nama: 'Biosolar (B50), harga keekonomian',
    jenis: 'solar',
    nabati: 50,
    harga: 21_500,
    grup: TANPA_SUBSIDI,
  },

  // Pump prices abroad on 16 November 2026 (GlobalPetrolPrices), RON 95 and
  // diesel, at Rp18.250 a US dollar and Rp14.160 a Singapore dollar. The
  // blend is left as sold in Indonesia: only the price is borrowed.
  {
    id: 'vn',
    nama: 'Vietnam, RON 95',
    jenis: 'bensin',
    nabati: 0,
    harga: 15_000,
    grup: TETANGGA,
  },
  {
    id: 'my',
    nama: 'Malaysia, RON 95 tanpa subsidi',
    jenis: 'bensin',
    nabati: 0,
    harga: 17_300,
    grup: TETANGGA,
  },
  {
    id: 'th',
    nama: 'Thailand, Gasohol 95',
    jenis: 'bensin',
    nabati: 0,
    harga: 21_100,
    grup: TETANGGA,
  },
  {
    id: 'ph',
    nama: 'Filipina, RON 95',
    jenis: 'bensin',
    nabati: 0,
    harga: 22_600,
    grup: TETANGGA,
  },
  {
    id: 'sg',
    nama: 'Singapura, RON 95',
    jenis: 'bensin',
    nabati: 0,
    harga: 45_600,
    grup: TETANGGA,
  },
  {
    id: 'ph-solar',
    nama: 'Filipina, solar',
    jenis: 'solar',
    nabati: 50,
    harga: 25_700,
    grup: TETANGGA,
  },
  {
    id: 'sg-solar',
    nama: 'Singapura, solar',
    jenis: 'solar',
    nabati: 50,
    harga: 51_100,
    grup: TETANGGA,
  },
];

/**
 * What a tonne of CO₂e costs, rupiah: to offset on the Indonesian carbon
 * exchange (the average of everything traded there so far), under carbon
 * prices set by law, and to have it removed from the air for good (the
 * market average CDR.fyi reports, $340). November 2026 exchange rates.
 */
export const HARGA_KARBON: readonly {nama: string; nilai: number}[] = [
  {nama: 'Tanpa offset', nilai: 0},
  {nama: 'Pajak karbon Indonesia (UU HPP, belum berlaku)', nilai: 30_000},
  {nama: 'Bursa karbon Indonesia, rata-rata', nilai: 50_000},
  {nama: 'Pajak karbon Singapura', nilai: 640_000},
  {nama: 'Izin emisi Uni Eropa', nilai: 1_650_000},
  {nama: 'Penghilangan karbon permanen', nilai: 6_200_000},
];

export const bbmOf = (id: string): Bbm => BBM.find((b) => b.id === id)!;

export type Campuran = {nama: string; jenis: Jenis; nabati: number};

export const CAMPURAN: readonly Campuran[] = [
  {nama: 'Bensin murni (E0)', jenis: 'bensin', nabati: 0},
  {nama: 'E5', jenis: 'bensin', nabati: 5},
  {nama: 'E10', jenis: 'bensin', nabati: 10},
  {nama: 'E20', jenis: 'bensin', nabati: 20},
  {nama: 'E85', jenis: 'bensin', nabati: 85},
  {nama: 'Etanol murni (E100)', jenis: 'bensin', nabati: 100},
  {nama: 'Solar murni (B0)', jenis: 'solar', nabati: 0},
  {nama: 'B20', jenis: 'solar', nabati: 20},
  {nama: 'B35', jenis: 'solar', nabati: 35},
  {nama: 'B40', jenis: 'solar', nabati: 40},
  {nama: 'B50', jenis: 'solar', nabati: 50},
  {nama: 'Biodiesel murni (B100)', jenis: 'solar', nabati: 100},
];

/**
 * Life-cycle emissions of a biofuel as a share of the fossil fuel it
 * replaces. The first three are the default savings of RED II, Annex V
 * (70%, 45% and 19%), which leave land-use change out. The last adds it, as
 * modelled by GLOBIOM (Valin et al., 2015): 285 g CO₂e/MJ against 94.
 */
export const EMISI_NABATI: readonly {nama: string; nilai: number}[] = [
  {nama: 'Netral karbon (anggapan ideal)', nilai: 0},
  {nama: 'Etanol tebu', nilai: 30},
  {nama: 'Biodiesel sawit, metana limbah ditangkap', nilai: 55},
  {nama: 'Biodiesel sawit, kolam limbah terbuka', nilai: 81},
  {nama: 'Biodiesel sawit + alih fungsi lahan', nilai: 300},
];

/** The biofuel assumed when the reader switches between petrol and diesel. */
export const EMISI_NABATI_AWAL: Record<Jenis, number> = {bensin: 30, solar: 81};

/**
 * Carbon intensity of electricity, g CO₂e per kWh generated. Power plant
 * types are the life-cycle medians of IPCC AR5 WG3, Annex III (2014). The
 * national average is Ember's for 2024, which is life-cycle too: Ember's
 * factors include upstream methane, supply chain and manufacturing.
 *
 * Jawa–Madura–Bali is the life-cycle assessment of Nugroho et al. (2022) on
 * 2018 data: 1.06 kg CO₂e per kWh distributed, of 126.55 TWh distributed and
 * 138.50 TWh sent out by the plants, so 970 g per kWh before the grid loss
 * this model adds itself.
 *
 * The grids of the larger islands are the operating margins (column 5) of
 * Kepmen ESDM 163.K/HK.02/MEM.S/2021, on 2019 data, in t CO₂ per MWh. They
 * come from the ministry's inventory of direct emissions from burning fuel
 * at the plants, so they leave out mining, upstream methane and building
 * the plants, and understate a life-cycle figure. Barito is listed under
 * Kalimantan Tengah only in the decree.
 *
 * An operating margin is not a grid average. Under UNFCCC CDM TOOL07 (v7.0,
 * paras 2, 10(j), 46) it covers the plants whose output would change with a
 * project, and the simple OM leaves out low-cost/must-run plants: hydro,
 * geothermal, wind, solar, nuclear, low-cost biomass. The decree does not
 * say which OM method it used. Its denominator is net electricity delivered
 * to the grid (para 48), so the grid loss is still added, as for the rest.
 */
const RATA = 'Rata-rata';
const JARINGAN = 'Jaringan, ESDM 2019 (operating margin)';
const PEMBANGKIT = 'Jenis pembangkit';
export const SUMBER_LISTRIK: readonly {
  nama: string;
  nilai: number;
  grup: string;
}[] = [
  {nama: 'Rata-rata Indonesia', nilai: 680, grup: RATA},
  {nama: 'Jawa–Madura–Bali 2018, kajian daur hidup', nilai: 970, grup: RATA},
  {nama: 'Jawa–Madura–Bali', nilai: 800, grup: JARINGAN},
  {nama: 'Sumatera', nilai: 770, grup: JARINGAN},
  {nama: 'Sulawesi Selatan–Barat', nilai: 730, grup: JARINGAN},
  {nama: 'Sulawesi Utara–Gorontalo', nilai: 670, grup: JARINGAN},
  {nama: 'Mahakam, Kalimantan Timur', nilai: 1120, grup: JARINGAN},
  {nama: 'Barito, Kalimantan Tengah', nilai: 1200, grup: JARINGAN},
  {nama: 'Khatulistiwa, Kalimantan Barat', nilai: 1670, grup: JARINGAN},
  {nama: 'Jayapura, Papua', nilai: 500, grup: JARINGAN},
  {nama: 'PLTU batu bara', nilai: 820, grup: PEMBANGKIT},
  {nama: 'PLTG/PLTGU gas alam', nilai: 490, grup: PEMBANGKIT},
  {nama: 'PLTBm biomassa', nilai: 230, grup: PEMBANGKIT},
  {nama: 'PLTS skala besar', nilai: 48, grup: PEMBANGKIT},
  {nama: 'PLTS atap', nilai: 41, grup: PEMBANGKIT},
  {nama: 'PLTP panas bumi', nilai: 38, grup: PEMBANGKIT},
  {nama: 'PLTA air', nilai: 24, grup: PEMBANGKIT},
  {nama: 'PLTN nuklir', nilai: 12, grup: PEMBANGKIT},
  {nama: 'PLTB angin', nilai: 11, grup: PEMBANGKIT},
];

/**
 * PLN tariffs for the fourth quarter of 2026 and the ceiling for public
 * charging, before tax: the bill adds the regional street-lighting tax (PPJ)
 * and, for homes above 6,600 VA, VAT. Fuel prices already include their tax. Fast charging adds a service fee of at most Rp25.000 a session;
 * spread over 30 kWh that is about Rp830 a kWh.
 */
export type Tarif = {
  id: string;
  nama: string;
  nilai: number;
  /**
   * Tax on the bill, %. Homes pay the street-lighting tax (PPJ), taken here
   * as 3%; above 6,600 VA VAT comes on top, and the two together are taken as
   * 18%, which is what prepaid top-ups for a 7,700 VA wall charger in Depok
   * work out to (Rp500.000 buys 249,4 kWh). Public charging is taken as priced with
   * its tax.
   */
  pajak: number;
};

export const TARIF: readonly Tarif[] = [
  {id: 'rumah-kecil', nama: 'Rumah 1.300–2.200 VA', nilai: 1444.7, pajak: 3},
  {id: 'rumah', nama: 'Rumah 3.500–5.500 VA', nilai: 1699.53, pajak: 3},
  {
    id: 'wall-charger',
    nama: 'Rumah 6.600 VA ke atas, wall charger',
    nilai: 1699.53,
    pajak: 18,
  },
  {id: 'spklu', nama: 'SPKLU', nilai: 2466, pajak: 0},
  {
    id: 'spklu-cepat',
    nama: 'SPKLU cepat, dengan biaya layanan',
    nilai: 3300,
    pajak: 0,
  },
  {id: 'plts', nama: 'PLTS atap sendiri (anggap gratis)', nilai: 0, pajak: 0},
];

/**
 * Generators burning the combustion car's own fuel, by efficiency from the
 * fuel's energy to the electricity at the charger: a thought experiment, to
 * set the two engines side by side on the same fuel. Worked out from fuel
 * use per kWh at 32 MJ a litre of petrol and 36 of diesel:
 *
 * - A small petrol generator: Honda's EU2200i makes 1.8 kW for 3.2 hours on
 *   3.6 litres, 18%, and 11% at a quarter load.
 * - One of PLN's diesel plants: they burn 0.25–0.28 litres per gross kWh
 *   (36–40%), less what the plant uses itself and 8.5% grid loss. The US
 *   oil-fired fleet averaged 30.4% in 2023 on EIA's heat rates, which are
 *   net and on the higher heating value: about 32.5% on the lower.
 * - A diesel generator of a building, beside the charger: a Cummins C500 D5
 *   is 39% at full load and 35% at half.
 * - The newest engine power plant: a Wärtsilä 50DF on liquid fuel is 48.2%
 *   at the generator terminals, less the grid loss.
 */
export const GENSET: readonly {nama: string; nilai: number}[] = [
  {nama: 'Genset bensin kecil', nilai: 15},
  {nama: 'PLTD PLN', nilai: 32},
  {nama: 'Genset diesel gedung', nilai: 35},
  {nama: 'Pembangkit bermesin diesel terbaru', nilai: 45},
];

/** What the electric car's electricity is, as the computation takes it. */
export type Listrik = {
  /** Price before tax, rupiah per kWh at the meter. */
  tarif: number;
  /** Tax on the bill, %. */
  pajak: number;
  /** g CO₂e per kWh generated (per kWh at the meter, from a generator). */
  grid: number;
  /** Lost between the power plant and the meter, %. */
  susut: number;
  /** How much faster than inflation it gets dearer, % per year. */
  naik: number;
};

/** Energy in a litre of the blend, MJ, and the biofuel's share of it, 0–1. */
function campuranOf(isian: Isian): {mjPerLiter: number; bagianNabati: number} {
  const mjFosil = MJ_PER_LITER[isian.jenis];
  const mjNabati =
    isian.jenis === 'bensin' ? MJ_PER_LITER.etanol : MJ_PER_LITER.fame;
  const campuran = isian.nabati / 100;
  const mjPerLiter = (1 - campuran) * mjFosil + campuran * mjNabati;
  return {mjPerLiter, bagianNabati: (campuran * mjNabati) / mjPerLiter};
}

/** Life-cycle emissions of the blend, g CO₂e per MJ. */
function gramPerMj(isian: Isian): number {
  const {bagianNabati} = campuranOf(isian);
  return (
    FOSIL_G_PER_MJ *
    (1 - bagianNabati + bagianNabati * (isian.emisiNabati / 100))
  );
}

/**
 * The electricity as entered, or, with a generator `genset` % efficient
 * (the generator post's thought experiment; 0: none), as made from the
 * combustion car's fuel: at the price of that fuel, which already carries
 * its tax, and rising with it. The efficiency reaches to the charger, so no
 * grid loss comes on top.
 */
export function listrik(isian: Isian, genset = 0): Listrik {
  if (genset <= 0) {
    return {
      tarif: isian.tarif,
      pajak: isian.pajakListrik,
      grid: isian.grid,
      susut: isian.susutJaringan,
      naik: isian.naikListrik,
    };
  }
  const efisiensi = genset / 100;
  const kwhPerLiter = (campuranOf(isian).mjPerLiter * efisiensi) / 3.6;
  return {
    tarif: isian.hargaBbm / kwhPerLiter,
    pajak: 0,
    grid: (gramPerMj(isian) * 3.6) / efisiensi,
    susut: 0,
    naik: isian.naikBbm,
  };
}

/** The body a car is drawn with; a hatchback when none is given. */
export type Bentuk = 'hatchback' | 'sedan' | 'mpv' | 'van';

export type MobilIce = {
  nama: string;
  kmL: number;
  harga: number;
  /** The fuel most owners fill it with. */
  bbm: string;
  bentuk?: Bentuk;
};

export type MobilEv = {
  nama: string;
  kwh100: number;
  baterai: number;
  harga: number;
  bentuk?: Bentuk;
};

/**
 * Starting points, not measurements, listed by price. Prices are
 * on-the-road list prices from late 2026, rounded. Consumption is for mixed
 * driving: for combustion cars the midpoint of Indonesian media tests in
 * town and on the toll road, rounded down; for electric cars a WLTP-like
 * figure, since the published eco-run tests come out far lower than daily
 * use.
 */
export const MOBIL_ICE: readonly MobilIce[] = [
  {nama: 'Daihatsu Ayla 1.0 M', kmL: 18, harga: 141e6, bbm: 'pertalite'},
  {nama: 'Toyota Agya / Daihatsu Ayla 1.2', kmL: 17, harga: 182e6, bbm: 'pertalite'},
  {nama: 'Daihatsu Sigra / Toyota Calya 1.2', kmL: 15, harga: 186e6, bbm: 'pertalite', bentuk: 'mpv'},
  {nama: 'Daihatsu Gran Max Blind Van 1.5', kmL: 12, harga: 195e6, bbm: 'pertalite', bentuk: 'van'},
  {nama: 'Honda Brio Satya', kmL: 16, harga: 207e6, bbm: 'pertalite'},
  {nama: 'Daihatsu Rocky 1.0 turbo', kmL: 17, harga: 270e6, bbm: 'pertamax'},
  {nama: 'Toyota Avanza 1.5', kmL: 13, harga: 282e6, bbm: 'pertalite', bentuk: 'mpv'},
  {nama: 'Honda WR-V', kmL: 15, harga: 285e6, bbm: 'pertamax'},
  {nama: 'Toyota Rush / Daihatsu Terios', kmL: 12, harga: 290e6, bbm: 'pertalite'},
  {nama: 'Honda WR-V RS Honda Sensing', kmL: 15, harga: 324e6, bbm: 'pertamax'},
  {nama: 'Mitsubishi Xpander', kmL: 13, harga: 348e6, bbm: 'pertalite', bentuk: 'mpv'},
  {nama: 'Honda HR-V 1.5', kmL: 14, harga: 389e6, bbm: 'pertamax'},
  {nama: 'Toyota Kijang Innova Zenix 2.0', kmL: 13, harga: 438e6, bbm: 'pertamax', bentuk: 'mpv'},
  {nama: 'Toyota Kijang Innova 2.4 diesel', kmL: 13, harga: 439e6, bbm: 'biosolar', bentuk: 'mpv'},
  {nama: 'Toyota Kijang Innova Zenix Hybrid', kmL: 17, harga: 475e6, bbm: 'pertamax', bentuk: 'mpv'},
  {nama: 'Toyota Fortuner 2.8 diesel', kmL: 10, harga: 647e6, bbm: 'dexlite'},
  {nama: 'Mitsubishi Pajero Sport diesel', kmL: 10, harga: 679e6, bbm: 'dexlite'},
  {nama: 'Toyota Alphard 2.5 XE', kmL: 9, harga: 1288e6, bbm: 'pertamax', bentuk: 'mpv'},
];

export const MOBIL_EV: readonly MobilEv[] = [
  {nama: 'Wuling Aira EV Standard Range', kwh100: 10, baterai: 16.2, harga: 155e6},
  {nama: 'BYD Atto 1 Dynamic', kwh100: 13, baterai: 30.1, harga: 210e6},
  {nama: 'Wuling Air EV Lite 200', kwh100: 10.5, baterai: 17.3, harga: 214e6},
  {nama: 'VinFast VF 3, dengan baterai', kwh100: 11.5, baterai: 18.6, harga: 230e6},
  {nama: 'Geely EX2 Pro', kwh100: 12, baterai: 40.8, harga: 240e6},
  {nama: 'BYD Atto 1 Premium', kwh100: 13.5, baterai: 38.9, harga: 245e6},
  {nama: 'Chery Q Pure', kwh100: 13.5, baterai: 42.7, harga: 250e6},
  {nama: 'Wuling Air EV Lite 300', kwh100: 11, baterai: 26.7, harga: 251e6},
  {nama: 'Chery Q Rizz', kwh100: 13.5, baterai: 42.7, harga: 270e6},
  {nama: 'Geely EX2 Max', kwh100: 12, baterai: 40.8, harga: 270e6},
  {nama: 'Jaecoo J5 EV Standard', kwh100: 14.5, baterai: 60.9, harga: 280e6},
  {nama: 'Wuling BinguoEV', kwh100: 12.5, baterai: 31.9, harga: 289e6},
  {nama: 'Wuling Mitra EV Blind Van', kwh100: 16, baterai: 41.9, harga: 328e6, bentuk: 'van'},
  {nama: 'Jaecoo J5 EV Premium', kwh100: 14.5, baterai: 60.9, harga: 330e6},
  {nama: 'BYD Dolphin', kwh100: 14, baterai: 44.9, harga: 369e6},
  {nama: 'BYD Atto 3', kwh100: 16, baterai: 49.9, harga: 415e6},
  {nama: 'Wuling Cloud EV', kwh100: 14.5, baterai: 50.6, harga: 415e6},
  {nama: 'BYD M6', kwh100: 15.5, baterai: 71.8, harga: 435e6, bentuk: 'mpv'},
  {nama: 'Chery J6', kwh100: 18, baterai: 65.7, harga: 560e6},
  {nama: 'Hyundai Ioniq 5 Long Range', kwh100: 17, baterai: 72.6, harga: 851e6},
  {nama: 'BYD Seal', kwh100: 17, baterai: 82.6, harga: 869e6, bentuk: 'sedan'},
  {nama: 'BYD Sealion 7', kwh100: 20, baterai: 82.6, harga: 879e6},
  {nama: 'Danza D9', kwh100: 21, baterai: 115, harga: 1080e6, bentuk: 'mpv'},
];

/* ---------------------------------------------------------------------------
 * Defaults and limits
 * ------------------------------------------------------------------------ */

export const AWAL: Isian = {
  kmTahun: 15_000,
  tahun: 10,

  jenis: 'bensin',
  kmL: 16,
  nabati: 0,
  emisiNabati: EMISI_NABATI_AWAL.bensin,
  hargaBbm: 10_000,
  hargaIce: 207_000_000,
  servisIce: 4_000_000,
  pajakIce: 1.5,
  susutIce: 9,

  kwh100: 13,
  baterai: 30.1,
  grid: 680,
  tarif: 1699.53,
  // A 7,700 VA home wall charger: PPN plus PPJ, as measured from prepaid
  // top-ups. Homes up to 6,600 VA pay PPJ only: 2.4% in Jakarta, more in
  // most other places.
  pajakListrik: 18,
  hargaEv: 210_000_000,
  servisEv: 1_500_000,
  pajakEv: 0,
  susutEv: 20,

  // Most cars bought on credit are insured all risk for the length of the
  // loan, commonly up to five years. The table is the same for both cars;
  // its top is about 10% above its bottom, which is where insurers say they
  // put electric cars.
  asuransiTahun: 5,
  premiEv: 10,

  rugiCas: 10,
  susutJaringan: 8.5,
  buatMobil: 7,
  buatBaterai: 70,

  hargaKarbon: 50_000,

  inflasi: 3,
  naikBbm: 0,
  naikListrik: 0,

  // Global Solar Atlas puts Jakarta at about 1,310 kWh per kWp a year. A
  // 550 Wp panel measures about 2.6 m²; with room around it, 5 m² per kWp.
  // Installers quote Rp12–15 million per kWp for a home system.
  hasilSurya: 3.6,
  luasSurya: 5,
  hargaSurya: 14_000_000,
};

/**
 * Pairs of cars a buyer would weigh against each other: about the same
 * price and the same kind of car. Everything else is as in `AWAL`, which is
 * one of them.
 */
export type Kelas = {
  id: string;
  nama: string;
  /** The two cars, as listed beside the name. */
  pasang: string;
  /** The heading it is listed under. */
  grup: string;
  isian: Isian;
};

const PENUMPANG = 'Mobil penumpang';
export const NIAGA = 'Kendaraan niaga';

function pasangan(ice: string, ev: string, lain: Partial<Isian> = {}): Isian {
  const a = MOBIL_ICE.find((m) => m.nama === ice)!;
  const b = MOBIL_EV.find((m) => m.nama === ev)!;
  const bbm = bbmOf(a.bbm);
  return {
    ...AWAL,
    jenis: bbm.jenis,
    kmL: a.kmL,
    hargaIce: a.harga,
    nabati: bbm.nabati,
    hargaBbm: bbm.harga,
    emisiNabati: EMISI_NABATI_AWAL[bbm.jenis],
    kwh100: b.kwh100,
    baterai: b.baterai,
    hargaEv: b.harga,
    ...lain,
  };
}

export const KELAS: readonly Kelas[] = [
  // The cheapest new car of each kind: city cars.
  {
    id: 'entry',
    nama: 'Kelas entry',
    pasang: 'Ayla 1.0 dan Aira EV',
    grup: PENUMPANG,
    isian: pasangan('Daihatsu Ayla 1.0 M', 'Wuling Aira EV Standard Range'),
  },
  // Honda Brio Satya and BYD Atto 1 Dynamic: small hatchbacks. The defaults.
  {
    id: 'bawah',
    nama: 'Kelas bawah',
    pasang: 'Brio Satya dan Atto 1',
    grup: PENUMPANG,
    isian: AWAL,
  },
  // Small SUVs. From this class up the petrol car runs on Pertamax.
  {
    id: 'menengah-bawah',
    nama: 'Kelas menengah bawah',
    pasang: 'Rocky 1.0 turbo dan Chery Q',
    grup: PENUMPANG,
    isian: pasangan('Daihatsu Rocky 1.0 turbo', 'Chery Q Rizz'),
  },
  // Compact SUVs.
  {
    id: 'menengah',
    nama: 'Kelas menengah',
    pasang: 'WR-V RS dan Jaecoo J5 EV',
    grup: PENUMPANG,
    isian: pasangan('Honda WR-V RS Honda Sensing', 'Jaecoo J5 EV Premium'),
  },
  // Seven-seat MPVs.
  {
    id: 'menengah-atas',
    nama: 'Kelas menengah atas',
    pasang: 'Innova Zenix dan BYD M6',
    grup: PENUMPANG,
    isian: pasangan('Toyota Kijang Innova Zenix 2.0', 'BYD M6'),
  },
  // Large SUVs.
  {
    id: 'atas',
    nama: 'Kelas atas',
    pasang: 'Fortuner dan Chery J6',
    grup: PENUMPANG,
    isian: pasangan('Toyota Fortuner 2.8 diesel', 'Chery J6'),
  },
  // Chauffeured MPVs.
  {
    id: 'mewah',
    nama: 'Kelas mewah',
    pasang: 'Alphard dan Danza D9',
    grup: PENUMPANG,
    isian: pasangan('Toyota Alphard 2.5 XE', 'Danza D9'),
  },
  // Delivery vans, which cover about 100 km a day: an assumption, there
  // being no Indonesian figure for it.
  {
    id: 'blind-van',
    nama: 'Blind van',
    pasang: 'Gran Max dan Mitra EV',
    grup: NIAGA,
    isian: pasangan(
      'Daihatsu Gran Max Blind Van 1.5',
      'Wuling Mitra EV Blind Van',
      {kmTahun: 30_000},
    ),
  },
];

/**
 * The bodies to draw for a set of numbers: those of the listed cars the
 * numbers still describe, and a hatchback for a car that is not on a list.
 */
export function bentukDari(isian: Isian): Record<'ice' | 'ev', Bentuk> {
  const ice = MOBIL_ICE.find(
    (m) => m.kmL === isian.kmL && m.harga === isian.hargaIce,
  );
  const ev = MOBIL_EV.find(
    (m) =>
      m.kwh100 === isian.kwh100 &&
      m.baterai === isian.baterai &&
      m.harga === isian.hargaEv,
  );
  return {ice: ice?.bentuk ?? 'hatchback', ev: ev?.bentuk ?? 'hatchback'};
}

/** The pair the numbers are, untouched, if they are one. */
export function kelasDari(isian: Isian): Kelas | undefined {
  return KELAS.find((k) =>
    (Object.keys(AWAL) as Kunci[]).every((kunci) => isian[kunci] === k.isian[kunci]),
  );
}

/** What a typed or linked value is held to. */
export const BATAS: Record<KunciAngka, readonly [number, number]> = {
  kmTahun: [1_000, 100_000],
  tahun: [1, 30],
  kmL: [3, 60],
  nabati: [0, 100],
  emisiNabati: [0, 400],
  hargaBbm: [0, 100_000],
  hargaIce: [0, 20e9],
  servisIce: [0, 100e6],
  pajakIce: [0, 10],
  susutIce: [0, 50],
  kwh100: [5, 60],
  baterai: [5, 250],
  grid: [0, 2000],
  tarif: [0, 20_000],
  pajakListrik: [0, 30],
  hargaEv: [0, 20e9],
  servisEv: [0, 100e6],
  pajakEv: [0, 10],
  susutEv: [0, 50],
  asuransiTahun: [0, 30],
  premiEv: [-50, 100],
  rugiCas: [0, 40],
  susutJaringan: [0, 30],
  buatMobil: [0, 30],
  buatBaterai: [0, 300],
  hargaKarbon: [0, 20e6],
  inflasi: [0, 20],
  naikBbm: [-10, 20],
  naikListrik: [-10, 20],
  hasilSurya: [1, 7],
  luasSurya: [2, 15],
  hargaSurya: [0, 100e6],
};

export function jepit(kunci: KunciAngka, nilai: number): number {
  const [min, max] = BATAS[kunci];
  return Math.min(max, Math.max(min, nilai));
}

/* ---------------------------------------------------------------------------
 * The computation
 * ------------------------------------------------------------------------ */

export type Sisi = 'ice' | 'ev';

export type Hasil = {
  /** Distance over the whole period, km. */
  jarak: number;

  /** Litres of the blend burnt per km. */
  literPerKm: number;
  /** Share of the blend's energy that comes from the biofuel, 0–1. */
  bagianNabati: number;
  /** The electricity as the computation took it. */
  listrik: Listrik;
  /** kWh drawn at the meter per km. */
  kwhMeterPerKm: number;
  /** kWh generated at the plant per km. */
  kwhPembangkitPerKm: number;

  /** Emissions, g CO₂e per km, averaged over the period. */
  emisi: {
    ice: {buat: number; fosil: number; nabati: number; total: number};
    ev: {buat: number; baterai: number; listrik: number; total: number};
  };
  /** Emissions of driving alone, g CO₂e per km. */
  jalan: Record<Sisi, number>;
  /** Emissions of building the car, tonnes CO₂e. */
  pabrik: Record<Sisi, number>;
  /** Distance after which the electric car has made up for its battery. */
  impasEmisiKm: number | undefined;
  /** Grid intensity at which both cars emit the same over the period. */
  impasGrid: number;

  /** Cost over the period, rupiah. */
  biaya: Record<
    Sisi,
    {
      susut: number;
      energi: number;
      servis: number;
      pajak: number;
      asuransi: number;
      total: number;
    }
  >;
  /** Energy cost alone at today's prices, rupiah per km. */
  energiPerKm: Record<Sisi, number>;
  /** What offsetting every tonne emitted over the period costs, rupiah. */
  offset: Record<Sisi, number>;
  /**
   * The year in which the cheaper car changes, if it does within 30 years,
   * and which one is cheaper from then on.
   */
  impasBiaya: {tahun: number; murah: Sisi} | undefined;
};

/** Total emissions after a distance, tonnes CO₂e. */
export function emisiSampai(hasil: Hasil, sisi: Sisi, km: number): number {
  return hasil.pabrik[sisi] + (hasil.jalan[sisi] * km) / 1e6;
}

/**
 * What the car sells for after `tahun` years, in today's rupiah: the price
 * falls by the depreciation rate each year, and the rupiah it is paid in is
 * worth less by the inflation rate.
 */
export function hargaJual(isian: Isian, sisi: Sisi, tahun: number): number {
  const harga = sisi === 'ice' ? isian.hargaIce : isian.hargaEv;
  const susut = (sisi === 'ice' ? isian.susutIce : isian.susutEv) / 100;
  return harga * ((1 - susut) / (1 + isian.inflasi / 100)) ** tahun;
}

/**
 * The all-risk premium for year `ke` of ownership, counted from 0, in today's
 * rupiah. The sum insured is what the car is worth at the start of that
 * year, in the rupiah of then: the table's bands are in those.
 */
export function premi(isian: Isian, sisi: Sisi, ke: number): number {
  const harga = sisi === 'ice' ? isian.hargaIce : isian.hargaEv;
  const susut = (sisi === 'ice' ? isian.susutIce : isian.susutEv) / 100;
  const tarif =
    tarifPremi(harga * (1 - susut) ** ke) *
    (ke > USIA_PREMI ? 1 + PREMI_TUA / 100 : 1) *
    (sisi === 'ev' ? 1 + isian.premiEv / 100 : 1);
  return (tarif / 100) * hargaJual(isian, sisi, ke);
}

/**
 * Premiums paid until a year, in today's rupiah: a share of a year's premium
 * for part of a year, so that the running total has no steps.
 */
export function asuransiSampai(isian: Isian, sisi: Sisi, tahun: number): number {
  const akhir = Math.min(tahun, isian.asuransiTahun);
  let total = 0;
  for (let ke = 0; ke < akhir; ke++) {
    total += premi(isian, sisi, ke) * Math.min(1, akhir - ke);
  }
  return total;
}

/**
 * Years' worth of today's energy bill paid over `tahun` years, when the
 * price rises by `naik` % a year over inflation: the integral of the price.
 */
export function tahunEnergi(naik: number, tahun: number): number {
  const laju = Math.log(1 + naik / 100);
  return Math.abs(laju) < 1e-9 ? tahun : (Math.exp(laju * tahun) - 1) / laju;
}

/** Energy paid for until a year, in today's rupiah. */
function energiSampai(isian: Isian, hasil: Hasil, sisi: Sisi, tahun: number): number {
  const naik = sisi === 'ice' ? isian.naikBbm : hasil.listrik.naik;
  return hasil.energiPerKm[sisi] * isian.kmTahun * tahunEnergi(naik, tahun);
}

/**
 * What owning the car has cost if it is sold after `tahun` years, in today's
 * rupiah: the value it lost, plus energy, service, tax and insurance until
 * then.
 */
export function biayaSampai(isian: Isian, hasil: Hasil, sisi: Sisi, tahun: number): number {
  const harga = sisi === 'ice' ? isian.hargaIce : isian.hargaEv;
  const servis = sisi === 'ice' ? isian.servisIce : isian.servisEv;
  const pajak = pajakTahunan(isian, sisi);
  return (
    harga -
    hargaJual(isian, sisi, tahun) +
    energiSampai(isian, hasil, sisi, tahun) +
    tahun * (servis + pajak) +
    asuransiSampai(isian, sisi, tahun)
  );
}

export function compute(isian: Isian, genset = 0): Hasil {
  const jarak = isian.kmTahun * isian.tahun;

  // Combustion: the stated consumption is on pure fossil fuel. A blend holds
  // less energy per litre, so the car burns more litres of it.
  const {mjPerLiter, bagianNabati} = campuranOf(isian);
  const mjPerKm = MJ_PER_LITER[isian.jenis] / isian.kmL;
  const literPerKm = mjPerKm / mjPerLiter;

  const fosil = mjPerKm * (1 - bagianNabati) * FOSIL_G_PER_MJ;
  const nabati =
    mjPerKm * bagianNabati * FOSIL_G_PER_MJ * (isian.emisiNabati / 100);

  // Electric: from the dashboard figure back to the meter, then to the plant.
  const sumber = listrik(isian, genset);
  const kwhMeterPerKm = isian.kwh100 / 100 / (1 - isian.rugiCas / 100);
  const kwhPembangkitPerKm = kwhMeterPerKm / (1 - sumber.susut / 100);
  const emisiListrik = kwhPembangkitPerKm * sumber.grid;

  const pabrik = {
    ice: isian.buatMobil,
    ev: isian.buatMobil + (isian.baterai * isian.buatBaterai) / 1000,
  };
  const jalan = {ice: fosil + nabati, ev: emisiListrik};
  const perKm = (ton: number) => (ton * 1e6) / jarak;

  const emisi = {
    ice: {
      buat: perKm(pabrik.ice),
      fosil,
      nabati,
      total: perKm(pabrik.ice) + fosil + nabati,
    },
    ev: {
      buat: perKm(isian.buatMobil),
      baterai: perKm(pabrik.ev - isian.buatMobil),
      listrik: emisiListrik,
      total: perKm(pabrik.ev) + emisiListrik,
    },
  };

  const selisihJalan = jalan.ice - jalan.ev;
  const impasEmisiKm =
    selisihJalan > 0
      ? ((pabrik.ev - pabrik.ice) * 1e6) / selisihJalan
      : undefined;
  const impasGrid =
    (jalan.ice - perKm(pabrik.ev - pabrik.ice)) / kwhPembangkitPerKm;

  const energiPerKm = {
    ice: literPerKm * isian.hargaBbm,
    ev: kwhMeterPerKm * sumber.tarif * (1 + sumber.pajak / 100),
  };

  const hasil: Hasil = {
    jarak,
    literPerKm,
    bagianNabati,
    listrik: sumber,
    kwhMeterPerKm,
    kwhPembangkitPerKm,
    emisi,
    jalan,
    pabrik,
    impasEmisiKm,
    impasGrid,
    biaya: undefined as unknown as Hasil['biaya'],
    energiPerKm,
    offset: {
      ice: ((emisi.ice.total * jarak) / 1e6) * isian.hargaKarbon,
      ev: ((emisi.ev.total * jarak) / 1e6) * isian.hargaKarbon,
    },
    impasBiaya: undefined,
  };

  const rincian = (sisi: Sisi) => {
    const harga = sisi === 'ice' ? isian.hargaIce : isian.hargaEv;
    const bagian = {
      susut: harga - hargaJual(isian, sisi, isian.tahun),
      energi: energiSampai(isian, hasil, sisi, isian.tahun),
      servis: (sisi === 'ice' ? isian.servisIce : isian.servisEv) * isian.tahun,
      pajak: pajakTahunan(isian, sisi) * isian.tahun,
      asuransi: asuransiSampai(isian, sisi, isian.tahun),
    };
    return {
      ...bagian,
      total:
        bagian.susut +
        bagian.energi +
        bagian.servis +
        bagian.pajak +
        bagian.asuransi,
    };
  };
  hasil.biaya = {ice: rincian('ice'), ev: rincian('ev')};

  // The first year, after the first months, in which the cheaper car changes.
  const selisih = (tahun: number) =>
    biayaSampai(isian, hasil, 'ev', tahun) -
    biayaSampai(isian, hasil, 'ice', tahun);
  const LANGKAH = 0.05;
  for (let tahun = 0.5; tahun < 30; tahun += LANGKAH) {
    const kini = selisih(tahun);
    const nanti = selisih(tahun + LANGKAH);
    if (kini !== 0 && Math.sign(kini) !== Math.sign(nanti)) {
      hasil.impasBiaya = {
        tahun: tahun + (LANGKAH * kini) / (kini - nanti),
        murah: kini > 0 ? 'ev' : 'ice',
      };
      break;
    }
  }

  return hasil;
}

/* ---------------------------------------------------------------------------
 * Rooftop solar
 * ------------------------------------------------------------------------ */

/** One panel of the kind homes get today, kWp. */
export const PANEL_KWP = 0.55;
/** Life-cycle emissions of rooftop solar, g CO₂e per kWh (IPCC AR5). */
export const SURYA_G_PER_KWH = 41;
/** A small car seen from above, metres: something to hold the roof against. */
export const MOBIL_M = {panjang: 4, lebar: 1.7} as const;

export type Surya = {
  /** What the car draws in a year, kWh at the meter. */
  kwhTahun: number;
  /** Panels needed to make that much in a year, kWp. */
  kwp: number;
  /** Roof they take up, m². */
  luas: number;
  /** The same in whole panels. */
  panel: number;
  /** What installing them costs, rupiah. */
  biaya: number;
  /** The electricity bill they replace, rupiah a year at today's price. */
  hematTahun: number;
  /** Emissions of the electric car charged from them, g CO₂e per km. */
  emisi: number;
};

/**
 * The rooftop solar that makes, over a year, as much electricity as the
 * electric car draws. Nothing is lost in the grid: the panels are at the
 * meter.
 */
export function surya(isian: Isian, hasil: Hasil): Surya {
  const kwhTahun = hasil.kwhMeterPerKm * isian.kmTahun;
  const kwp = kwhTahun / (isian.hasilSurya * 365);
  return {
    kwhTahun,
    kwp,
    luas: kwp * isian.luasSurya,
    panel: Math.ceil(kwp / PANEL_KWP - 1e-9),
    biaya: kwp * isian.hargaSurya,
    hematTahun:
      kwhTahun * hasil.listrik.tarif * (1 + hasil.listrik.pajak / 100),
    emisi:
      hasil.emisi.ev.buat +
      hasil.emisi.ev.baterai +
      hasil.kwhMeterPerKm * SURYA_G_PER_KWH,
  };
}
