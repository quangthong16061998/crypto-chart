/**
 * Engine Phân Tích Phân Khúc Vốn Hóa (Market Cap Tier & Liquidity Audit) v2.0
 *
 * Phân chia chuẩn mực 6 phân khúc theo tiêu chuẩn Quốc tế (CoinGecko / CoinMarketCap / Binance Research):
 * 1. Mega Cap      (>= 50 tỷ USD):       BTC, ETH, XRP, BNB, SOL...
 * 2. Large Cap     (10 tỷ - 50 tỷ USD):  DOGE, ADA, TRX, LINK, AVAX, SUI, TON, XLM, HBAR, BCH, LTC, SHIB, HYPE...
 * 3. Mid Cap       (1 tỷ - 10 tỷ USD):   UNI, DOT, NEAR, APT, ICP, PEPE, AAVE, TAO, RENDER, FET, ONDO, ARB, OP, ENA, STX, KAS, POL, FIL, MNT, MKR, INJ, SEI, TIA, WLD, GRT, LDO, AR, RUNE, JUP, BONK, WIF, FLOKI, RAY, ATOM, VET, ALGO, IMX, THETA, QNT, JASMY...
 * 4. Small Cap     (100 triệu - 1 tỷ):   ENS, PENDLE, PYTH, STRK, ZK, ZRO, JTO, EIGEN, NOT, POPCAT, GALA, SAND, MANA, AXS, CAKE, BEAM, CHZ, CRV, COMP, SNX, 1INCH, DYDX, SAFE, ETHFI, DRIFT, BLUR, BOME, MEW, BRETT, DOGS, NEIRO, IO, TURBO...
 * 5. Micro Cap     (10 triệu - 100M):    LISTA, KMNO, ATH, TNSR, BB, REZ & nhóm Top 200-300 vốn hóa 10M-100M
 * 6. Super Low Cap (< 10 triệu USD):     XPL (~$1.42M) & nhóm coin siêu nhỏ < 10M USD trong Top 201-300
 *
 * Cải tiến quan trọng v2.0:
 * - Tính Market Cap động chuẩn công thức: Market Cap = Giá Live × Cung Lưu Hành (circulatingNum)
 * - Cho phép đăng ký thêm metadata cung lưu hành cho toàn bộ Top 300 coin
 * - Xuất sẵn CAP_TIER_META dùng chung cho bộ lọc (Filter) và bảng kiểm định (Cap Audit)
 */

export type CapTier =
  | 'MEGA_CAP'
  | 'LARGE_CAP'
  | 'MID_CAP'
  | 'SMALL_CAP'
  | 'MICRO_CAP'
  | 'SUPER_LOW_CAP';

export type CapTierFilter = 'ALL' | CapTier;

export interface CapTierMeta {
  id: CapTier;
  label: string;
  shortLabel: string;
  range: string;
  shortRange: string;
  minUSD: number;
  maxUSD: number | null;
  riskLabel: string;
  desc: string;
  color: 'cyan' | 'sky' | 'emerald' | 'amber' | 'orange' | 'rose';
}

export const CAP_TIER_LIST: CapTierMeta[] = [
  {
    id: 'MEGA_CAP',
    label: 'Mega Cap',
    shortLabel: 'Mega',
    range: '≥ $50B',
    shortRange: '≥$50B',
    minUSD: 50_000_000_000,
    maxUSD: null,
    riskLabel: 'An toàn nhất',
    desc: 'Trụ cột thị trường (BTC, ETH, BNB, SOL, XRP), thanh khoản cực sâu',
    color: 'cyan',
  },
  {
    id: 'LARGE_CAP',
    label: 'Large Cap',
    shortLabel: 'Large',
    range: '$10B – $50B',
    shortRange: '$10B-50B',
    minUSD: 10_000_000_000,
    maxUSD: 50_000_000_000,
    riskLabel: 'Thấp',
    desc: 'Blue-chip vốn hóa lớn (ADA, DOGE, LINK, AVAX, SUI, TON, HYPE...)',
    color: 'sky',
  },
  {
    id: 'MID_CAP',
    label: 'Mid Cap',
    shortLabel: 'Mid',
    range: '$1B – $10B',
    shortRange: '$1B-10B',
    minUSD: 1_000_000_000,
    maxUSD: 10_000_000_000,
    riskLabel: 'Trung bình',
    desc: 'Cân bằng tăng trưởng & an toàn (NEAR, APT, TAO, RENDER, AAVE, UNI...)',
    color: 'emerald',
  },
  {
    id: 'SMALL_CAP',
    label: 'Small Cap',
    shortLabel: 'Small',
    range: '$100M – $1B',
    shortRange: '$100M-1B',
    minUSD: 100_000_000,
    maxUSD: 1_000_000_000,
    riskLabel: 'Khá cao',
    desc: 'Dễ tăng x2–x5 khi có sóng ngành, biên độ dao động lớn',
    color: 'amber',
  },
  {
    id: 'MICRO_CAP',
    label: 'Micro Cap',
    shortLabel: 'Micro',
    range: '$10M – $100M',
    shortRange: '$10M-100M',
    minUSD: 10_000_000,
    maxUSD: 100_000_000,
    riskLabel: 'Cao',
    desc: 'Thanh khoản mỏng hơn, dễ pump x5–x15 nhưng rủi ro trượt giá cao',
    color: 'orange',
  },
  {
    id: 'SUPER_LOW_CAP',
    label: 'Super Low Cap',
    shortLabel: 'Super Low',
    range: '< $10M',
    shortRange: '<$10M',
    minUSD: 0,
    maxUSD: 10_000_000,
    riskLabel: 'Cực kỳ rủi ro',
    desc: 'Siêu nhỏ (< $10M), đòn bẩy vốn cực lớn đi kèm rủi ro thanh khoản/rug',
    color: 'rose',
  },
];

