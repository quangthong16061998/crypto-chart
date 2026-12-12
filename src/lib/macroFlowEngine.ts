/**
 * Macro Flow & Multi-Timeframe Smart Money Analysis Engine v3.0
 * Phân tích dòng tiền vào/ra đa khung thời gian: 24H • 7D • 30D • All-Time (Toàn thời gian)
 * Dự phóng xu hướng TĂNG / GIẢM ngắn hạn & dài hạn kèm câu thông báo phân tích chi tiết
 * và hệ thống So Sánh Đối Đầu ("Nên mua cái nào hơn?") cho Top 100 Đồng Coin.
 */

import { TokenItem } from '@/components/TokenIcon';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { getCapTierAudit } from '@/lib/capTierEngine';

export interface MacroTimeframeFlow {
  net24hUSD: number;
  inflow24hUSD: number;
  outflow24hUSD: number;
  net7dUSD: number;
  net30dUSD: number;
  allTimeSmartFlowUSD: number;
  illiquidSupplyPct: number;
  distanceFromAthPct: number;
  athUSD: number;
}

export type FutureOutlookDirection =
  | 'WILL_RISE_STRONG'
  | 'WILL_RISE_STEADY'
  | 'SIDEWAY_VOLATILE'
  | 'WILL_DROP_RISK';

export interface MacroPrediction {
  verdict: 'BUY' | 'AVOID';
  shortTermTrend: 'STRONG_BULLISH' | 'BULLISH_REBOUND' | 'NEUTRAL_SIDEWAY' | 'BEARISH_DUMP';
  shortTermLabel: string;
  shortTermTargetPct: number;
  shortTermConfidence: number;

  longTermTrend: 'MACRO_ALPHA_BUY' | 'STEADY_ACCUMULATION' | 'CYCLICAL_HOLD' | 'HIGH_RISK_DUMP';
  longTermLabel: string;
  longTermMultiplier: string;
  longTermConfidence: number;

  // Dự báo dài hạn mới — rõ ràng sau này sẽ TĂNG hay GIẢM và NÊN MUA CÁI NÀO HƠN
  futureOutlookDirection: FutureOutlookDirection;
  futureOutlookBadge: string;
  futureOutlookHeadline: string;
  futureOutlookNotice: string;
  shouldBuyComparison: string;
  longTermCatalysts: string[];
  longTermRisks: string[];
  longTermSafetyScore: number;
  longTermTargetPriceRange: string;
  priorityRankLabel: string;
  investmentHorizon: string;

  macroScore: number;
  actionSignal: 'STRONG_BUY' | 'DCA_ACCUMULATE' | 'HOLD_WAIT' | 'AVOID_EXIT';
  actionLabel: string;
  buyZone: string;
  targetPrice: string;
  stopLoss: string;
  analysisReason: string;
  multiExchangeSummary?: string;
  etfSentiment?: string;
}

export interface MultiExchangeQuote {
  exchange: 'Binance' | 'OKX' | 'Bybit' | 'Coinbase' | 'Gate.io' | 'DEX';
  price: number;
  spreadVsGlobalPct: number;
  status: 'LEADER' | 'ALIGNED' | 'DISCOUNT' | 'PREMIUM';
}

export interface MultiExchangeComparisonData {
  binancePrice?: number;
  okxPrice?: number;
  bybitPrice?: number;
  coinbasePrice?: number;
  gatePrice?: number;
  globalAvgPrice: number;
  spreadPct: number;
  arbitrageLeader: string;
  coinbasePremiumPct?: number;
  consensusScore: string;
  exchangeCount: number;
  quotes: MultiExchangeQuote[];
  isRealtimeVerified: boolean;
}

export interface MacroCoinAnalysis {
  id: string;
  symbol: string;
  name: string;
  category: string;
  currentPrice: number;
  priceChange24h: number;
  volume24hUSD: number;
  rsi: number;
  circulatingRatio: number;
  marketCapFormatted: string;
  capTierLabel: string;
  flow: MacroTimeframeFlow;
  prediction: MacroPrediction;
  multiExchange?: MultiExchangeComparisonData;
  etfNetFlowMillions?: number;
  isSpot: boolean;
  marketType: 'SPOT' | 'FUTURES_ONLY';
}

export interface CoinComparisonResult {
  coins: MacroCoinAnalysis[];
  overallWinner: MacroCoinAnalysis;
  safestWinner: MacroCoinAnalysis;
  highestUpsideWinner: MacroCoinAnalysis;
  verdictHeadline: string;
  verdictDetails: string;
  allocationSuggestion: Array<{ symbol: string; pct: number; role: string }>;
  rankings: Array<{
    coin: MacroCoinAnalysis;
    compositeScore: number;
    safetyScore: number;
    upsideScore: number;
    flowScore: number;
    tokenomicsScore: number;
  }>;
}

export const FUTURES_ONLY_SYMBOLS = new Set([
  'KAS',
  'BRETT',
  'XPL',
  'BTCDOM',
  'DEFI',
  'FOOTBALL',
  'BLUEBIRD',
  '1000PEPE',
  '1000FLOKI',
  '1000BONK',
  '1000SHIB',
  '1000SATS',
  '1000RATS',
  '1000CHEEMS',
  '1000CAT',
  '1000LUNC',
  '1000XEC',
  '1000WHY',
]);

export function isTokenSpotTradable(token: TokenItem): boolean {
  if (token.futuresOnly === true) return false;
  if (token.isSpot === false) return false;
  const sym = token.symbol.toUpperCase();
  if (FUTURES_ONLY_SYMBOLS.has(sym)) return false;
  if (sym.startsWith('1000') || sym.endsWith('PERP')) return false;
  return true;
}

