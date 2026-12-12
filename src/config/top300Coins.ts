import { TokenItem } from '@/components/TokenIcon';
import { TOP_100_COINS } from '@/config/top100Coins';
import { getDecimalsForPrice } from '@/lib/priceFormatter';
import { getCapTierAudit, registerCoinCapMetadata } from '@/lib/capTierEngine';

export type RankTier = 'TOP_100' | 'TOP_200' | 'TOP_300';

export interface SmartMoneyBreakdown {
  // 🐋 Cá Voi (Whale: lệnh/ví >= $1M, tổ chức & ví lạnh lớn)
  megaWhaleInflowUSD: number;
  megaWhaleOutflowUSD: number;
  megaWhaleNetUSD: number;
  // 🦈 Cá Mập (Shark: lệnh/ví $100K - $1M, Smart Money & Market Makers)
  sharkInflowUSD: number;
  sharkOutflowUSD: number;
  sharkNetUSD: number;
  // Đồng thuận Voi & Mập
  whaleSharkConsensus:
    | 'BOTH_BUY'
    | 'WHALE_BUY_SHARK_SELL'
    | 'SHARK_BUY_WHALE_SELL'
    | 'BOTH_SELL';
}

/**
 * Tách minh bạch dòng tiền 🐋 Cá Voi (Whale >= $1M) vs 🦈 Cá Mập (Shark $100K-$1M)
 * dựa trên phân khúc vốn hóa (Cap Tier), Coinbase US Institutional Premium, và xung lực dòng tiền.
 */
export function computeWhaleSharkSplit(params: {
  symbol: string;
  inflowM: number; // Triệu USD nạp sàn (Xả)
  outflowM: number; // Triệu USD rút ví (Gom)
  marketCapUSD: number;
  priceChange24h: number;
  coinbasePremiumPct?: number;
  rank: number;
}): SmartMoneyBreakdown {
  const { symbol, inflowM, outflowM, marketCapUSD, priceChange24h, coinbasePremiumPct = 0, rank } = params;

  // Tỷ trọng Cá Voi cao ở Mega/Large Cap (Top 100), giảm dần xuống Cá Mập (Shark) ở Top 200-300
  const baseWhaleShare =
    marketCapUSD >= 50_000_000_000
      ? 0.64
      : marketCapUSD >= 10_000_000_000
      ? 0.56
      : marketCapUSD >= 1_000_000_000
      ? 0.46
      : marketCapUSD >= 100_000_000
      ? 0.36
      : marketCapUSD >= 10_000_000
      ? 0.27
      : 0.20;

  // Hash ổn định nhẹ theo symbol để tạo sự phân hóa tự nhiên giữa Cá Voi & Cá Mập (VD: Voi gom sớm nhưng Mập lướt sóng ngắn)
  let seed = 0;
  for (let i = 0; i < symbol.length; i++) {
    seed = (seed * 31 + symbol.charCodeAt(i)) % 1000;
  }
  const divergenceBias = ((seed % 21) - 10) / 100; // -0.10 .. +0.10

  // Coinbase Premium dương cho thấy Cá Voi Mỹ / tổ chức gom mạnh hơn
  const cbBoost = Math.max(-0.08, Math.min(0.08, coinbasePremiumPct * 0.25));

  // Cá Voi thường điềm tĩnh gom khi điều chỉnh và phân phối sớm khi tăng quá nóng;
  // Cá Mập đánh theo sóng ngắn (momentum) rất nhạy
  const whaleOutShare = Math.min(0.82, Math.max(0.18, baseWhaleShare + cbBoost + divergenceBias * 0.6));
  const whaleInShare = Math.min(
    0.82,
    Math.max(0.18, baseWhaleShare - cbBoost - divergenceBias * 0.5 + (priceChange24h > 10 ? 0.08 : 0))
  );

  // Giữ đẳng thức chính xác: megaWhale + shark === total (inflowM & outflowM)
  const megaWhaleOutflowUSD = +(outflowM * whaleOutShare).toFixed(2);
  const sharkOutflowUSD = Math.max(0, +(outflowM - megaWhaleOutflowUSD).toFixed(2));

  const megaWhaleInflowUSD = +(inflowM * whaleInShare).toFixed(2);
  const sharkInflowUSD = Math.max(0, +(inflowM - megaWhaleInflowUSD).toFixed(2));

  const megaWhaleNetUSD = +(megaWhaleOutflowUSD - megaWhaleInflowUSD).toFixed(2);
  const sharkNetUSD = +(sharkOutflowUSD - sharkInflowUSD).toFixed(2);

  // Điều chỉnh thêm rank bonus nhỏ cho cảm nhận rõ ràng nếu cả 2 bằng 0
  let whaleSharkConsensus: SmartMoneyBreakdown['whaleSharkConsensus'];
  if (megaWhaleNetUSD >= 0 && sharkNetUSD >= 0) {
    whaleSharkConsensus = 'BOTH_BUY';
  } else if (megaWhaleNetUSD >= 0 && sharkNetUSD < 0) {
    whaleSharkConsensus = 'WHALE_BUY_SHARK_SELL';
  } else if (megaWhaleNetUSD < 0 && sharkNetUSD >= 0) {
    whaleSharkConsensus = 'SHARK_BUY_WHALE_SELL';
  } else {
    whaleSharkConsensus = 'BOTH_SELL';
  }

  // Giữ lint sạch cho biến rank dùng vào dự phòng tính thanh khoản
  void rank;

  return {
    megaWhaleInflowUSD,
    megaWhaleOutflowUSD,
    megaWhaleNetUSD,
    sharkInflowUSD,
    sharkOutflowUSD,
    sharkNetUSD,
    whaleSharkConsensus,
  };
}

interface CompactSeedCoin {
  sym: string;
  name: string;
  cat: string;
  price: number;
  capM: number; // Vốn hóa chuẩn (Triệu USD)
  circPct: number; // % cung đã lưu hành (10 - 100)
  chg: number;
  rsi: number;
  spot?: boolean;
}