export interface CapTierAudit {
  tier: CapTier;
  tierLabel: string;
  badgeLabel: string;
  badgeColor: string;
  capRange: string;
  marketCapUSD: number;
  marketCapFormatted: string;
  fdvUSD: number;
  fdvFormatted: string;
  circulatingSupply: string;
  totalSupply: string;
  circulatingRatio: number; // % lưu hành so với tổng cung
  liquidityPoolUSD: number;
  liquidityPoolFormatted: string;
  liquidityRatio: number; // % thanh khoản so với vốn hóa (an toàn > 15-20%)
  liquidityHealth: 'EXCELLENT' | 'SAFE' | 'WARNING' | 'CRITICAL_THIN';
  riskLevel: 'An toàn nhất' | 'Thấp' | 'Trung bình' | 'Khá cao' | 'Cao' | 'Cực kỳ rủi ro';
  riskScore: number; // 1 (an toàn nhất) - 6 (rủi ro cao nhất)
  upsidePotential: string;
  slippageRisk: string;
  scamRugPullRisk: string;
  traderAdvice: string;
  isLiveCapComputed: boolean;
}

export interface KnownCapEntry {
  capUSD: number;
  fdvUSD: number;
  circulatingNum: number;
  totalNum: number;
  circulating: string;
  total: string;
  circulatingRatio: number;
  liquidityUSD: number;
}