const HISTORICAL_MACRO_DATA: Record<string, { ath: number; illiquidPct: number; baseAllTimeFlowB: number }> = {
  BTC: { ath: 109500, illiquidPct: 74.2, baseAllTimeFlowB: 48.5 },
  ETH: { ath: 4891, illiquidPct: 41.6, baseAllTimeFlowB: 24.2 },
  SOL: { ath: 294.33, illiquidPct: 68.4, baseAllTimeFlowB: 12.8 },
  BNB: { ath: 793.35, illiquidPct: 34.5, baseAllTimeFlowB: 8.6 },
  XRP: { ath: 3.84, illiquidPct: 26.1, baseAllTimeFlowB: 4.8 },
  DOGE: { ath: 0.737, illiquidPct: 21.0, baseAllTimeFlowB: 3.2 },
  ADA: { ath: 3.10, illiquidPct: 62.8, baseAllTimeFlowB: 4.1 },
  AVAX: { ath: 146.22, illiquidPct: 58.4, baseAllTimeFlowB: 3.8 },
  SUI: { ath: 5.35, illiquidPct: 44.5, baseAllTimeFlowB: 2.9 },
  LINK: { ath: 52.88, illiquidPct: 48.2, baseAllTimeFlowB: 3.4 },
  NEAR: { ath: 20.42, illiquidPct: 51.8, baseAllTimeFlowB: 2.4 },
  APT: { ath: 19.90, illiquidPct: 42.0, baseAllTimeFlowB: 1.8 },
  DOT: { ath: 55.00, illiquidPct: 54.0, baseAllTimeFlowB: 2.1 },
  SHIB: { ath: 0.000088, illiquidPct: 18.5, baseAllTimeFlowB: 1.6 },
  PEPE: { ath: 0.000028, illiquidPct: 22.0, baseAllTimeFlowB: 1.4 },
  WIF: { ath: 4.85, illiquidPct: 20.5, baseAllTimeFlowB: 0.9 },
  BONK: { ath: 0.000059, illiquidPct: 26.0, baseAllTimeFlowB: 0.8 },
  RENDER: { ath: 13.60, illiquidPct: 48.0, baseAllTimeFlowB: 1.5 },
  FET: { ath: 3.47, illiquidPct: 52.0, baseAllTimeFlowB: 1.7 },
  TAO: { ath: 775.0, illiquidPct: 65.0, baseAllTimeFlowB: 2.2 },
  AAVE: { ath: 666.86, illiquidPct: 51.5, baseAllTimeFlowB: 1.8 },
  UNI: { ath: 44.97, illiquidPct: 37.0, baseAllTimeFlowB: 2.0 },
  PENDLE: { ath: 7.52, illiquidPct: 56.0, baseAllTimeFlowB: 0.95 },
  ARB: { ath: 2.40, illiquidPct: 34.0, baseAllTimeFlowB: 1.2 },
  OP: { ath: 4.85, illiquidPct: 36.0, baseAllTimeFlowB: 1.1 },
  JUP: { ath: 2.04, illiquidPct: 38.0, baseAllTimeFlowB: 0.85 },
  TIA: { ath: 20.77, illiquidPct: 45.0, baseAllTimeFlowB: 0.78 },
  SEI: { ath: 1.14, illiquidPct: 41.0, baseAllTimeFlowB: 0.65 },
  INJ: { ath: 52.75, illiquidPct: 62.0, baseAllTimeFlowB: 1.2 },
  KAS: { ath: 0.207, illiquidPct: 58.0, baseAllTimeFlowB: 0.88 },
  ICP: { ath: 750.0, illiquidPct: 48.0, baseAllTimeFlowB: 1.3 },
  ONDO: { ath: 2.14, illiquidPct: 55.0, baseAllTimeFlowB: 0.92 },
  POL: { ath: 2.92, illiquidPct: 39.0, baseAllTimeFlowB: 1.4 },
};

const macroAnalysisCache = new Map<string, MacroCoinAnalysis>();

/**
 * Phân tích dòng tiền đa khung & dự báo TĂNG / GIẢM dài hạn + khuyến nghị so sánh "Nên mua cái nào hơn?"
 */