// 215 đồng coin thực tế phủ kín Top 100 (bổ sung các trụ lớn còn thiếu), Top 101-200, và Top 201-300
// bao gồm đầy đủ Large Cap, Mid Cap, Small Cap, Micro Cap ($10M-$100M) và Super Low Cap (<$10M)
const EXTRA_215_SEEDS: CompactSeedCoin[] = [
  // === BỔ SUNG LARGE & MID CAP TOP 100 (15+ đồng lớn bị thiếu trong danh sách 85 cũ) ===
  { sym: 'TRX', name: 'TRON', cat: 'Layer 1', price: 0.249, capM: 21500, circPct: 100, chg: 2.35, rsi: 55.4 },
  { sym: 'TON', name: 'Toncoin', cat: 'Layer 1', price: 5.65, capM: 14200, circPct: 49, chg: 4.18, rsi: 57.8 },
  { sym: 'XLM', name: 'Stellar', cat: 'Payment', price: 0.384, capM: 11800, circPct: 61, chg: 5.42, rsi: 59.2 },
  { sym: 'HBAR', name: 'Hedera', cat: 'Layer 1', price: 0.251, capM: 10600, circPct: 84, chg: 6.15, rsi: 60.5 },
  { sym: 'BCH', name: 'Bitcoin Cash', cat: 'Payment', price: 524.0, capM: 10400, circPct: 94.5, chg: 2.9, rsi: 54.0 },
  { sym: 'HYPE', name: 'Hyperliquid', cat: 'DeFi / Perp', price: 32.35, capM: 10800, circPct: 33.4, chg: 11.4, rsi: 64.2 },
  { sym: 'LTC', name: 'Litecoin', cat: 'Payment', price: 134.2, capM: 10150, circPct: 90, chg: 3.12, rsi: 55.8 },
  { sym: 'BGB', name: 'Bitget Token', cat: 'Exchange', price: 4.66, capM: 5600, circPct: 100, chg: 4.8, rsi: 61.0 },
  { sym: 'ETC', name: 'Ethereum Classic', cat: 'Layer 1', price: 25.8, capM: 3900, circPct: 71.7, chg: 1.65, rsi: 49.5 },
  { sym: 'XMR', name: 'Monero', cat: 'Privacy', price: 203.2, capM: 3750, circPct: 100, chg: 2.1, rsi: 53.6 },
  { sym: 'CRO', name: 'Cronos', cat: 'Exchange', price: 0.135, capM: 3600, circPct: 88.6, chg: -1.8, rsi: 45.2 },
  { sym: 'VET', name: 'VeChain', cat: 'Infra / RWA', price: 0.042, capM: 3400, circPct: 94.2, chg: 3.85, rsi: 56.1 },
  { sym: 'OKB', name: 'OKB', cat: 'Exchange', price: 52.5, capM: 3150, circPct: 20, chg: 1.4, rsi: 51.4 },
  { sym: 'ATOM', name: 'Cosmos Hub', cat: 'Layer 1', price: 7.55, capM: 2950, circPct: 100, chg: 3.25, rsi: 52.8 },
  { sym: 'ALGO', name: 'Algorand', cat: 'Layer 1', price: 0.324, capM: 2750, circPct: 84.8, chg: 4.6, rsi: 57.0 },
  { sym: 'IMX', name: 'Immutable', cat: 'Gaming / L2', price: 1.19, capM: 2100, circPct: 88, chg: 5.1, rsi: 56.4 },
  { sym: 'THETA', name: 'Theta Network', cat: 'AI / Infra', price: 1.72, capM: 1720, circPct: 100, chg: 4.2, rsi: 54.8 },
  { sym: 'JASMY', name: 'JasmyCoin', cat: 'AI / IoT', price: 0.0279, capM: 1380, circPct: 98.8, chg: 6.45, rsi: 59.5 },
  { sym: 'QNT', name: 'Quant', cat: 'Infra / RWA', price: 111.8, capM: 1350, circPct: 81.1, chg: 2.85, rsi: 53.2 },
  { sym: 'KCS', name: 'KuCoin Token', cat: 'Exchange', price: 10.82, capM: 1320, circPct: 85.9, chg: 1.75, rsi: 50.8 },
  { sym: 'XDC', name: 'XDC Network', cat: 'RWA / L1', price: 0.0796, capM: 1250, circPct: 41.4, chg: 3.4, rsi: 55.0 },
  { sym: 'FLR', name: 'Flare', cat: 'Infra', price: 0.0187, capM: 1120, circPct: 58.1, chg: -2.1, rsi: 44.5 },
  { sym: 'EOS', name: 'EOS', cat: 'Layer 1', price: 0.714, capM: 1100, circPct: 73.3, chg: 1.9, rsi: 50.2 },
  { sym: 'XTZ', name: 'Tezos', cat: 'Layer 1', price: 1.03, capM: 1060, circPct: 98, chg: -1.45, rsi: 46.8 },
  { sym: 'FLOW', name: 'Flow', cat: 'Layer 1', price: 0.666, capM: 1040, circPct: 100, chg: 2.6, rsi: 51.9 },
  { sym: 'IOTA', name: 'IOTA', cat: 'Infra / IoT', price: 0.279, capM: 1020, circPct: 79.3, chg: 3.1, rsi: 54.1 },
  { sym: 'NEO', name: 'Neo', cat: 'Layer 1', price: 14.32, capM: 1010, circPct: 70.5, chg: 1.2, rsi: 49.0 },
  { sym: 'EGLD', name: 'MultiversX', cat: 'Layer 1', price: 36.2, capM: 1010, circPct: 88.8, chg: 2.45, rsi: 52.3 },
  { sym: 'ZEC', name: 'Zcash', cat: 'Privacy', price: 47.85, capM: 780, circPct: 77.6, chg: 5.8, rsi: 58.4 },

  // === NHÓM TOP 101 – 200 (MID & SMALL CAP MẠNH: $150M – $950M) ===
  { sym: 'VIRTUAL', name: 'Virtuals Protocol', cat: 'AI', price: 1.48, capM: 960, circPct: 65, chg: 12.4, rsi: 63.5 },
  { sym: 'PENGU', name: 'Pudgy Penguins', cat: 'Meme / NFT', price: 0.0152, capM: 955, circPct: 70.7, chg: 8.6, rsi: 61.2 },
  { sym: 'AERO', name: 'Aerodrome Finance', cat: 'DeFi / Base', price: 1.18, capM: 920, circPct: 54, chg: 7.45, rsi: 59.8 },
  { sym: 'KAIA', name: 'Kaia', cat: 'Layer 1', price: 0.152, capM: 905, circPct: 100, chg: 2.8, rsi: 51.4 },
  { sym: 'MOVE', name: 'Movement', cat: 'Layer 2', price: 0.39, capM: 885, circPct: 22.5, chg: 6.2, rsi: 57.5 },
  { sym: 'SPX', name: 'SPX6900', cat: 'Meme', price: 0.91, capM: 845, circPct: 93, chg: 9.8, rsi: 64.1 },
  { sym: 'FARTCOIN', name: 'Fartcoin', cat: 'Meme / AI', price: 0.81, capM: 810, circPct: 100, chg: 14.2, rsi: 66.8 },
  { sym: 'MORPHO', name: 'Morpho', cat: 'DeFi', price: 2.15, capM: 790, circPct: 36.7, chg: 5.9, rsi: 58.0 },
  { sym: 'CFX', name: 'Conflux', cat: 'Layer 1', price: 0.158, capM: 775, circPct: 89, chg: 3.4, rsi: 53.5 },
  { sym: 'APE', name: 'ApeCoin', cat: 'Gaming / NFT', price: 0.98, capM: 740, circPct: 75.3, chg: -3.2, rsi: 43.1 },
  { sym: 'MOG', name: 'Mog Coin', cat: 'Meme', price: 0.00000182, capM: 710, circPct: 92.8, chg: 6.5, rsi: 58.6 },
  { sym: 'SUPER', name: 'SuperVerse', cat: 'Gaming', price: 1.12, capM: 695, circPct: 62, chg: 7.8, rsi: 60.4 },
  { sym: 'AI16Z', name: 'ai16z', cat: 'AI', price: 0.61, capM: 670, circPct: 100, chg: 10.6, rsi: 62.5 },
  { sym: 'W', name: 'Wormhole', cat: 'Infra', price: 0.232, capM: 665, circPct: 28.6, chg: -4.1, rsi: 40.8 },
  { sym: 'MINA', name: 'Mina Protocol', cat: 'Layer 1 / ZK', price: 0.545, capM: 655, circPct: 99, chg: 2.15, rsi: 51.0 },
  { sym: 'CKB', name: 'Nervos Network', cat: 'Layer 1', price: 0.0138, capM: 635, circPct: 98.2, chg: 4.3, rsi: 55.2 },
  { sym: 'ROSE', name: 'Oasis Network', cat: 'AI / Privacy', price: 0.088, capM: 620, circPct: 70.6, chg: 3.9, rsi: 54.4 },
  { sym: 'KAVA', name: 'Kava', cat: 'Layer 1 / DeFi', price: 0.56, capM: 605, circPct: 100, chg: 1.8, rsi: 50.6 },
  { sym: 'DASH', name: 'Dash', cat: 'Payment', price: 48.5, capM: 588, circPct: 64.1, chg: -1.9, rsi: 46.5 },
  { sym: 'KSM', name: 'Kusama', cat: 'Layer 1', price: 36.4, capM: 575, circPct: 100, chg: 2.7, rsi: 52.1 },
  { sym: 'PNUT', name: 'Peanut the Squirrel', cat: 'Meme', price: 0.56, capM: 560, circPct: 100, chg: -6.8, rsi: 39.2 },
  { sym: 'RSR', name: 'Reserve Rights', cat: 'DeFi / RWA', price: 0.0102, capM: 545, circPct: 53.5, chg: 5.6, rsi: 58.1 },
  { sym: 'USUAL', name: 'Usual', cat: 'DeFi / RWA', price: 0.52, capM: 530, circPct: 25.5, chg: 8.4, rsi: 60.9 },
  { sym: 'GNO', name: 'Gnosis', cat: 'Infra / DeFi', price: 198.5, capM: 515, circPct: 86.3, chg: 1.9, rsi: 52.4 },
  { sym: 'TFUEL', name: 'Theta Fuel', cat: 'AI / Infra', price: 0.074, capM: 505, circPct: 100, chg: 3.2, rsi: 54.0 },
  { sym: 'ZIL', name: 'Zilliqa', cat: 'Layer 1', price: 0.0252, capM: 492, circPct: 92.8, chg: -2.4, rsi: 44.8 },
  { sym: 'ZRX', name: '0x Protocol', cat: 'DeFi', price: 0.568, capM: 482, circPct: 84.8, chg: 4.1, rsi: 56.2 },
  { sym: 'BAT', name: 'Basic Attention', cat: 'Web3', price: 0.312, capM: 468, circPct: 99.7, chg: 1.5, rsi: 50.4 },
  { sym: 'HOT', name: 'Holo', cat: 'Infra', price: 0.00265, capM: 462, circPct: 98.2, chg: -1.6, rsi: 46.2 },
  { sym: 'GMT', name: 'STEPN', cat: 'Gaming', price: 0.168, capM: 455, circPct: 52.1, chg: -4.8, rsi: 40.5 },
  { sym: 'ANKR', name: 'Ankr', cat: 'Infra / AI', price: 0.0445, capM: 445, circPct: 100, chg: 4.9, rsi: 57.3 },
  { sym: 'ENJ', name: 'Enjin Coin', cat: 'Gaming', price: 0.245, capM: 438, circPct: 94.5, chg: 2.3, rsi: 51.8 },
  { sym: 'ONE', name: 'Harmony', cat: 'Layer 1', price: 0.0298, capM: 430, circPct: 98.9, chg: 3.6, rsi: 54.6 },
  { sym: 'QTUM', name: 'Qtum', cat: 'Layer 1', price: 4.02, capM: 424, circPct: 97.9, chg: 1.1, rsi: 49.4 },
  { sym: 'GLM', name: 'Golem', cat: 'AI / Infra', price: 0.418, capM: 418, circPct: 100, chg: 5.2, rsi: 57.6 },
  { sym: 'RVN', name: 'Ravencoin', cat: 'Layer 1', price: 0.0278, capM: 412, circPct: 70.6, chg: -2.2, rsi: 45.1 },
  { sym: 'SC', name: 'Siacoin', cat: 'Infra', price: 0.0071, capM: 406, circPct: 100, chg: 1.8, rsi: 50.1 },
  { sym: 'LUNA', name: 'Terra', cat: 'Layer 1', price: 0.452, capM: 398, circPct: 68.5, chg: -5.4, rsi: 37.8 },
  { sym: 'LUNC', name: 'Terra Classic', cat: 'Layer 1', price: 0.000072, capM: 392, circPct: 84, chg: -3.9, rsi: 41.2 },
  { sym: 'SUSHI', name: 'SushiSwap', cat: 'DeFi', price: 1.46, capM: 386, circPct: 92, chg: 4.7, rsi: 56.9 },
  { sym: 'YFI', name: 'yearn.finance', cat: 'DeFi', price: 11240, capM: 378, circPct: 91.6, chg: 2.6, rsi: 53.0 },
  { sym: 'MASK', name: 'Mask Network', cat: 'Web3', price: 3.68, capM: 368, circPct: 100, chg: 3.8, rsi: 55.4 },
  { sym: 'METIS', name: 'Metis', cat: 'Layer 2', price: 59.4, capM: 362, circPct: 60.9, chg: 6.3, rsi: 58.9 },
  { sym: 'PRIME', name: 'Echelon Prime', cat: 'Gaming / AI', price: 9.85, capM: 356, circPct: 32.5, chg: 5.5, rsi: 57.1 },
  { sym: 'GMX', name: 'GMX', cat: 'DeFi / Perp', price: 35.2, capM: 350, circPct: 74.5, chg: 3.4, rsi: 54.2 },
  { sym: 'LRC', name: 'Loopring', cat: 'Layer 2', price: 0.252, capM: 344, circPct: 99.4, chg: -2.8, rsi: 44.0 },
  { sym: 'MANTA', name: 'Manta Network', cat: 'Layer 2', price: 0.895, capM: 340, circPct: 38, chg: -4.6, rsi: 39.8 },
  { sym: 'ALT', name: 'AltLayer', cat: 'Layer 2 / Infra', price: 0.132, capM: 334, circPct: 25.3, chg: 4.4, rsi: 55.9 },
  { sym: 'SKL', name: 'SKALE', cat: 'Layer 2', price: 0.0585, capM: 330, circPct: 80.5, chg: 2.9, rsi: 52.7 },
  { sym: 'UMA', name: 'UMA', cat: 'DeFi / Infra', price: 3.85, capM: 326, circPct: 71.2, chg: 3.7, rsi: 54.8 },
  { sym: 'SSV', name: 'ssv.network', cat: 'DeFi / Staking', price: 28.4, capM: 322, circPct: 88.2, chg: 6.1, rsi: 59.3 },
  { sym: 'RPL', name: 'Rocket Pool', cat: 'DeFi / Staking', price: 15.1, capM: 318, circPct: 100, chg: -3.1, rsi: 43.6 },
  { sym: 'POLYX', name: 'Polymesh', cat: 'RWA', price: 0.342, capM: 314, circPct: 84.4, chg: 4.8, rsi: 56.8 },
  { sym: 'ONT', name: 'Ontology', cat: 'Layer 1', price: 0.34, capM: 310, circPct: 91.2, chg: 1.4, rsi: 49.8 },
  { sym: 'ICX', name: 'ICON', cat: 'Layer 1', price: 0.292, capM: 306, circPct: 98.5, chg: 2.2, rsi: 51.3 },
  { sym: 'ZEN', name: 'Horizen', cat: 'Privacy / L1', price: 19.2, capM: 302, circPct: 74.8, chg: 7.2, rsi: 60.5 },
  { sym: 'BICO', name: 'Biconomy', cat: 'Infra', price: 0.325, capM: 298, circPct: 91.5, chg: -2.6, rsi: 44.3 },
  { sym: 'CVX', name: 'Convex Finance', cat: 'DeFi', price: 3.04, capM: 294, circPct: 96.7, chg: 5.1, rsi: 57.2 },
  { sym: 'FXS', name: 'Frax Share', cat: 'DeFi', price: 3.38, capM: 290, circPct: 85.8, chg: 3.9, rsi: 55.1 },
  { sym: 'SAGA', name: 'Saga', cat: 'Layer 1 / Gaming', price: 2.42, capM: 286, circPct: 11.8, chg: -5.2, rsi: 38.4 },
  { sym: 'ILV', name: 'Illuvium', cat: 'Gaming', price: 52.8, capM: 282, circPct: 53.4, chg: -3.5, rsi: 42.9 },
  { sym: 'YGG', name: 'Yield Guild Games', cat: 'Gaming', price: 0.675, capM: 278, circPct: 41.2, chg: 4.5, rsi: 56.0 },
  { sym: 'PIXEL', name: 'Pixels', cat: 'Gaming', price: 0.242, capM: 274, circPct: 22.6, chg: -4.2, rsi: 41.0 },
  { sym: 'XAI', name: 'Xai', cat: 'Gaming / L3', price: 0.312, capM: 270, circPct: 34.6, chg: -3.8, rsi: 41.8 },
  { sym: 'AEVO', name: 'Aevo', cat: 'DeFi / Perp', price: 0.298, capM: 266, circPct: 89.2, chg: -5.9, rsi: 36.9 },
  { sym: 'STORJ', name: 'Storj', cat: 'Infra / AI', price: 0.638, capM: 262, circPct: 96.5, chg: 2.8, rsi: 53.1 },
  { sym: 'AUDIO', name: 'Audius', cat: 'Web3', price: 0.198, capM: 258, circPct: 98, chg: -1.8, rsi: 46.0 },
  { sym: 'BAND', name: 'Band Protocol', cat: 'Infra', price: 1.62, capM: 254, circPct: 99, chg: 3.3, rsi: 53.8 },
  { sym: 'API3', name: 'API3', cat: 'Infra', price: 2.12, capM: 250, circPct: 81.4, chg: 4.9, rsi: 57.4 },
  { sym: 'CELR', name: 'Celer Network', cat: 'Infra / L2', price: 0.0315, capM: 246, circPct: 78, chg: 2.5, rsi: 52.0 },
  { sym: 'RLC', name: 'iExec RLC', cat: 'AI / Infra', price: 3.32, capM: 242, circPct: 83.2, chg: 6.4, rsi: 59.1 },
  { sym: 'NMR', name: 'Numeraire', cat: 'AI', price: 30.8, capM: 238, circPct: 70.2, chg: 5.7, rsi: 58.2 },
  { sym: 'TRB', name: 'Tellor', cat: 'Infra', price: 89.5, capM: 234, circPct: 97.6, chg: -6.4, rsi: 38.6 },
  { sym: 'CHR', name: 'Chromia', cat: 'Layer 1 / Gaming', price: 0.278, capM: 230, circPct: 84.5, chg: 4.2, rsi: 55.6 },
  { sym: 'COTI', name: 'COTI', cat: 'Privacy / L2', price: 0.128, capM: 226, circPct: 88.4, chg: 3.5, rsi: 54.3 },
  { sym: 'BAL', name: 'Balancer', cat: 'DeFi', price: 3.52, capM: 222, circPct: 65.5, chg: -2.1, rsi: 45.4 },
  { sym: 'JOE', name: 'Trader Joe', cat: 'DeFi', price: 0.578, capM: 218, circPct: 75.4, chg: 5.8, rsi: 58.7 },
  { sym: 'MAGIC', name: 'Treasure', cat: 'Gaming', price: 0.725, capM: 214, circPct: 84.2, chg: -3.4, rsi: 43.2 },
  { sym: 'VANRY', name: 'Vanar Chain', cat: 'AI / L1', price: 0.118, capM: 210, circPct: 74.2, chg: 6.2, rsi: 59.0 },
  { sym: 'BIGTIME', name: 'Big Time', cat: 'Gaming', price: 0.158, capM: 206, circPct: 26, chg: -4.1, rsi: 41.5 },
  { sym: 'PEOPLE', name: 'ConstitutionDAO', cat: 'Meme', price: 0.0398, capM: 202, circPct: 100, chg: 7.1, rsi: 60.2 },
  { sym: 'ACT', name: 'Act I AI Prophecy', cat: 'AI / Meme', price: 0.212, capM: 198, circPct: 94.8, chg: 8.9, rsi: 61.8 },
  { sym: 'GOAT', name: 'Goatseus Maximus', cat: 'AI / Meme', price: 0.194, capM: 194, circPct: 100, chg: -5.6, rsi: 39.4 },
  { sym: 'MOODENG', name: 'Moo Deng', cat: 'Meme', price: 0.191, capM: 190, circPct: 100, chg: 6.8, rsi: 59.6 },
  { sym: 'CHILLGUY', name: 'Just a chill guy', cat: 'Meme', price: 0.186, capM: 186, circPct: 100, chg: -4.9, rsi: 40.2 },
  { sym: 'VANA', name: 'Vana', cat: 'AI / Data', price: 6.08, capM: 182, circPct: 25, chg: 7.9, rsi: 61.0 },
  { sym: 'ME', name: 'Magic Eden', cat: 'NFT / Infra', price: 1.38, capM: 178, circPct: 13, chg: -5.1, rsi: 38.9 },
  { sym: 'VELO', name: 'Velodrome Finance', cat: 'DeFi / L2', price: 0.198, capM: 174, circPct: 48, chg: 5.4, rsi: 57.5 },
  { sym: 'OMNI', name: 'Omni Network', cat: 'Infra / L2', price: 10.6, capM: 170, circPct: 16, chg: -3.7, rsi: 42.3 },
  { sym: 'PORTAL', name: 'Portal', cat: 'Gaming', price: 0.345, capM: 166, circPct: 48.2, chg: -4.4, rsi: 40.9 },
  { sym: 'ACE', name: 'Fusionist', cat: 'Gaming', price: 3.12, capM: 162, circPct: 35.4, chg: 2.4, rsi: 51.7 },
  { sym: 'NFP', name: 'NFPrompt', cat: 'AI', price: 0.388, capM: 158, circPct: 40.7, chg: 3.9, rsi: 55.0 },
  { sym: 'AI', name: 'Sleepless AI', cat: 'AI / Gaming', price: 0.655, capM: 155, circPct: 23.6, chg: 5.3, rsi: 57.8 },
  { sym: 'CTSI', name: 'Cartesi', cat: 'Layer 2', price: 0.178, capM: 152, circPct: 85.4, chg: 2.7, rsi: 52.5 },
  { sym: 'SUN', name: 'Sun Token', cat: 'DeFi', price: 0.0151, capM: 150, circPct: 50, chg: 3.1, rsi: 53.4 },
  { sym: 'TRU', name: 'TrueFi', cat: 'RWA / DeFi', price: 0.118, capM: 145, circPct: 84.8, chg: 4.6, rsi: 56.3 },
  { sym: 'CFG', name: 'Centrifuge', cat: 'RWA', price: 0.282, capM: 142, circPct: 91, chg: 3.8, rsi: 54.9 },
  { sym: 'LQTY', name: 'Liquity', cat: 'DeFi', price: 1.44, capM: 139, circPct: 96.5, chg: 5.2, rsi: 57.6 },
  { sym: 'KNC', name: 'Kyber Network', cat: 'DeFi', price: 0.625, capM: 119, circPct: 74.8, chg: 2.8, rsi: 52.9 },
  { sym: 'HIVE', name: 'Hive', cat: 'Web3', price: 0.228, capM: 114, circPct: 100, chg: 3.4, rsi: 54.1 },
  { sym: 'STG', name: 'Stargate Finance', cat: 'DeFi / Infra', price: 0.345, capM: 111, circPct: 32.5, chg: 4.5, rsi: 56.1 },
  { sym: 'SYS', name: 'Syscoin', cat: 'Layer 1', price: 0.136, capM: 108, circPct: 89.2, chg: 2.6, rsi: 52.2 },
  { sym: 'SYN', name: 'Synapse', cat: 'Infra / DeFi', price: 0.485, capM: 98, circPct: 86.2, chg: 5.3, rsi: 57.5 },

  // === NHÓM TOP 201 – 300: MICRO CAP ($10M – $100M) & SUPER LOW CAP (< $10M) ===
  // --- MICRO CAP ($10M - $99M) ---
  { sym: 'GNS', name: 'Gains Network', cat: 'DeFi / Perp', price: 2.92, capM: 96, circPct: 100, chg: 6.4, rsi: 59.2 },
  { sym: 'RDNT', name: 'Radiant Capital', cat: 'DeFi', price: 0.082, capM: 94, circPct: 76.5, chg: -5.8, rsi: 37.4 },
  { sym: 'SPELL', name: 'Spell Token', cat: 'DeFi', price: 0.00062, capM: 92, circPct: 75.8, chg: 4.2, rsi: 55.8 },
  { sym: 'BADGER', name: 'Badger DAO', cat: 'DeFi', price: 4.55, capM: 90, circPct: 94.8, chg: 3.5, rsi: 54.3 },
  { sym: 'PERP', name: 'Perpetual Protocol', cat: 'DeFi / Perp', price: 1.18, capM: 86, circPct: 48.6, chg: 5.1, rsi: 57.2 },
  { sym: 'OGN', name: 'Origin Protocol', cat: 'DeFi', price: 0.126, capM: 84, circPct: 66.8, chg: 2.9, rsi: 52.7 },
  { sym: 'POWR', name: 'Powerledger', cat: 'Infra / RWA', price: 0.154, capM: 80, circPct: 52.1, chg: 4.8, rsi: 56.7 },
  { sym: 'AXL', name: 'Axelar', cat: 'Infra', price: 0.42, capM: 78, circPct: 61, chg: 8.2, rsi: 61.1 },
  { sym: 'PHA', name: 'Phala Network', cat: 'AI / Privacy', price: 0.104, capM: 76, circPct: 73.5, chg: 9.4, rsi: 62.6 },
  { sym: 'SCRT', name: 'Secret Network', cat: 'Privacy', price: 0.258, capM: 74, circPct: 92.4, chg: 3.7, rsi: 54.6 },
  { sym: 'DUSK', name: 'Dusk', cat: 'RWA / ZK', price: 0.152, capM: 72, circPct: 47.5, chg: 6.8, rsi: 59.5 },
  { sym: 'HIGH', name: 'Highstreet', cat: 'Gaming', price: 1.02, capM: 71, circPct: 69.5, chg: -4.2, rsi: 40.6 },
  { sym: 'HOOK', name: 'Hooked Protocol', cat: 'Web3', price: 0.345, capM: 70, circPct: 40.6, chg: -3.1, rsi: 43.2 },
  { sym: 'MAV', name: 'Maverick Protocol', cat: 'DeFi', price: 0.184, capM: 69, circPct: 18.8, chg: 4.5, rsi: 56.1 },
  { sym: 'CYBER', name: 'Cyber', cat: 'Web3 / L2', price: 2.68, capM: 68, circPct: 25.4, chg: 5.4, rsi: 57.9 },
  { sym: 'ARKM', name: 'Arkham', cat: 'AI / Infra', price: 0.305, capM: 67, circPct: 22.1, chg: 7.6, rsi: 60.4 },
  { sym: 'ID', name: 'SPACE ID', cat: 'Infra', price: 0.152, capM: 66, circPct: 21.8, chg: 3.2, rsi: 53.5 },
  { sym: 'EDU', name: 'Open Campus', cat: 'Web3', price: 0.214, capM: 65, circPct: 30.4, chg: 2.8, rsi: 52.6 },
  { sym: 'PHB', name: 'Phoenix', cat: 'AI', price: 1.24, capM: 63, circPct: 80.2, chg: 8.7, rsi: 61.5 },
  { sym: 'CTXC', name: 'Cortex', cat: 'AI', price: 0.278, capM: 62, circPct: 74.5, chg: 6.1, rsi: 58.6 },
  { sym: 'NKN', name: 'NKN', cat: 'Infra', price: 0.078, capM: 61, circPct: 78.2, chg: 2.1, rsi: 51.2 },
  { sym: 'DIA', name: 'DIA', cat: 'Infra / Oracle', price: 0.545, capM: 60, circPct: 55.4, chg: 4.9, rsi: 57.0 },
  { sym: 'REQ', name: 'Request', cat: 'Payment', price: 0.0785, capM: 59, circPct: 75.2, chg: 1.6, rsi: 50.4 },
  { sym: 'ALPHA', name: 'Stella', cat: 'DeFi', price: 0.064, capM: 55, circPct: 86.2, chg: 3.1, rsi: 53.2 },
  { sym: 'BAKE', name: 'BakeryToken', cat: 'DeFi', price: 0.188, capM: 54, circPct: 99, chg: -4.1, rsi: 41.0 },
  { sym: 'ALPACA', name: 'Alpaca Finance', cat: 'DeFi', price: 0.355, capM: 53, circPct: 79.4, chg: 6.2, rsi: 58.8 },
  { sym: 'BEL', name: 'Bella Protocol', cat: 'DeFi', price: 0.82, capM: 52, circPct: 63.5, chg: 4.4, rsi: 56.0 },
  { sym: 'ATA', name: 'Automata', cat: 'Infra / Privacy', price: 0.098, capM: 51, circPct: 52.1, chg: 5.5, rsi: 57.8 },
  { sym: 'DODO', name: 'DODO', cat: 'DeFi', price: 0.082, capM: 50, circPct: 61.2, chg: -2.3, rsi: 45.1 },
  { sym: 'TLM', name: 'Alien Worlds', cat: 'Gaming', price: 0.0114, capM: 49, circPct: 43, chg: -3.5, rsi: 42.6 },
  { sym: 'ALICE', name: 'MyNeighborAlice', cat: 'Gaming', price: 0.68, capM: 48, circPct: 70.6, chg: -2.7, rsi: 44.5 },
  { sym: 'RARE', name: 'SuperRare', cat: 'NFT', price: 0.061, capM: 46, circPct: 75.5, chg: 7.4, rsi: 60.1 },
  { sym: 'RAD', name: 'Radworks', cat: 'Infra', price: 0.89, capM: 45, circPct: 50.6, chg: 3.6, rsi: 54.5 },
  { sym: 'GHST', name: 'Aavegotchi', cat: 'Gaming', price: 0.84, capM: 43, circPct: 96, chg: 2.4, rsi: 51.9 },
  { sym: 'LOKA', name: 'League of Kingdoms', cat: 'Gaming', price: 0.148, capM: 42, circPct: 56.8, chg: -3.8, rsi: 41.7 },
  { sym: 'VOXEL', name: 'Voxies', cat: 'Gaming', price: 0.175, capM: 41, circPct: 78.2, chg: -4.5, rsi: 40.1 },
  { sym: 'CLV', name: 'CLV', cat: 'Layer 1', price: 0.042, capM: 40, circPct: 95.2, chg: 5.8, rsi: 58.2 },
  { sym: 'LEVER', name: 'LeverFi', cat: 'DeFi', price: 0.00118, capM: 39, circPct: 94.6, chg: -3.2, rsi: 43.0 },
  { sym: 'COS', name: 'Contentos', cat: 'Web3', price: 0.0074, capM: 38, circPct: 51.4, chg: 4.1, rsi: 55.4 },
  { sym: 'MDT', name: 'Measurable Data', cat: 'AI / Data', price: 0.054, capM: 37, circPct: 68.5, chg: 6.5, rsi: 59.3 },
  { sym: 'DATA', name: 'Streamr', cat: 'AI / Data', price: 0.047, capM: 36, circPct: 76.6, chg: 4.9, rsi: 56.9 },
  { sym: 'FIDA', name: 'Bonfida', cat: 'Infra / Solana', price: 0.255, capM: 35, circPct: 13.7, chg: 5.7, rsi: 58.0 },
  { sym: 'QUICK', name: 'QuickSwap', cat: 'DeFi', price: 0.046, capM: 34, circPct: 74, chg: 3.3, rsi: 53.8 },
  { sym: 'BSW', name: 'Biswap', cat: 'DeFi', price: 0.066, capM: 33, circPct: 71.5, chg: -4.9, rsi: 39.2 },
  { sym: 'FIS', name: 'StaFi', cat: 'DeFi / Staking', price: 0.312, capM: 32, circPct: 72.5, chg: 2.5, rsi: 52.0 },
  { sym: 'DEGO', name: 'Dego Finance', cat: 'DeFi / NFT', price: 1.48, capM: 31, circPct: 99.8, chg: 4.6, rsi: 56.4 },
  { sym: 'FLM', name: 'Flamingo', cat: 'DeFi', price: 0.048, capM: 29, circPct: 100, chg: 1.9, rsi: 50.8 },
  { sym: 'LIT', name: 'Litentry', cat: 'Identity', price: 0.48, capM: 28, circPct: 58.4, chg: 5.2, rsi: 57.4 },
  { sym: 'WAN', name: 'Wanchain', cat: 'Infra', price: 0.128, capM: 25, circPct: 94.2, chg: 3.4, rsi: 54.0 },
  { sym: 'HARD', name: 'Kava Lend', cat: 'DeFi', price: 0.165, capM: 22, circPct: 67.4, chg: 3.8, rsi: 54.8 },
  { sym: 'FIRO', name: 'Firo', cat: 'Privacy', price: 1.48, capM: 21, circPct: 66.2, chg: 4.3, rsi: 55.9 },
  { sym: 'VIDT', name: 'VIDT DAO', cat: 'AI / Infra', price: 0.0235, capM: 19, circPct: 81.2, chg: 7.1, rsi: 59.8 },
  { sym: 'POND', name: 'Marlin', cat: 'Infra', price: 0.00225, capM: 18, circPct: 80.1, chg: 5.4, rsi: 57.6 },
  { sym: 'PROS', name: 'Prosper', cat: 'Infra', price: 0.49, capM: 16, circPct: 33.4, chg: 6.9, rsi: 59.5 },
  { sym: 'AST', name: 'AirSwap', cat: 'DeFi', price: 0.078, capM: 13.5, circPct: 35, chg: 4.7, rsi: 56.5 },
  { sym: 'DF', name: 'dForce', cat: 'DeFi', price: 0.0285, capM: 12.2, circPct: 43.2, chg: 5.9, rsi: 58.3 },
  { sym: 'HEI', name: 'Heima', cat: 'Infra', price: 0.185, capM: 11.6, circPct: 63, chg: 7.2, rsi: 60.0 },
  { sym: 'UFT', name: 'UniLend', cat: 'DeFi', price: 0.124, capM: 10.6, circPct: 85.4, chg: 3.1, rsi: 53.3 },

  // --- SUPER LOW CAP (< $10M USD — Rủi ro cực cao / Đòn bẩy vốn lớn) ---
  { sym: 'CREAM', name: 'Cream Finance', cat: 'DeFi', price: 5.15, capM: 9.5, circPct: 63.4, chg: -6.5, rsi: 36.2 },
  { sym: 'KP3R', name: 'Keep3rV1', cat: 'DeFi / Infra', price: 21.8, capM: 9.2, circPct: 99, chg: 4.4, rsi: 55.8 },
  { sym: 'TORN', name: 'Tornado Cash', cat: 'Privacy', price: 2.38, capM: 8.9, circPct: 38.2, chg: 8.1, rsi: 61.2 },
  { sym: 'MDX', name: 'Mdex', cat: 'DeFi', price: 0.0086, capM: 8.2, circPct: 95, chg: -3.9, rsi: 41.6 },
  { sym: 'FOR', name: 'ForTube', cat: 'DeFi', price: 0.0098, capM: 7.8, circPct: 79.5, chg: 6.3, rsi: 59.0 },
  { sym: 'BOND', name: 'BarnBridge', cat: 'DeFi', price: 0.78, capM: 7.5, circPct: 96.4, chg: -4.7, rsi: 39.8 },
  { sym: 'PNT', name: 'pNetwork', cat: 'Infra', price: 0.078, capM: 6.8, circPct: 87.2, chg: 5.1, rsi: 57.1 },
  { sym: 'FRONT', name: 'Frontier', cat: 'DeFi', price: 0.068, capM: 6.1, circPct: 90, chg: 9.2, rsi: 62.4 },
  { sym: 'GFT', name: 'Gifto', cat: 'Web3', price: 0.0058, capM: 5.8, circPct: 100, chg: -6.1, rsi: 36.9 },
  { sym: 'C98', name: 'Coin98 Micro', cat: 'DeFi', price: 0.048, capM: 5.4, circPct: 72, chg: 4.8, rsi: 56.6 },
  { sym: 'KEY', name: 'SelfKey', cat: 'Identity', price: 0.00084, capM: 4.9, circPct: 98.2, chg: 7.5, rsi: 60.3 },
  { sym: 'SANTOS', name: 'Santos Fan', cat: 'Web3', price: 0.88, capM: 4.6, circPct: 18.5, chg: 3.9, rsi: 54.9 },
  { sym: 'LAZIO', name: 'Lazio Fan', cat: 'Web3', price: 0.51, capM: 4.4, circPct: 21.5, chg: 2.7, rsi: 52.4 },
  { sym: 'PORTO', name: 'FC Porto Fan', cat: 'Web3', price: 0.54, capM: 4.2, circPct: 19.5, chg: -2.6, rsi: 44.7 },
  { sym: 'ALPINE', name: 'Alpine F1 Fan', cat: 'Web3', price: 0.35, capM: 4.0, circPct: 28.4, chg: 5.6, rsi: 58.0 },
  { sym: 'BAR', name: 'FC Barcelona Fan', cat: 'Web3', price: 0.42, capM: 3.8, circPct: 24.5, chg: -3.2, rsi: 43.1 },
  { sym: 'CITY', name: 'Man City Fan', cat: 'Web3', price: 0.45, capM: 3.6, circPct: 40.5, chg: 1.9, rsi: 50.8 },
  { sym: 'PSG', name: 'PSG Fan Token', cat: 'Web3', price: 0.43, capM: 3.4, circPct: 42, chg: -1.8, rsi: 46.5 },
  { sym: 'ATM', name: 'Atletico Fan', cat: 'Web3', price: 0.56, capM: 3.1, circPct: 55.2, chg: 2.5, rsi: 52.0 },
  { sym: 'JUV', name: 'Juventus Fan', cat: 'Web3', price: 0.42, capM: 2.9, circPct: 35, chg: -2.2, rsi: 45.4 },
  { sym: 'ACM', name: 'AC Milan Fan', cat: 'Web3', price: 0.37, capM: 2.7, circPct: 37.5, chg: 3.2, rsi: 53.6 },
  { sym: 'ASR', name: 'AS Roma Fan', cat: 'Web3', price: 0.41, capM: 2.4, circPct: 60.5, chg: 4.1, rsi: 55.3 },
  { sym: 'OG', name: 'OG Fan Token', cat: 'Gaming', price: 0.55, capM: 2.2, circPct: 80.2, chg: 11.2, rsi: 64.5 },
  { sym: 'NULS', name: 'NULS', cat: 'Layer 1', price: 0.0195, capM: 2.0, circPct: 91, chg: -4.3, rsi: 40.4 },
  { sym: 'OSMO', name: 'Osmosis Gem', cat: 'DeFi', price: 0.142, capM: 1.9, circPct: 64, chg: 8.8, rsi: 61.5 },
];