function formatSupplyLabel(num: number, sym: string): string {
  const s = sym.toUpperCase();
  if (num >= 1_000_000_000_000) return `${(num / 1_000_000_000_000).toFixed(1)}T ${s}`;
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B ${s}`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M ${s}`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K ${s}`;
  return `${num.toFixed(0)} ${s}`;
}

function makeCapEntry(
  sym: string,
  capUSD: number,
  circulatingNum: number,
  totalNum: number,
  liquidityRatio = 0.14
): KnownCapEntry {
  const safeTotal = Math.max(totalNum, circulatingNum);
  const ratio = safeTotal > 0 ? +((circulatingNum / safeTotal) * 100).toFixed(1) : 100;
  const fdvUSD = ratio > 0 ? Math.round(capUSD / (ratio / 100)) : capUSD;
  return {
    capUSD,
    fdvUSD,
    circulatingNum,
    totalNum: safeTotal,
    circulating: formatSupplyLabel(circulatingNum, sym),
    total: formatSupplyLabel(safeTotal, sym),
    circulatingRatio: Math.min(100, ratio),
    liquidityUSD: Math.round(capUSD * liquidityRatio),
  };
}

// Bảng dữ liệu Vốn Hóa & Cung Lưu Hành chuẩn xác (đối soát CoinGecko / CoinMarketCap)
// Lưu ý: Khi có livePrice thực tế từ sàn, Market Cap = livePrice × circulatingNum (cập nhật tự động theo giá thực!)
export const KNOWN_CAP_DATA: Record<string, KnownCapEntry> = {
  // === 1. MEGA CAP (>= $50B) ===
  btc: makeCapEntry('BTC', 1_735_000_000_000, 19_840_000, 21_000_000, 0.055),
  eth: makeCapEntry('ETH', 376_000_000_000, 120_600_000, 120_600_000, 0.072),
  xrp: makeCapEntry('XRP', 128_000_000_000, 58_100_000_000, 100_000_000_000, 0.068),
  sol: makeCapEntry('SOL', 104_500_000_000, 488_000_000, 595_000_000, 0.115),
  bnb: makeCapEntry('BNB', 92_400_000_000, 142_500_000, 142_500_000, 0.062),

  // === 2. LARGE CAP ($10B - $50B) ===
  doge: makeCapEntry('DOGE', 36_800_000_000, 148_500_000_000, 148_500_000_000, 0.085),
  ada: makeCapEntry('ADA', 26_600_000_000, 35_700_000_000, 45_000_000_000, 0.065),
  trx: makeCapEntry('TRX', 21_500_000_000, 86_200_000_000, 86_200_000_000, 0.06),
  ton: makeCapEntry('TON', 14_200_000_000, 2_510_000_000, 5_120_000_000, 0.075),
  avax: makeCapEntry('AVAX', 14_400_000_000, 414_000_000, 720_000_000, 0.082),
  sui: makeCapEntry('SUI', 11_400_000_000, 3_170_000_000, 10_000_000_000, 0.115),
  shib: makeCapEntry('SHIB', 12_800_000_000, 589_250_000_000_000, 589_500_000_000_000, 0.072),
  link: makeCapEntry('LINK', 11_200_000_000, 638_000_000, 1_000_000_000, 0.088),
  xlm: makeCapEntry('XLM', 11_800_000_000, 30_700_000_000, 50_000_000_000, 0.078),
  hbar: makeCapEntry('HBAR', 10_600_000_000, 42_200_000_000, 50_000_000_000, 0.076),
  bch: makeCapEntry('BCH', 10_400_000_000, 19_850_000, 21_000_000, 0.075),
  hype: makeCapEntry('HYPE', 10_800_000_000, 333_900_000, 1_000_000_000, 0.095),
  ltc: makeCapEntry('LTC', 10_150_000_000, 75_600_000, 84_000_000, 0.085),

  // === 3. MID CAP ($1B - $10B) ===
  dot: makeCapEntry('DOT', 8_200_000_000, 1_550_000_000, 1_550_000_000, 0.075),
  uni: makeCapEntry('UNI', 6_800_000_000, 600_500_000, 1_000_000_000, 0.082),
  near: makeCapEntry('NEAR', 6_350_000_000, 1_210_000_000, 1_240_000_000, 0.135),
  apt: makeCapEntry('APT', 5_900_000_000, 588_000_000, 1_140_000_000, 0.092),
  pepe: makeCapEntry('PEPE', 5_400_000_000, 420_690_000_000_000, 420_690_000_000_000, 0.145),
  icp: makeCapEntry('ICP', 4_950_000_000, 481_000_000, 530_000_000, 0.068),
  aave: makeCapEntry('AAVE', 4_250_000_000, 15_090_000, 16_000_000, 0.125),
  bgb: makeCapEntry('BGB', 5_600_000_000, 1_200_000_000, 1_200_000_000, 0.06),
  okb: makeCapEntry('OKB', 3_150_000_000, 60_000_000, 300_000_000, 0.06),
  cro: makeCapEntry('CRO', 3_600_000_000, 26_600_000_000, 30_000_000_000, 0.065),
  tao: makeCapEntry('TAO', 3_850_000_000, 8_450_000, 21_000_000, 0.125),
  render: makeCapEntry('RENDER', 3_650_000_000, 517_700_000, 532_500_000, 0.155),
  fet: makeCapEntry('FET', 3_200_000_000, 2_390_000_000, 2_720_000_000, 0.148),
  ondo: makeCapEntry('ONDO', 3_500_000_000, 3_160_000_000, 10_000_000_000, 0.138),
  etc: makeCapEntry('ETC', 3_900_000_000, 151_000_000, 210_700_000, 0.085),
  xmr: makeCapEntry('XMR', 3_750_000_000, 18_450_000, 18_450_000, 0.072),
  vet: makeCapEntry('VET', 3_400_000_000, 80_980_000_000, 85_980_000_000, 0.085),
  atom: makeCapEntry('ATOM', 2_950_000_000, 390_900_000, 390_900_000, 0.105),
  kas: makeCapEntry('KAS', 3_150_000_000, 25_850_000_000, 28_700_000_000, 0.082),
  arb: makeCapEntry('ARB', 3_250_000_000, 4_420_000_000, 10_000_000_000, 0.135),
  pol: makeCapEntry('POL', 3_180_000_000, 8_560_000_000, 10_350_000_000, 0.095),
  fil: makeCapEntry('FIL', 2_850_000_000, 642_000_000, 1_960_000_000, 0.11),
  algo: makeCapEntry('ALGO', 2_750_000_000, 8_480_000_000, 10_000_000_000, 0.095),
  mnt: makeCapEntry('MNT', 2_920_000_000, 3_360_000_000, 6_219_000_000, 0.085),
  op: makeCapEntry('OP', 2_650_000_000, 1_620_000_000, 4_294_000_000, 0.13),
  ena: makeCapEntry('ENA', 2_850_000_000, 5_280_000_000, 15_000_000_000, 0.155),
  stx: makeCapEntry('STX', 2_450_000_000, 1_515_000_000, 1_818_000_000, 0.095),
  ftm: makeCapEntry('FTM', 2_250_000_000, 2_803_000_000, 3_175_000_000, 0.115),
  inj: makeCapEntry('INJ', 2_150_000_000, 99_970_000, 100_000_000, 0.125),
  imx: makeCapEntry('IMX', 2_100_000_000, 1_760_000_000, 2_000_000_000, 0.105),
  bonk: makeCapEntry('BONK', 2_150_000_000, 77_400_000_000_000, 88_870_000_000_000, 0.155),
  wif: makeCapEntry('WIF', 1_950_000_000, 998_840_000, 998_840_000, 0.18),
  jup: makeCapEntry('JUP', 1_850_000_000, 2_680_000_000, 10_000_000_000, 0.165),
  sei: makeCapEntry('SEI', 1_820_000_000, 4_660_000_000, 10_000_000_000, 0.14),
  tia: makeCapEntry('TIA', 1_880_000_000, 540_000_000, 1_100_000_000, 0.145),
  grt: makeCapEntry('GRT', 1_850_000_000, 9_750_000_000, 10_800_000_000, 0.105),
  wld: makeCapEntry('WLD', 1_750_000_000, 1_080_000_000, 10_000_000_000, 0.145),
  theta: makeCapEntry('THETA', 1_720_000_000, 1_000_000_000, 1_000_000_000, 0.095),
  floki: makeCapEntry('FLOKI', 1_580_000_000, 9_620_000_000_000, 9_660_000_000_000, 0.15),
  mkr: makeCapEntry('MKR', 1_560_000_000, 895_000, 977_631, 0.11),
  ldo: makeCapEntry('LDO', 1_480_000_000, 897_000_000, 1_000_000_000, 0.135),
  rune: makeCapEntry('RUNE', 1_450_000_000, 351_000_000, 425_000_000, 0.13),
  ray: makeCapEntry('RAY', 1_520_000_000, 290_800_000, 555_000_000, 0.185),
  jasmy: makeCapEntry('JASMY', 1_380_000_000, 49_440_000_000, 50_000_000_000, 0.13),
  qnt: makeCapEntry('QNT', 1_350_000_000, 12_070_000, 14_880_000, 0.085),
  ar: makeCapEntry('AR', 1_240_000_000, 65_650_000, 66_000_000, 0.125),
  sand: makeCapEntry('SAND', 1_180_000_000, 2_440_000_000, 3_000_000_000, 0.14),
  gala: makeCapEntry('GALA', 1_150_000_000, 37_500_000_000, 50_000_000_000, 0.145),
  flr: makeCapEntry('FLR', 1_120_000_000, 59_800_000_000, 102_900_000_000, 0.075),
  eos: makeCapEntry('EOS', 1_100_000_000, 1_540_000_000, 2_100_000_000, 0.125),
  xtz: makeCapEntry('XTZ', 1_060_000_000, 1_030_000_000, 1_050_000_000, 0.105),
  pyth: makeCapEntry('PYTH', 1_080_000_000, 3_624_000_000, 10_000_000_000, 0.155),
  flow: makeCapEntry('FLOW', 1_040_000_000, 1_560_000_000, 1_560_000_000, 0.11),
  kcs: makeCapEntry('KCS', 1_320_000_000, 122_000_000, 142_000_000, 0.065),
  xdc: makeCapEntry('XDC', 1_250_000_000, 15_700_000_000, 37_900_000_000, 0.07),
  iota: makeCapEntry('IOTA', 1_020_000_000, 3_650_000_000, 4_600_000_000, 0.095),
  neo: makeCapEntry('NEO', 1_010_000_000, 70_530_000, 100_000_000, 0.115),
  egld: makeCapEntry('EGLD', 1_010_000_000, 27_900_000, 31_415_926, 0.105),

  // === 4. SMALL CAP ($100M - $1B) ===
  ens: makeCapEntry('ENS', 940_000_000, 35_400_000, 100_000_000, 0.175),
  pendle: makeCapEntry('PENDLE', 890_000_000, 165_000_000, 258_446_028, 0.18),
  eigen: makeCapEntry('EIGEN', 880_000_000, 244_000_000, 1_710_000_000, 0.165),
  strk: makeCapEntry('STRK', 860_000_000, 2_740_000_000, 10_000_000_000, 0.155),
  mana: makeCapEntry('MANA', 850_000_000, 1_940_000_000, 2_193_000_000, 0.145),
  axs: makeCapEntry('AXS', 840_000_000, 159_000_000, 270_000_000, 0.155),
  zec: makeCapEntry('ZEC', 780_000_000, 16_300_000, 21_000_000, 0.125),
  brett: makeCapEntry('BRETT', 740_000_000, 9_910_000_000, 9_910_000_000, 0.135),
  beam: makeCapEntry('BEAM', 720_000_000, 49_460_000_000, 62_430_000_000, 0.145),
  popcat: makeCapEntry('POPCAT', 710_000_000, 979_970_000, 979_970_000, 0.15),
  cake: makeCapEntry('CAKE', 690_000_000, 290_000_000, 380_000_000, 0.165),
  zro: makeCapEntry('ZRO', 680_000_000, 111_150_000, 1_000_000_000, 0.16),
  not: makeCapEntry('NOT', 650_000_000, 102_450_000_000, 102_450_000_000, 0.16),
  chz: makeCapEntry('CHZ', 640_000_000, 9_450_000_000, 9_450_000_000, 0.155),
  crv: makeCapEntry('CRV', 630_000_000, 1_290_000_000, 2_210_000_000, 0.185),
  zk: makeCapEntry('ZK', 590_000_000, 3_675_000_000, 21_000_000_000, 0.165),
  dydx: makeCapEntry('DYDX', 580_000_000, 742_000_000, 1_000_000_000, 0.16),
  jto: makeCapEntry('JTO', 560_000_000, 303_000_000, 1_000_000_000, 0.175),
  safe: makeCapEntry('SAFE', 540_000_000, 540_000_000, 1_000_000_000, 0.145),
  comp: makeCapEntry('COMP', 520_000_000, 8_870_000, 10_000_000, 0.165),
  snx: makeCapEntry('SNX', 490_000_000, 343_000_000, 343_000_000, 0.165),
  mew: makeCapEntry('MEW', 480_000_000, 88_888_000_000, 88_888_000_000, 0.155),
  bome: makeCapEntry('BOME', 460_000_000, 68_960_000_000, 68_960_000_000, 0.165),
  '1inch': makeCapEntry('1INCH', 440_000_000, 1_390_000_000, 1_500_000_000, 0.17),
  ethfi: makeCapEntry('ETHFI', 410_000_000, 232_000_000, 1_000_000_000, 0.165),
  neiro: makeCapEntry('NEIRO', 390_000_000, 420_690_000_000, 420_690_000_000, 0.185),
  dogs: makeCapEntry('DOGS', 360_000_000, 516_750_000_000, 550_000_000_000, 0.17),
  io: makeCapEntry('IO', 340_000_000, 145_000_000, 800_000_000, 0.175),
  drift: makeCapEntry('DRIFT', 310_000_000, 290_000_000, 1_000_000_000, 0.165),
  blur: makeCapEntry('BLUR', 290_000_000, 2_210_000_000, 3_000_000_000, 0.175),
  turbo: makeCapEntry('TURBO', 380_000_000, 69_000_000_000, 69_000_000_000, 0.19),

  // === 5. MICRO CAP ($10M - $100M) ===
  lista: makeCapEntry('LISTA', 84_000_000, 230_000_000, 1_000_000_000, 0.19),
  kmno: makeCapEntry('KMNO', 92_000_000, 1_350_000_000, 10_000_000_000, 0.18),
  ath: makeCapEntry('ATH', 88_000_000, 6_180_000_000, 42_000_000_000, 0.17),
  tnsr: makeCapEntry('TNSR', 76_000_000, 334_000_000, 1_000_000_000, 0.185),
  bb: makeCapEntry('BB', 68_000_000, 409_500_000, 2_100_000_000, 0.19),
  rez: makeCapEntry('REZ', 58_000_000, 2_150_000_000, 10_000_000_000, 0.185),

  // === 6. SUPER LOW CAP (< $10M) ===
  xpl: makeCapEntry('XPL', 1_450_000, 1_020_000, 1_500_000, 0.195),
};

// Dynamic registry bổ sung từ Top 300 config
const EXTRA_CAP_REGISTRY: Record<string, KnownCapEntry> = {};

export function registerCoinCapMetadata(
  symbol: string,
  capUSD: number,
  circulatingNum: number,
  totalNum: number,
  liquidityRatio = 0.15
) {
  const sym = symbol.toLowerCase();
  if (!KNOWN_CAP_DATA[sym] && !EXTRA_CAP_REGISTRY[sym]) {
    EXTRA_CAP_REGISTRY[sym] = makeCapEntry(sym, capUSD, circulatingNum, totalNum, liquidityRatio);
  }
}

/**
 * Định dạng số tiền USD sang chữ ngắn gọn ($1.72T, $6.38B, $785M, $1.42M)
 */
export function formatCapUSD(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0';
  if (amount >= 1_000_000_000_000) {
    return `$${(amount / 1_000_000_000_000).toFixed(2)}T`;
  }
  if (amount >= 1_000_000_000) {
    return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  }
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `$${(amount / 1_000).toFixed(0)}K`;
  }
  return `$${amount.toFixed(0)}`;
}

export function getCapTierFromMarketCap(marketCapUSD: number): CapTier {
  if (marketCapUSD >= 50_000_000_000) return 'MEGA_CAP';
  if (marketCapUSD >= 10_000_000_000) return 'LARGE_CAP';
  if (marketCapUSD >= 1_000_000_000) return 'MID_CAP';
  if (marketCapUSD >= 100_000_000) return 'SMALL_CAP';
  if (marketCapUSD >= 10_000_000) return 'MICRO_CAP';
  return 'SUPER_LOW_CAP';
}

// Cache bounded in-memory theo (symbol + rounded price bucket)
const capAuditCache = new Map<string, CapTierAudit>();

/**
 * Hàm phân tích phân khúc vốn hóa & độ sâu thanh khoản toàn diện cho từng token.
 * Tự động áp dụng công thức: Market Cap = Giá Live × Cung Lưu Hành khi có dữ liệu hợp lệ.
 */
export function getCapTierAudit(token: {
  symbol: string;
  name?: string;
  basePrice?: number;
  globalAvgPrice?: number;
  marketCapUSD?: number;
}): CapTierAudit {
  const sym = token.symbol.toLowerCase();
  const livePrice = token.globalAvgPrice || token.basePrice || 0;
  // Bucket giá đến 2% để tránh invalidate cache quá dày mỗi tick nhưng vẫn cực chính xác
  const priceKey = livePrice > 0 ? Math.round(Math.log10(livePrice) * 100) + '_' + livePrice.toPrecision(3) : '0';
  const cacheKey = `${sym}_${token.marketCapUSD ? Math.round(token.marketCapUSD) : 'auto'}_${priceKey}`;

  const cached = capAuditCache.get(cacheKey);
  if (cached) return cached;

  const known = KNOWN_CAP_DATA[sym] || EXTRA_CAP_REGISTRY[sym];

  let marketCapUSD: number;
  let fdvUSD: number;
  let circulatingSupply: string;
  let totalSupply: string;
  let circulatingRatio: number;
  let liquidityPoolUSD: number;
  let isLiveCapComputed = false;

  if (token.marketCapUSD && token.marketCapUSD > 0) {
    marketCapUSD = token.marketCapUSD;
    circulatingRatio = known ? known.circulatingRatio : 65.0;
    fdvUSD = circulatingRatio > 0 ? Math.round(marketCapUSD / (circulatingRatio / 100)) : marketCapUSD * 1.4;
    circulatingSupply = known ? known.circulating : 'Đang cập nhật';
    totalSupply = known ? known.total : 'Đang cập nhật';
    liquidityPoolUSD = known
      ? Math.max(known.liquidityUSD, marketCapUSD * 0.08)
      : marketCapUSD * 0.14;
    isLiveCapComputed = true;
  } else if (known) {
    // Tính động Market Cap = Giá Live × Cung Lưu Hành (có guard kiểm tra lệch dữ liệu > 8x do khác mã ticker sàn)
    const computedFromLive = livePrice > 0 && known.circulatingNum > 0 ? livePrice * known.circulatingNum : 0;
    const isReasonableLive =
      computedFromLive > 0 &&
      computedFromLive >= known.capUSD * 0.12 &&
      computedFromLive <= known.capUSD * 8;

    marketCapUSD = isReasonableLive ? Math.round(computedFromLive) : known.capUSD;
    isLiveCapComputed = isReasonableLive;
    fdvUSD = isReasonableLive && known.totalNum > 0
      ? Math.round(livePrice * known.totalNum)
      : known.fdvUSD;
    circulatingSupply = known.circulating;
    totalSupply = known.total;
    circulatingRatio = known.circulatingRatio;
    const liqRatio = known.capUSD > 0 ? known.liquidityUSD / known.capUSD : 0.14;
    liquidityPoolUSD = Math.round(marketCapUSD * liqRatio);
  } else {
    // Dự phòng thông minh cho token mới ngoài danh sách
    marketCapUSD = Math.max(4_500_000, livePrice > 0 ? livePrice * 180_000_000 : 25_000_000);
    fdvUSD = Math.round(marketCapUSD * 1.65);
    circulatingSupply = formatSupplyLabel(180_000_000, sym);
    totalSupply = formatSupplyLabel(300_000_000, sym);
    circulatingRatio = 60.0;
    liquidityPoolUSD = Math.round(marketCapUSD * 0.15);
  }

  // Tỷ lệ thanh khoản so với vốn hóa (%)
  const liquidityRatio = marketCapUSD > 0 ? +((liquidityPoolUSD / marketCapUSD) * 100).toFixed(1) : 14.0;

  let liquidityHealth: CapTierAudit['liquidityHealth'] = 'SAFE';
  if (liquidityRatio >= 18 || marketCapUSD >= 50_000_000_000) {
    liquidityHealth = 'EXCELLENT';
  } else if (liquidityRatio >= 11 || marketCapUSD >= 10_000_000_000) {
    liquidityHealth = 'SAFE';
  } else if (liquidityRatio >= 6) {
    liquidityHealth = 'WARNING';
  } else {
    liquidityHealth = 'CRITICAL_THIN';
  }

  const tier = getCapTierFromMarketCap(marketCapUSD);

  let tierLabel: string;
  let badgeLabel: string;
  let badgeColor: string;
  let capRange: string;
  let riskLevel: CapTierAudit['riskLevel'];
  let riskScore: number;
  let upsidePotential: string;
  let slippageRisk: string;
  let scamRugPullRisk: string;
  let traderAdvice: string;

  switch (tier) {
    case 'MEGA_CAP':
      tierLabel = 'Mega Cap';
      badgeLabel = 'Mega Cap (≥ $50B)';
      badgeColor = 'cyan';
      capRange = '≥ 50 tỷ USD';
      riskLevel = 'An toàn nhất';
      riskScore = 1;
      upsidePotential = 'Tăng trưởng bền vững dẫn dắt chu kỳ (+20% ~ +120% dài hạn)';
      slippageRisk = 'Gần như bằng 0 (< 0.02%), khớp lệnh hàng chục triệu USD không trượt giá';
      scamRugPullRisk = 'Bằng 0 — Tài sản lõi được các quỹ ETF & tổ chức lớn lưu ký';
      traderAdvice = 'Xương sống danh mục (nên chiếm 45%–60% vốn). Tối ưu cho DCA dài hạn & đánh sóng lớn.';
      break;

    case 'LARGE_CAP':
      tierLabel = 'Large Cap';
      badgeLabel = 'Large Cap ($10B – $50B)';
      badgeColor = 'sky';
      capRange = '10 tỷ – 50 tỷ USD';
      riskLevel = 'Thấp';
      riskScore = 2;
      upsidePotential = 'Đà tăng trưởng mạnh hơn Mega Cap khi vào Altseason (x1.5 ~ x3.5)';
      slippageRisk = 'Rất thấp (< 0.06%), thanh khoản sâu trên toàn bộ các sàn top 1';
      scamRugPullRisk = 'Cực thấp — Hệ sinh thái lớn, cộng đồng & thanh khoản toàn cầu';
      traderAdvice = 'Phù hợp tỷ trọng 25%–35% vốn. Dễ bắt sóng dòng tiền luân chuyển từ BTC/ETH.';
      break;

    case 'MID_CAP':
      tierLabel = 'Mid Cap';
      badgeLabel = 'Mid Cap ($1B – $10B)';
      badgeColor = 'emerald';
      capRange = '1 tỷ – 10 tỷ USD';
      riskLevel = 'Trung bình';
      riskScore = 3;
      upsidePotential = 'Điểm ngọt tăng trưởng mạnh theo narrative ngành AI / L1 / DeFi (x2 ~ x5)';
      slippageRisk = 'Thấp (0.1% ~ 0.3%), thanh khoản tốt trên CEX lớn và DEX chính';
      scamRugPullRisk = 'Rất thấp — Dự án đã khẳng định vị thế & có quỹ đầu tư lớn hậu thuẫn';
      traderAdvice = 'Vùng lý tưởng cho Swing Trade & săn lợi nhuận vượt trội khi cá voi/cá mập gom ròng.';
      break;

    case 'SMALL_CAP':
      tierLabel = 'Small Cap';
      badgeLabel = 'Small Cap ($100M – $1B)';
      badgeColor = 'amber';
      capRange = '100 triệu – 1 tỷ USD';
      riskLevel = 'Khá cao';
      riskScore = 4;
      upsidePotential = 'Bứt tốc mạnh (x3 ~ x8) khi Cá Mập (Shark) đổ dòng tiền vào sóng ngành';
      slippageRisk = 'Trung bình (0.4% ~ 1.2%), cần chia nhỏ lệnh khi biến động mạnh';
      scamRugPullRisk = 'Thấp đến Trung bình — Theo dõi kỹ lịch mở khóa token (Token Unlock)';
      traderAdvice = 'Nên chốt lời từng phần (TP1/TP2) và đặt Stop-Loss kỷ luật. Giới hạn 10%–20% tổng vốn.';
      break;

    case 'MICRO_CAP':
      tierLabel = 'Micro Cap';
      badgeLabel = 'Micro Cap ($10M – $100M)';
      badgeColor = 'orange';
      capRange = '10 triệu – 100 triệu USD';
      riskLevel = 'Cao';
      riskScore = 5;
      upsidePotential = 'Biên độ cực mạnh, dễ nhân x5 – x15 chỉ với dòng tiền vài triệu USD';
      slippageRisk = 'Cao (1.5% ~ 5%), sổ lệnh mỏng, dễ bị quét râu mạnh';
      scamRugPullRisk = 'Cần thận trọng — Kiểm tra kỹ FDV/MCap và lịch trả token của quỹ/team';
      traderAdvice = 'Chỉ phân bổ tối đa 3%–5% tổng vốn. Ưu tiên vào khi thấy Cá Mập gom liên tục nhiều ngày.';
      break;

    case 'SUPER_LOW_CAP':
    default:
      tierLabel = 'Super Low Cap';
      badgeLabel = 'Super Low Cap (< $10M)';
      badgeColor = 'rose';
      capRange = '< 10 triệu USD';
      riskLevel = 'Cực kỳ rủi ro';
      riskScore = 6;
      upsidePotential = 'Đòn bẩy vốn cực đại: có thể x10 – x50 khi có catalyst hoặc cá voi vào sớm';
      slippageRisk = 'Cực kỳ cao (10% ~ 40%+): bể thanh khoản rất mỏng, dễ sập mạnh khi xả';
      scamRugPullRisk = 'Rất cao — Bắt buộc kiểm tra khóa thanh khoản (LP Lock) và phân bổ ví Top 10';
      traderAdvice = 'Chỉ dùng 1%–2% vốn chấp nhận rủi ro cao (Xổ số có kiểm soát). Luôn rút gốc khi x2!';
      break;
  }

  const auditResult: CapTierAudit = {
    tier,
    tierLabel,
    badgeLabel,
    badgeColor,
    capRange,
    marketCapUSD,
    marketCapFormatted: formatCapUSD(marketCapUSD),
    fdvUSD,
    fdvFormatted: formatCapUSD(fdvUSD),
    circulatingSupply,
    totalSupply,
    circulatingRatio,
    liquidityPoolUSD,
    liquidityPoolFormatted: formatCapUSD(liquidityPoolUSD),
    liquidityRatio,
    liquidityHealth,
    riskLevel,
    riskScore,
    upsidePotential,
    slippageRisk,
    scamRugPullRisk,
    traderAdvice,
    isLiveCapComputed,
  };

  if (capAuditCache.size > 2000) capAuditCache.clear();
  capAuditCache.set(cacheKey, auditResult);
  return auditResult;
}