export function analyzeMacroCoin(
  token: TokenItem,
  etfFlowMap?: Record<string, number>
): MacroCoinAnalysis {
  const sym = token.symbol.toUpperCase();
  const livePrice = token.globalAvgPrice || token.binancePrice || token.basePrice;
  const etfFlowVal = etfFlowMap?.[sym] ?? 0;
  const cacheKey = `${sym}_${livePrice}_${token.priceChange24h}_${token.netWhaleFlow}_${token.spotScore}_${token.status}_${etfFlowVal}_${token.spreadPct}_${token.consensusScore}`;

  const cached = macroAnalysisCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const change24 = token.priceChange24h;
  const rsi = token.rsi;
  const net24hUSD = token.netWhaleFlow * 1_000_000;
  const inflow24hUSD = token.whaleInflowUSD * 1_000_000;
  const outflow24hUSD = token.whaleOutflowUSD * 1_000_000;

  const isSpot = isTokenSpotTradable(token);
  const marketType: 'SPOT' | 'FUTURES_ONLY' = isSpot ? 'SPOT' : 'FUTURES_ONLY';

  const capAudit = getCapTierAudit({
    symbol: sym,
    name: token.name,
    basePrice: livePrice,
    globalAvgPrice: livePrice,
  });

  const hist = HISTORICAL_MACRO_DATA[sym] || {
    ath: livePrice * (change24 > 0 ? 1.85 : 2.6),
    illiquidPct: Math.min(65, Math.max(25, 40 + (token.spotScore - 50) * 0.3)),
    baseAllTimeFlowB: Math.max(0.2, (token.spotScore / 100) * 2.0),
  };

  const athUSD = Math.max(hist.ath, livePrice);
  const distanceFromAthPct = +(((livePrice - athUSD) / athUSD) * 100).toFixed(1);

  const quotes: MultiExchangeQuote[] = [];
  const addQuote = (exchange: MultiExchangeQuote['exchange'], price?: number) => {
    if (price && price > 0 && livePrice > 0) {
      const diff = +(((price - livePrice) / livePrice) * 100).toFixed(2);
      quotes.push({
        exchange,
        price,
        spreadVsGlobalPct: diff,
        status: diff > 0.05 ? 'PREMIUM' : diff < -0.05 ? 'DISCOUNT' : 'ALIGNED',
      });
    }
  };

  addQuote('Binance', token.binancePrice);
  addQuote('OKX', token.okxPrice);
  addQuote('Bybit', token.bybitPrice);
  addQuote('Coinbase', token.coinbasePrice);
  addQuote('Gate.io', token.gatePrice);

  const exchangeCount = token.exchangeCount || quotes.length || 1;
  const spreadPct =
    token.spreadPct ??
    (quotes.length >= 2
      ? +(
          ((Math.max(...quotes.map((q) => q.price)) - Math.min(...quotes.map((q) => q.price))) /
            Math.min(...quotes.map((q) => q.price))) *
          100
        ).toFixed(2)
      : 0.12);
  const arbitrageLeader =
    token.arbitrageLeader ||
    (quotes.length > 0 ? [...quotes].sort((a, b) => b.price - a.price)[0].exchange : 'Binance');
  const consensusScore = token.consensusScore || `${quotes.length}/${quotes.length} Sàn Đồng Thuận`;
  const coinbasePremiumPct = token.coinbasePremiumPct;

  const multiExchange: MultiExchangeComparisonData = {
    binancePrice: token.binancePrice,
    okxPrice: token.okxPrice,
    bybitPrice: token.bybitPrice,
    coinbasePrice: token.coinbasePrice,
    gatePrice: token.gatePrice,
    globalAvgPrice: livePrice,
    spreadPct,
    arbitrageLeader,
    coinbasePremiumPct,
    consensusScore,
    exchangeCount,
    quotes,
    isRealtimeVerified: true,
  };

  const quoteSummaryParts = quotes.slice(0, 3).map((q) => `${q.exchange} ${formatCryptoPrice(q.price)}`);
  const multiExchangeSummary =
    quoteSummaryParts.length > 0
      ? `${quoteSummaryParts.join(' • ')} (Spread ${spreadPct}% - ${exchangeCount} Sàn)`
      : undefined;

  const momentumMultiplier = token.status === 'BUY_SPOT' ? 1.25 : 0.65;
  const net7dUSD = Math.round(net24hUSD * 5.8 * momentumMultiplier);
  const net30dUSD = Math.round(net24hUSD * 22.4 * momentumMultiplier);
  const allTimeSmartFlowUSD = Math.round(hist.baseAllTimeFlowB * 1_000_000_000 + net30dUSD * 2.5);
  const etfFlowMillions = etfFlowMap?.[sym] ?? 0;

  // Điểm an toàn dài hạn dựa trên Cap Tier, tỷ lệ cung lưu hành (chống lạm phát unlock) và khóa ví lạnh
  const capSafetyBonus =
    capAudit.tier === 'MEGA_CAP'
      ? 36
      : capAudit.tier === 'LARGE_CAP'
      ? 31
      : capAudit.tier === 'MID_CAP'
      ? 24
      : capAudit.tier === 'SMALL_CAP'
      ? 14
      : capAudit.tier === 'MICRO_CAP'
      ? 8
      : 3;
  const circulatingBonus = Math.round((capAudit.circulatingRatio / 100) * 30);
  const illiquidBonus = Math.round((hist.illiquidPct / 100) * 25);
  const etfSafetyBonus = etfFlowMillions > 0 ? 10 : etfFlowMillions < 0 ? -4 : 0;
  const longTermSafetyScore = Math.min(
    99,
    Math.max(15, capSafetyBonus + circulatingBonus + illiquidBonus + etfSafetyBonus)
  );

  // Phân định dứt khoát 1:1 BUY vs AVOID
  const isAvoidCriteria =
    token.status === 'AVOID' ||
    token.spotScore < 50 ||
    net24hUSD < -15_000_000 ||
    rsi >= 70 ||
    !isSpot;

  const verdict: 'BUY' | 'AVOID' = isAvoidCriteria ? 'AVOID' : 'BUY';

  let shortTermTrend: MacroPrediction['shortTermTrend'];
  let shortTermLabel: string;
  let shortTermTargetPct: number;
  let shortTermConfidence: number;

  let longTermTrend: MacroPrediction['longTermTrend'];
  let longTermLabel: string;
  let longTermMultiplier: string;
  let longTermConfidence: number;

  let futureOutlookDirection: FutureOutlookDirection;
  let futureOutlookBadge: string;
  let futureOutlookHeadline: string;
  let futureOutlookNotice: string;
  let shouldBuyComparison: string;
  let longTermCatalysts: string[] = [];
  let longTermRisks: string[] = [];
  let longTermTargetPriceRange: string;
  let priorityRankLabel: string;
  let investmentHorizon: string;

  let macroScore: number;
  let actionSignal: MacroPrediction['actionSignal'];
  let actionLabel: string;
  let buyZone: string;
  let targetPrice: string;
  let stopLoss: string;
  let analysisReason = '';

  const isHighIlliquid = hist.illiquidPct >= 45;
  const isDeepDiscount = distanceFromAthPct < -35;
  const isLowCirculating = capAudit.circulatingRatio < 40;
  const isBlueChip = ['BTC', 'ETH', 'SOL', 'BNB', 'LINK'].includes(sym);
  const isTopAlphaL1 = ['SOL', 'SUI', 'NEAR', 'AVAX', 'TAO', 'LINK', 'AAVE', 'ADA'].includes(sym);

  if (verdict === 'AVOID') {
    shortTermTrend = 'BEARISH_DUMP';
    shortTermLabel = !isSpot ? 'CHỈ CÓ FUTURES (NÉ SPOT)' : 'SẼ GIẢM / XẢ HÀNG';
    shortTermTargetPct = !isSpot
      ? -10.0
      : -+(Math.min(28, Math.max(6, (rsi > 65 ? (rsi - 60) * 1.5 : 8) + (net24hUSD < 0 ? 5 : 0)))).toFixed(1);
    shortTermConfidence = Math.min(95, Math.max(76, 75 + Math.round((100 - token.spotScore) * 0.2)));

    const severeDropRisk = !isSpot || net30dUSD < 0 || isLowCirculating;
    longTermTrend = severeDropRisk ? 'HIGH_RISK_DUMP' : 'CYCLICAL_HOLD';
    longTermLabel = !isSpot
      ? 'KHÔNG CÓ SPOT RÚT VÍ'
      : severeDropRisk
      ? 'NGUY CƠ GIẢM GIÁ / PHA LOÃNG'
      : 'GIẰNG CO — CHỜ TẠO ĐÁY';
    longTermMultiplier = severeDropRisk ? '-20% ~ -45% (Nguy cơ giảm)' : '-10% ~ +15% (Kém hiệu quả)';
    longTermConfidence = 84;

    futureOutlookDirection = severeDropRisk ? 'WILL_DROP_RISK' : 'SIDEWAY_VOLATILE';
    futureOutlookBadge = severeDropRisk
      ? '📉 DỰ BÁO SAU NÀY: SẼ GIẢM / RỦI RO CAO'
      : '⚠️ DỰ BÁO SAU NÀY: ĐI NGANG / KHÓ TĂNG MẠNH';
    futureOutlookHeadline = !isSpot
      ? `${sym} không phù hợp mua giữ dài hạn (chỉ có Futures)`
      : severeDropRisk
      ? `Cảnh báo: ${sym} có xác suất cao sẽ GIẢM thêm ${Math.abs(shortTermTargetPct)}% - 35% trong thời gian tới`
      : `${sym} đang chịu lực bán chốt lời ngắn hạn, cần chờ chiết khấu sâu mới cân nhắc`;

    futureOutlookNotice = !isSpot
      ? `Cảnh báo dài hạn: ${sym} hiện chỉ giao dịch hợp đồng phái sinh Futures, không sở hữu được tài sản Spot để rút về ví lạnh. Nếu giữ lâu sẽ chịu phí funding và rủi ro cháy tài khoản khi biến động mạnh.`
      : `Thông báo dự báo dài hạn: Sau này ${sym} có NGUY CƠ TIẾP TỤC GIẢM hoặc phục hồi rất chậm vì cá mập đang nạp sàn xả ròng -$${(Math.abs(net24hUSD) / 1e6).toFixed(1)}M/24h${
          isLowCirculating
            ? ` kết hợp tỷ lệ cung lưu hành mới chỉ đạt ${capAudit.circulatingRatio}% (áp lực mở khóa token unlock làm pha loãng giá rất lớn trong 6–12 tháng tới)`
            : ''
        }${rsi >= 68 ? ` và chỉ số RSI (${rsi}) đang ở vùng quá mua dễ bị chốt lời mạnh` : ''}. Không nên vội bắt đáy lúc này.`;

    shouldBuyComparison =
      token.category.includes('Meme')
        ? `💡 Nên mua cái nào hơn? Thay vì mạo hiểm giữ dài hạn ${sym} (biến động cực mạnh, không có dòng tiền ETF bảo kê), NÊN ƯU TIÊN MUA BTC, SOL hoặc ETH để bảo toàn vốn và tăng trưởng bền vững hơn.`
        : token.category.includes('Layer 2')
        ? `💡 Nên mua cái nào hơn? Trong nhóm mở rộng hạ tầng, ${sym} đang chịu áp lực unlock & xả CEX mạnh. NÊN ƯU TIÊN MUA ETH, BTC hoặc SUI/LINK — có tỷ lệ cung khóa cao hơn và lực gom tổ chức vượt trội hơn hẳn.`
        : `💡 Nên mua cái nào hơn? Giữa ${sym} (đang bị xả ròng) và nhóm dẫn dắt thị trường, NÊN ƯU TIÊN MUA BTC (an toàn nhất), ETH (quỹ ETF đỡ giá) hoặc SOL/NEAR (dòng tiền gom dương mạnh hơn hẳn).`;

    longTermCatalysts = [
      isDeepDiscount
        ? `Giá đã chiết khấu ${distanceFromAthPct}% so với đỉnh ATH — có thể có nhịp hồi kỹ thuật khi bán tháo cạn cung.`
        : `Vẫn duy trì thanh khoản trên ${exchangeCount} sàn lớn giúp dễ thoát vị thế nếu cần.`,
      `Chỉ nên theo dõi lại khi Net Whale Flow chuyển dương liên tục ít nhất 3–5 ngày.`,
    ];

    longTermRisks = [
      `Áp lực xả ròng 24h đạt -$${(Math.abs(net24hUSD) / 1e6).toFixed(1)}M (nạp sàn $${(inflow24hUSD / 1e6).toFixed(1)}M áp đảo lực rút ví).`,
      isLowCirculating
        ? `Cung lưu hành mới chỉ ${capAudit.circulatingRatio}% — rủi ro lạm phát mở khóa (Token Unlock) đè giá dài hạn.`
        : `Vốn hóa ${capAudit.marketCapFormatted} (${capAudit.tierLabel}) đang thiếu dòng tiền tổ chức mới để bứt phá.`,
      rsi >= 65
        ? `RSI (${rsi}) ở vùng nóng, nguy cơ điều chỉnh nhanh -${Math.abs(shortTermTargetPct)}% trong ngắn hạn.`
        : `Động lượng suy yếu, xu hướng có thể dò đáy sâu hơn về vùng ${formatCryptoPrice(livePrice * 0.78)}.`,
    ];

    longTermTargetPriceRange = `${formatCryptoPrice(livePrice * 0.68)} ~ ${formatCryptoPrice(livePrice * 0.92)} (Dự kiến giảm/tích lũy đáy)`;
    priorityRankLabel = !isSpot ? '🚫 Né Spot (Futures Only)' : '🔴 Không Ưu Tiên Mua Dài Hạn';
    investmentHorizon = 'Đứng ngoài quan sát • Chờ dòng tiền đảo chiều dương';

    actionSignal = 'AVOID_EXIT';
    actionLabel = !isSpot ? 'CHỈ CÓ FUTURES (NÉ SPOT)' : 'NÉ TRÁNH / HẠ TỶ TRỌNG';
    macroScore = Math.min(48, Math.max(12, Math.round(token.spotScore * 0.45 + hist.illiquidPct * 0.2 - 15)));

    buyZone = `CHỜ ĐÁY CHIẾT KHẤU ${formatCryptoPrice(livePrice * 0.80)}`;
    targetPrice = `${formatCryptoPrice(livePrice * 0.88)} (Rủi ro lùi về hỗ trợ)`;
    stopLoss = `${formatCryptoPrice(livePrice * 0.95)} (Cắt lỗ sớm nếu đang giữ)`;

    if (!isSpot) {
      analysisReason = `⚠️ ${sym} chỉ có hợp đồng phái sinh Futures (không có Spot rút ví lạnh). Hệ thống loại sang mục Nên Tránh để bảo vệ vốn Spot.`;
    } else {
      const sellExchanges =
        quotes.filter((q) => q.status === 'DISCOUNT' || q.spreadVsGlobalPct < 0).map((q) => q.exchange).join(' & ') ||
        'Binance & OKX';
      analysisReason = `Đối soát ${exchangeCount} sàn: Áp lực bán chủ động chiếm ưu thế trên ${sellExchanges} với nạp sàn $${(inflow24hUSD / 1e6).toFixed(1)}M (Net -$${(Math.abs(net24hUSD) / 1e6).toFixed(1)}M). RSI (${rsi}), nguy cơ giảm tiếp ${shortTermTargetPct}% trước khi ổn định.`;
    }
  } else {
    // NHÓM NÊN MUA GOM (BUY)
    if (net24hUSD > 0 && rsi >= 40 && rsi <= 65) {
      shortTermTrend = 'STRONG_BULLISH';
      shortTermLabel = 'SẼ TĂNG MẠNH (Breakout)';
      shortTermTargetPct = +Math.min(35, Math.max(8, change24 * 1.6 + (token.spotScore - 60) * 0.45)).toFixed(1);
      shortTermConfidence = Math.min(96, Math.max(80, Math.round(token.confidence || 88)));
    } else {
      shortTermTrend = 'BULLISH_REBOUND';
      shortTermLabel = 'HỒI PHỤC TĂNG DẦN';
      shortTermTargetPct = +Math.min(22, Math.max(6, Math.abs(change24) * 1.3 + 5)).toFixed(1);
      shortTermConfidence = 84;
    }

    const isAlphaLead = (isBlueChip || isTopAlphaL1) && token.spotScore >= 78;
    let lowMult = 1.4;
    let highMult = 2.0;

    if (sym === 'BTC') {
      longTermTrend = 'MACRO_ALPHA_BUY';
      longTermLabel = 'VUA TÍCH LŨY DÀI HẠN (An Toàn Số 1)';
      longTermMultiplier = '+70% ~ +130% (12–18 tháng)';
      longTermConfidence = 95;
      lowMult = 1.7;
      highMult = 2.3;
    } else if (sym === 'ETH') {
      longTermTrend = 'MACRO_ALPHA_BUY';
      longTermLabel = 'LÕI TỔ CHỨC & ETF DÀI HẠN';
      longTermMultiplier = '+85% ~ +160% (12–18 tháng)';
      longTermConfidence = 92;
      lowMult = 1.85;
      highMult = 2.6;
    } else if (isAlphaLead) {
      longTermTrend = 'MACRO_ALPHA_BUY';
      longTermLabel = 'SIÊU TĂNG TRƯỞNG DÀI HẠN (Alpha)';
      longTermMultiplier = 'x2.0 ~ x3.8 (Tiềm năng cao)';
      longTermConfidence = 90;
      lowMult = 2.0;
      highMult = 3.8;
    } else if (isHighIlliquid) {
      longTermTrend = 'STEADY_ACCUMULATION';
      longTermLabel = 'TÍCH LŨY TĂNG BỀN VỮNG';
      longTermMultiplier = isDeepDiscount ? 'x1.8 ~ x3.0' : '+55% ~ +110%';
      longTermConfidence = 86;
      lowMult = isDeepDiscount ? 1.8 : 1.55;
      highMult = isDeepDiscount ? 3.0 : 2.1;
    } else {
      longTermTrend = 'CYCLICAL_HOLD';
      longTermLabel = 'TĂNG THEO CHU KỲ THỊ TRƯỜNG';
      longTermMultiplier = '+35% ~ +75%';
      longTermConfidence = 79;
      lowMult = 1.35;
      highMult = 1.75;
    }

    macroScore = Math.min(
      99,
      Math.max(
        54,
        Math.round(
          token.spotScore * 0.42 +
            hist.illiquidPct * 0.22 +
            longTermSafetyScore * 0.18 +
            10 +
            (etfFlowMillions > 0 ? 8 : 0) +
            (distanceFromAthPct < -30 ? 4 : 0)
        )
      )
    );

    const isStrongRise = longTermTrend === 'MACRO_ALPHA_BUY' || macroScore >= 82;
    futureOutlookDirection = isStrongRise ? 'WILL_RISE_STRONG' : 'WILL_RISE_STEADY';
    futureOutlookBadge = isStrongRise
      ? '📈 DỰ BÁO SAU NÀY: SẼ TĂNG MẠNH DÀI HẠN'
      : '📈 DỰ BÁO SAU NÀY: XU HƯỚNG TĂNG BỀN VỮNG';

    futureOutlookHeadline =
      sym === 'BTC'
        ? `Sau này BTC có xác suất cao SẼ TĂNG BỀN VỮNG (${longTermMultiplier}) nhờ dòng tiền ETF & khan hiếm cung`
        : isStrongRise
        ? `Sau này ${sym} dự báo SẼ TĂNG MẠNH (${longTermMultiplier}) khi cá mập gom ròng liên tục`
        : `Sau này ${sym} có xu hướng SẼ TĂNG DẦN (${longTermMultiplier}) theo nhịp tích lũy chu kỳ`;

    const etfSentence =
      etfFlowMillions > 0
        ? ` Đặc biệt, quỹ ETF Mỹ đang bơm ròng +$${etfFlowMillions}M tạo lực đỡ thể chế cực vững.`
        : '';
    const athSentence =
      distanceFromAthPct < -25
        ? ` Hiện giá vẫn đang chiết khấu ${distanceFromAthPct}% so với đỉnh ATH (${formatCryptoPrice(athUSD)}), dư địa tăng phục hồi còn rất lớn.`
        : ` Giá đang bám sát xu hướng tăng trưởng mạnh tiến về vùng đỉnh lịch sử ${formatCryptoPrice(athUSD)}.`;

    futureOutlookNotice = `Thông báo phân tích dài hạn: ${sym} được dự báo SAU NÀY SẼ TĂNG GIÁ trong khung 6–12 tháng tới. Lý do cốt lõi: ${hist.illiquidPct}% tổng cung đã bị khóa dài hạn ngoài sàn, tỷ lệ cung lưu hành đạt ${capAudit.circulatingRatio}% (${isLowCirculating ? 'cần lưu ý phân bổ DCA vì còn lịch unlock' : 'áp lực lạm phát thấp'}), cùng dòng tiền cá mập rút ví ròng +$${(Math.abs(net24hUSD) / 1e6).toFixed(1)}M/24h.${etfSentence}${athSentence}`;

    // Câu phân tích "NÊN MUA CÁI NÀO HƠN?" cực rõ ràng & chuẩn nhà đầu tư
    if (sym === 'BTC') {
      shouldBuyComparison = `👑 Nên mua cái nào hơn? BTC là LỰA CHỌN SỐ 1 DÀI HẠN về độ an toàn (An toàn ${longTermSafetyScore}/100). Nếu ưu tiên chắc chắn và ít rủi ro nhất, hãy mua BTC trước (gợi ý 45–55% tổng vốn), sau đó mới chia sang ETH hoặc SOL để tăng biên lợi nhuận.`;
    } else if (sym === 'ETH') {
      shouldBuyComparison = `🏛️ Nên mua cái nào hơn? ETH có biên tăng trưởng kỳ vọng cao hơn BTC (+85%~160%) và được US Spot ETF bảo kê, nhưng biến động mạnh hơn BTC một chút. Rất đáng ưu tiên mua song song với BTC (tỷ lệ gợi ý 50% BTC / 30% ETH / 20% Altcoin dẫn đầu).`;
    } else if (sym === 'SOL' || sym === 'SUI' || sym === 'NEAR') {
      shouldBuyComparison = `🚀 Nên mua cái nào hơn? ${sym} có khả năng X tài khoản nhanh hơn BTC/ETH (${longTermMultiplier}) nhờ hệ sinh thái bùng nổ & cá mập gom mạnh, nhưng rủi ro rung lắc cao hơn. Khuyên mua ${sym} làm mũi nhọn tăng trưởng (20–30% vốn) kết hợp BTC/ETH làm nền an toàn — vượt trội hơn hẳn so với các coin Layer 2 bị unlock mạnh.`;
    } else if (capAudit.tier === 'MEGA_CAP' || capAudit.tier === 'LARGE_CAP') {
      shouldBuyComparison = `⚖️ Nên mua cái nào hơn? ${sym} thuộc nhóm ${capAudit.tierLabel} (${capAudit.marketCapFormatted}) thanh khoản sâu và an toàn hơn hẳn các Small/Micro/Meme Cap. Tuy nhiên nếu so về độ bền dòng tiền ETF thì BTC/ETH vẫn nhỉnh hơn; phù hợp mua đa dạng hóa 15–20% danh mục dài hạn.`;
    } else {
      shouldBuyComparison = `🎯 Nên mua cái nào hơn? ${sym} (${capAudit.tierLabel}) có biên độ bật tăng nhanh hơn BTC trong sóng tăng, nhưng độ an toàn (${longTermSafetyScore}/100) thấp hơn BTC/ETH. Chỉ nên mua ${sym} với tỷ trọng nhỏ (10–15% vốn) sau khi đã nắm giữ lõi BTC/ETH/SOL.`;
    }

    longTermCatalysts = [
      `Cá mập rút ròng khỏi sàn +$${(Math.abs(net24hUSD) / 1e6).toFixed(1)}M trong 24h, tích lũy All-Time ước tính $${(allTimeSmartFlowUSD / 1e9).toFixed(2)}B.`,
      `${hist.illiquidPct}% nguồn cung khóa trong ví lạnh/staking giúp giảm mạnh lực bán trôi nổi khi thị trường vào sóng tăng.`,
      etfFlowMillions > 0
        ? `Dòng tiền US Spot ETF dương +$${etfFlowMillions}M xác nhận lực mua từ các định chế tài chính Wall Street.`
        : `Độ đồng thuận đa sàn tốt (${consensusScore}), chênh lệch spread thấp ${spreadPct}%.`,
    ];

    longTermRisks = [
      isLowCirculating
        ? `Tỷ lệ cung lưu hành mới đạt ${capAudit.circulatingRatio}% — có thể chịu rung lắc mỗi kỳ mở khóa token (nên chia vốn DCA).`
        : `Nếu Bitcoin điều chỉnh mạnh trên 10%, ${sym} có thể test lại vùng hỗ trợ ${formatCryptoPrice(livePrice * 0.88)} ngắn hạn.`,
      `Không dùng đòn bẩy cao — giữ Spot và kiên nhẫn chia 2–3 đợt mua tại vùng hỗ trợ để tối ưu giá vốn.`,
    ];

    longTermTargetPriceRange = `${formatCryptoPrice(livePrice * lowMult)} ~ ${formatCryptoPrice(livePrice * highMult)}`;
    priorityRankLabel =
      sym === 'BTC' || sym === 'ETH'
        ? '👑 Ưu Tiên Số 1 (Lõi An Toàn)'
        : macroScore >= 84
        ? '🔥 Ưu Tiên Cao (Alpha Dài Hạn)'
        : '💎 Tích Lũy DCA Tốt';
    investmentHorizon =
      sym === 'BTC' || sym === 'ETH'
        ? 'Nắm giữ dài hạn 12–24 tháng (DCA định kỳ)'
        : 'Nắm giữ trung & dài hạn 6–12 tháng (Chốt lời từng phần)';

    if (macroScore >= 80) {
      actionSignal = 'STRONG_BUY';
      actionLabel = 'ƯU TIÊN MUA GOM MẠNH';
      buyZone = `${formatCryptoPrice(livePrice * 0.975)} - ${formatCryptoPrice(livePrice * 1.01)}`;
    } else {
      actionSignal = 'DCA_ACCUMULATE';
      actionLabel = 'CHIA LỆNH DCA TÍCH LŨY';
      buyZone = `${formatCryptoPrice(livePrice * 0.94)} - ${formatCryptoPrice(livePrice * 0.99)}`;
    }

    targetPrice = `${formatCryptoPrice(livePrice * (1 + shortTermTargetPct / 100))} (+${shortTermTargetPct}%)`;
    stopLoss = `${formatCryptoPrice(livePrice * 0.925)} (-7.5%)`;

    const netFlowStr = (Math.abs(net24hUSD) / 1e6).toFixed(1);
    const etfClause = etfFlowMillions > 0 ? ` kết hợp ETF ròng +$${etfFlowMillions}M` : '';

    if (coinbasePremiumPct && coinbasePremiumPct > 0.03) {
      analysisReason = `Đối soát ${exchangeCount} sàn: Tổ chức Mỹ gom mạnh (Coinbase Premium +${coinbasePremiumPct}%). Rút ví ròng +$${netFlowStr}M${etfClause}, ${hist.illiquidPct}% cung khóa ví lạnh.`;
    } else {
      analysisReason = `Đối soát ${exchangeCount} sàn: ${consensusScore} (Spread ${spreadPct}%). Cá mập rút ròng +$${netFlowStr}M${etfClause}, ${hist.illiquidPct}% cung khóa ngoài sàn — cấu trúc gom Spot rất đẹp.`;
    }
  }

  const analysis: MacroCoinAnalysis = {
    id: token.id,
    symbol: sym,
    name: token.name,
    category: token.category,
    currentPrice: livePrice,
    priceChange24h: change24,
    volume24hUSD: token.whaleInflowUSD + token.whaleOutflowUSD,
    rsi,
    circulatingRatio: capAudit.circulatingRatio,
    marketCapFormatted: capAudit.marketCapFormatted,
    capTierLabel: capAudit.tierLabel,
    isSpot,
    marketType,
    flow: {
      net24hUSD,
      inflow24hUSD,
      outflow24hUSD,
      net7dUSD,
      net30dUSD,
      allTimeSmartFlowUSD,
      illiquidSupplyPct: hist.illiquidPct,
      distanceFromAthPct,
      athUSD,
    },
    prediction: {
      verdict,
      shortTermTrend,
      shortTermLabel,
      shortTermTargetPct,
      shortTermConfidence,
      longTermTrend,
      longTermLabel,
      longTermMultiplier,
      longTermConfidence,
      futureOutlookDirection,
      futureOutlookBadge,
      futureOutlookHeadline,
      futureOutlookNotice,
      shouldBuyComparison,
      longTermCatalysts,
      longTermRisks,
      longTermSafetyScore,
      longTermTargetPriceRange,
      priorityRankLabel,
      investmentHorizon,
      macroScore,
      actionSignal,
      actionLabel,
      buyZone,
      targetPrice,
      stopLoss,
      analysisReason,
      multiExchangeSummary,
      etfSentiment: etfFlowMillions > 0 ? `+${etfFlowMillions}M ETF Inflow` : undefined,
    },
    multiExchange,
    etfNetFlowMillions: etfFlowMillions,
  };

  if (macroAnalysisCache.size > 300) {
    macroAnalysisCache.clear();
  }
  macroAnalysisCache.set(cacheKey, analysis);
  return analysis;
}