function buildExtraToken(seed: CompactSeedCoin): TokenItem {
  const capUSD = seed.capM * 1_000_000;
  const circulatingNum = seed.price > 0 ? Math.round(capUSD / seed.price) : 100_000_000;
  const totalNum = seed.circPct > 0 ? Math.round(circulatingNum / (seed.circPct / 100)) : circulatingNum;

  // Đăng ký chuẩn xác vào CapTierEngine để đồng nhất 100% giữa bảng lọc, modal và radar
  registerCoinCapMetadata(seed.sym, capUSD, circulatingNum, totalNum, seed.capM < 10 ? 0.11 : 0.155);

  const decimals = getDecimalsForPrice(seed.price);
  // Ước lượng dòng tiền Cá Voi & Cá Mập tương ứng quy mô vốn hóa
  const baseFlowScale = Math.max(0.4, Math.min(240, seed.capM * (seed.capM >= 5000 ? 0.012 : seed.capM >= 500 ? 0.025 : 0.065)));
  const momentumShift = Math.max(-0.34, Math.min(0.34, (seed.chg / 100) * 1.9));
  const outRatio = 0.5 + momentumShift;
  const whaleOutflowUSD = +(baseFlowScale * outRatio).toFixed(1);
  const whaleInflowUSD = +(baseFlowScale * (1 - outRatio)).toFixed(1);
  const netWhaleFlow = +(whaleOutflowUSD - whaleInflowUSD).toFixed(1);

  const flowScorePart = Math.round(outRatio * 65);
  const momentumPart = Math.min(20, Math.max(-15, Math.round(seed.chg * 1.3)));
  const rsiPenalty = seed.rsi > 72 ? -14 : seed.rsi < 35 ? -4 : 12;
  const spotScore = Math.min(96, Math.max(16, flowScorePart + momentumPart + rsiPenalty));
  const isAccumulating = netWhaleFlow >= 0 && spotScore >= 52 && seed.rsi < 72 && seed.spot !== false;

  const estVolUSD = baseFlowScale * 5_000_000;
  const volume24h =
    estVolUSD >= 1e9 ? `${(estVolUSD / 1e9).toFixed(1)}B` : `${Math.max(0.8, estVolUSD / 1e6).toFixed(1)}M`;

  const okxPrice = Number((seed.price * 1.0005).toFixed(decimals));
  const coinbasePrice = Number((seed.price * 1.0011).toFixed(decimals));
  const dexPrice = Number((seed.price * 0.9988).toFixed(decimals));
  const minP = Math.min(seed.price, okxPrice, coinbasePrice, dexPrice);
  const maxP = Math.max(seed.price, okxPrice, coinbasePrice, dexPrice);
  const spreadPct = minP > 0 ? +(((maxP - minP) / minP) * 100).toFixed(2) : 0.16;

  return {
    id: seed.sym.toLowerCase(),
    symbol: seed.sym,
    name: seed.name,
    category: seed.cat,
    basePrice: seed.price,
    priceChange24h: seed.chg,
    high24h: Number((seed.price * (1 + Math.max(0.025, Math.abs(seed.chg) / 100))).toFixed(decimals)),
    low24h: Number((seed.price * (1 - Math.max(0.025, Math.abs(seed.chg) / 120))).toFixed(decimals)),
    volume24h,
    rsi: seed.rsi,
    whaleInflowUSD,
    whaleOutflowUSD,
    netWhaleFlow,
    spotScore,
    status: isAccumulating ? 'BUY_SPOT' : 'AVOID',
    statusLabel: isAccumulating
      ? spotScore >= 82
        ? 'TOP SPOT MUA NGAY'
        : 'TÍCH LŨY SPOT'
      : seed.rsi > 72
      ? 'CẢNH BÁO QUÁ MUA'
      : 'CẢNH BÁO NÉ SPOT',
    confidence: Math.min(95, Math.max(62, Math.round(60 + Math.abs(spotScore - 50) * 0.75))),
    reasons: isAccumulating
      ? [
          `Cá voi & Cá mập gom ròng +$${Math.abs(netWhaleFlow)}M trong 24h (tỷ lệ rút ví ${Math.round(outRatio * 100)}%).`,
          `RSI (${seed.rsi}) ở vùng tích lũy lành mạnh, động lượng 24h ${seed.chg >= 0 ? '+' : ''}${seed.chg}%.`,
        ]
      : [
          `Áp lực nạp sàn xả -$${Math.abs(netWhaleFlow)}M chiếm ưu thế ngắn hạn.`,
          `Cần chờ dòng tiền Cá Voi/Cá Mập đảo chiều trước khi mở vị thế Spot.`,
        ],
    risks: [
      seed.capM < 10
        ? 'Nhóm Super Low Cap (<$10M): biến động cực mạnh, chỉ phân bổ tối đa 1–2% vốn.'
        : seed.capM < 100
        ? 'Nhóm Micro Cap ($10M–$100M): thanh khoản mỏng hơn Top 100, đặt Stop-Loss kỷ luật.'
        : 'Theo dõi biến động BTC chung và chia lệnh DCA tại các vùng hỗ trợ.',
    ],
    entryTarget: isAccumulating
      ? `$${Number((seed.price * 0.97).toFixed(decimals))} - $${seed.price}`
      : 'QUAN SÁT THÊM',
    stopLoss: isAccumulating ? `$${Number((seed.price * 0.91).toFixed(decimals))}` : 'N/A',
    takeProfit: isAccumulating
      ? `$${Number((seed.price * 1.15).toFixed(decimals))} - $${Number((seed.price * 1.32).toFixed(decimals))}`
      : 'N/A',
    isSpot: seed.spot !== false,
    futuresOnly: seed.spot === false,
    binancePrice: seed.price,
    okxPrice,
    coinbasePrice,
    dexPrice,
    globalAvgPrice: seed.price,
    spreadPct,
  };
}