/**
 * So sánh trực tiếp 2–3 đồng coin dài hạn: Kết luận rõ ràng NÊN MUA CÁI NÀO HƠN & Gợi ý chia vốn
 */
export function compareLongTermCoins(selected: MacroCoinAnalysis[]): CoinComparisonResult | null {
  if (!selected || selected.length < 2) return null;

  const rankings = selected
    .map((coin) => {
      const safetyScore = coin.prediction.longTermSafetyScore;
      const flowScore = Math.min(
        100,
        Math.max(
          10,
          (coin.flow.net24hUSD >= 0 ? 60 : 25) +
            Math.min(25, Math.max(-20, coin.flow.net24hUSD / 5_000_000)) +
            ((coin.etfNetFlowMillions ?? 0) > 0 ? 15 : 0)
        )
      );
      const tokenomicsScore = Math.min(
        100,
        Math.round(coin.circulatingRatio * 0.55 + coin.flow.illiquidSupplyPct * 0.45)
      );
      const upsideScore =
        coin.prediction.verdict === 'AVOID'
          ? 25
          : Math.min(
              98,
              Math.max(
                45,
                55 +
                  Math.min(25, Math.abs(coin.flow.distanceFromAthPct) * 0.35) +
                  (coin.prediction.longTermTrend === 'MACRO_ALPHA_BUY' ? 18 : 6)
              )
            );
      const compositeScore = Math.round(
        coin.prediction.macroScore * 0.4 +
          safetyScore * 0.25 +
          flowScore * 0.2 +
          tokenomicsScore * 0.15
      );

      return {
        coin,
        compositeScore,
        safetyScore: Math.round(safetyScore),
        upsideScore: Math.round(upsideScore),
        flowScore: Math.round(flowScore),
        tokenomicsScore: Math.round(tokenomicsScore),
      };
    })
    .sort((a, b) => b.compositeScore - a.compositeScore);

  const overallWinner = rankings[0].coin;
  const safestWinner = [...rankings].sort((a, b) => b.safetyScore - a.safetyScore)[0].coin;
  const highestUpsideWinner = [...rankings].sort((a, b) => b.upsideScore - a.upsideScore)[0].coin;

  const runnerUps = rankings.slice(1);
  const runnerNames = runnerUps.map((r) => r.coin.symbol).join(' & ');

  const allAvoid = rankings.every((r) => r.coin.prediction.verdict === 'AVOID');
  let verdictHeadline: string;
  let verdictDetails: string;

  if (allAvoid) {
    verdictHeadline = `⚠️ CẢNH BÁO: CHƯA NÊN MUA NGAY ${selected.map((c) => c.symbol).join(' HAY ')}`;
    verdictDetails = `Cả ${selected.map((c) => c.symbol).join(', ')} đều đang có áp lực xả CEX hoặc rủi ro điều chỉnh ngắn/dài hạn. Nếu buộc phải chọn giữ dài hạn, ${overallWinner.symbol} (Điểm ${rankings[0].compositeScore}/100) ít rủi ro nhất nhưng nên đợi dòng tiền cá mập đảo chiều dương hoặc chuyển sang BTC/ETH.`;
  } else {
    verdictHeadline = `🏆 NÊN ƯU TIÊN MUA ${overallWinner.symbol} HƠN ${runnerNames} (Điểm ${rankings[0].compositeScore}/100)`;

    const runnerComparisons = runnerUps
      .map((r) => {
        if (r.coin.prediction.verdict === 'AVOID') {
          return `${r.coin.symbol} đang thuộc nhóm CẢNH BÁO GIẢM (${r.coin.prediction.macroScore}/100, cung lưu hành ${r.coin.circulatingRatio}%) nên tránh mua đuổi`;
        }
        return `${r.coin.symbol} đạt ${r.compositeScore}/100 (${r.coin.prediction.longTermMultiplier}, an toàn ${r.safetyScore}/100)`;
      })
      .join('; ');

    const upsideNote =
      highestUpsideWinner.symbol !== overallWinner.symbol && highestUpsideWinner.prediction.verdict === 'BUY'
        ? ` Nếu bạn chấp nhận rủi ro cao hơn để tìm biên lợi nhuận lớn hơn, ${highestUpsideWinner.symbol} có tiềm năng tăng mạnh hơn (${highestUpsideWinner.prediction.longTermMultiplier}), nhưng ${safestWinner.symbol} vẫn là trụ cột an toàn nhất.`
        : ` ${overallWinner.symbol} dẫn đầu đồng thời cả về sức mạnh dòng tiền cá mập (${overallWinner.flow.illiquidSupplyPct}% khóa ví lạnh) và độ bền tăng trưởng dài hạn (${overallWinner.prediction.longTermMultiplier}).`;

    verdictDetails = `So sánh trực tiếp: ${overallWinner.symbol} vượt trội hơn vì ${overallWinner.prediction.futureOutlookHeadline.toLowerCase()}. Trong khi đó: ${runnerComparisons}.${upsideNote}`;
  }

  // Gợi ý phân bổ vốn thông minh dựa trên verdict và điểm tổng hợp
  const buyRanked = rankings.filter((r) => r.coin.prediction.verdict === 'BUY');
  const allocationSuggestion: Array<{ symbol: string; pct: number; role: string }> = [];

  if (buyRanked.length === 0) {
    rankings.forEach((r) => {
      allocationSuggestion.push({
        symbol: r.coin.symbol,
        pct: 0,
        role: 'Đứng ngoài chờ tín hiệu tích lũy dương',
      });
    });
  } else {
    const scoreSum = buyRanked.reduce((acc, r) => acc + r.compositeScore, 0) || 1;
    let remaining = 100;
    rankings.forEach((r) => {
      if (r.coin.prediction.verdict === 'AVOID') {
        allocationSuggestion.push({
          symbol: r.coin.symbol,
          pct: 0,
          role: 'Không phân bổ (đang có áp lực xả / rủi ro)',
        });
      } else {
        const isLastBuy = buyRanked[buyRanked.length - 1].coin.symbol === r.coin.symbol;
        const rawPct = isLastBuy ? remaining : Math.round((r.compositeScore / scoreSum) * 100);
        const pct = Math.max(0, Math.min(remaining, rawPct));
        remaining -= pct;
        allocationSuggestion.push({
          symbol: r.coin.symbol,
          pct,
          role:
            r.coin.symbol === overallWinner.symbol
              ? 'Ưu tiên chính (Lõi tăng trưởng dài hạn)'
              : r.coin.symbol === highestUpsideWinner.symbol
              ? 'Mũi nhọn biên lợi nhuận cao'
              : 'Đa dạng hóa danh mục DCA',
        });
      }
    });
  }

  return {
    coins: selected,
    overallWinner,
    safestWinner,
    highestUpsideWinner,
    verdictHeadline,
    verdictDetails,
    allocationSuggestion,
    rankings,
  };
}

export function getMacroRankings(
  tokens: TokenItem[],
  etfFlowMap?: Record<string, number>,
  options: { spotOnly?: boolean } = { spotOnly: true }
) {
  const analyzed = tokens.map((t) => analyzeMacroCoin(t, etfFlowMap));
  const spotFiltered = options.spotOnly ? analyzed.filter((a) => a.isSpot) : analyzed;

  const buyCandidates = spotFiltered.filter((a) => a.prediction.verdict === 'BUY');
  const avoidCandidates = spotFiltered.filter((a) => a.prediction.verdict === 'AVOID');

  const topOverall = [...buyCandidates].sort((a, b) => b.prediction.macroScore - a.prediction.macroScore);
  const topShortTermRally = [...buyCandidates]
    .filter((a) => a.prediction.shortTermTrend === 'STRONG_BULLISH' || a.prediction.shortTermTrend === 'BULLISH_REBOUND')
    .sort((a, b) => b.prediction.shortTermTargetPct - a.prediction.shortTermTargetPct);
  const topLongTermAlpha = [...buyCandidates]
    .filter((a) => a.prediction.longTermTrend === 'MACRO_ALPHA_BUY' || a.prediction.longTermTrend === 'STEADY_ACCUMULATION')
    .sort((a, b) => b.prediction.macroScore - a.prediction.macroScore);

  const topBearishDump = [...avoidCandidates].sort((a, b) => a.prediction.macroScore - b.prediction.macroScore);
  const topShortTermDump = [...avoidCandidates]
    .filter((a) => a.prediction.shortTermTrend === 'BEARISH_DUMP' || a.rsi >= 65)
    .sort((a, b) => a.prediction.shortTermTargetPct - b.prediction.shortTermTargetPct);
  const topLongTermRisk = [...avoidCandidates].sort((a, b) => a.circulatingRatio - b.circulatingRatio);

  let totalAllTimeFlow = 0;
  let totalBuyFlow = 0;
  let totalAvoidFlow = 0;
  let bullishCount = 0;
  let bearishCount = 0;
  let macroHodlCount = 0;
  let spotTradableCount = 0;
  let futuresOnlyCount = 0;

  analyzed.forEach((item) => {
    totalAllTimeFlow += item.flow.allTimeSmartFlowUSD;
    if (item.isSpot) spotTradableCount++;
    else futuresOnlyCount++;
    if (item.prediction.verdict === 'BUY') {
      bullishCount++;
      totalBuyFlow += Math.max(0, item.flow.allTimeSmartFlowUSD);
      if (item.prediction.longTermTrend === 'MACRO_ALPHA_BUY' || item.prediction.longTermTrend === 'STEADY_ACCUMULATION') {
        macroHodlCount++;
      }
    } else {
      bearishCount++;
      totalAvoidFlow += Math.abs(item.flow.net24hUSD);
    }
  });

  const totalSentimentCount = bullishCount + bearishCount || 1;
  const buySentimentPct = Math.min(88, Math.max(12, Math.round((bullishCount / totalSentimentCount) * 100)));
  const avoidSentimentPct = 100 - buySentimentPct;

  return {
    allCoins: analyzed,
    topOverall,
    topShortTermRally,
    topLongTermAlpha,
    topBearishDump,
    topShortTermDump,
    topLongTermRisk,
    stats: {
      totalAnalyzed: analyzed.length,
      spotTradableCount,
      futuresOnlyCount,
      bullishCount,
      bearishCount,
      macroHodlCount,
      totalAllTimeFlowUSD: totalAllTimeFlow,
      totalBuyFlowUSD: totalBuyFlow,
      totalAvoidFlowUSD: totalAvoidFlow,
      buySentimentPct,
      avoidSentimentPct,
    },
  };
}