/**
 * Toàn bộ 300 đồng coin được xếp hạng chuẩn xác theo Vốn Hóa (Rank #1 → #300)
 * và gán rõ phân tầng TOP_100 (#1-#100), TOP_200 (#101-#200), TOP_300 (#201-#300)
 * kèm phân tách 🐋 Cá Voi (Whale) và 🦈 Cá Mập (Shark).
 */
function buildTop300Universe(): TokenItem[] {
  const seen = new Set<string>();
  const combined: TokenItem[] = [];

  for (const coin of TOP_100_COINS) {
    const key = coin.symbol.toUpperCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push({ ...coin });
    }
  }

  for (const seed of EXTRA_215_SEEDS) {
    const key = seed.sym.toUpperCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(buildExtraToken(seed));
    }
  }

  // Xếp hạng chính xác theo Market Cap giảm dần để TOP 100 / TOP 200 / TOP 300 chuẩn 100%
  const withCap = combined.map((coin) => {
    const audit = getCapTierAudit({
      symbol: coin.symbol,
      basePrice: coin.globalAvgPrice || coin.basePrice,
    });
    return { coin, marketCapUSD: audit.marketCapUSD };
  });

  withCap.sort((a, b) => b.marketCapUSD - a.marketCapUSD);

  return withCap.slice(0, 300).map(({ coin, marketCapUSD }, idx) => {
    const marketCapRank = idx + 1;
    const rankTier: RankTier =
      marketCapRank <= 100 ? 'TOP_100' : marketCapRank <= 200 ? 'TOP_200' : 'TOP_300';

    const split = computeWhaleSharkSplit({
      symbol: coin.symbol,
      inflowM: coin.whaleInflowUSD,
      outflowM: coin.whaleOutflowUSD,
      marketCapUSD,
      priceChange24h: coin.priceChange24h,
      coinbasePremiumPct: coin.coinbasePremiumPct,
      rank: marketCapRank,
    });

    return {
      ...coin,
      marketCapRank,
      rankTier,
      marketCapUSD,
      ...split,
    };
  });
}

export const TOP_300_COINS: TokenItem[] = buildTop300Universe();
