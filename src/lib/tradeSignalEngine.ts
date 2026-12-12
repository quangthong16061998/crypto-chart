import type { TokenItem } from '@/components/TokenIcon';
import { getCapTierAudit, CapTier } from '@/lib/capTierEngine';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { computeWhaleSharkSplit, SmartMoneyBreakdown } from '@/config/top300Coins';

export type TradeActionType =
  | 'STRONG_SPOT_LONG'
  | 'BREAKOUT_SWING'
  | 'DCA_ACCUMULATE'
  | 'OVERSOLD_BOUNCE'
  | 'SHORT_OR_AVOID';

export type TradePlaybook =
  | 'TOP_BUY'
  | 'MOMENTUM'
  | 'SAFE_SPOT'
  | 'REVERSAL'
  | 'AVOID_SHORT';

export interface TradeSignalItem {
  token: TokenItem;
  marketCapRank: number;
  capTier: CapTier;
  capTierLabel: string;
  marketCapFormatted: string;
  marketCapUSD: number;
  buyProbabilityPct: number; // 12 - 97%
  strengthScore: number; // 0 - 100
  action: TradeActionType;
  actionLabel: string;
  highlightReason: string;
  entryZone: string;
  tp1: string;
  tp2: string;
  stopLoss: string;
  riskReward: string;
  etfNetFlowM: number;
  smartMoney: SmartMoneyBreakdown;
  playbooks: TradePlaybook[];
}

export interface SectorHeatItem {
  sector: string;
  coinCount: number;
  avgBuyProb: number;
  totalNetFlowM: number;
  topCoin: string;
  topCoinProb: number;
  sentiment: 'HOT' | 'WARM' | 'NEUTRAL' | 'COLD';
}

export interface MarketRegimeSummary {
  regime: 'RISK_ON' | 'SELECTIVE_ROTATION' | 'DEFENSIVE';
  badge: string;
  headline: string;
  subtext: string;
  allocationSuggestion: string;
  top100BuyCount: number;
  top100AvoidCount: number;
  top100BuyPct: number;
  top100WhaleNetM: number;
  top100SharkNetM: number;
  etfNetM: number;
  fearGreedValue: number;
  sectorHeat: SectorHeatItem[];
}

function normalizeSector(category: string): string {
  const c = category.toLowerCase();
  if (c.includes('ai')) return 'AI & Data';
  if (c.includes('layer 1') || c.includes('l1')) return 'Layer 1';
  if (c.includes('layer 2') || c.includes('l2') || c.includes('zk')) return 'Layer 2';
  if (c.includes('defi') || c.includes('perp') || c.includes('staking')) return 'DeFi';
  if (c.includes('meme')) return 'Meme';
  if (c.includes('rwa')) return 'RWA';
  if (c.includes('gaming') || c.includes('nft')) return 'Gaming & NFT';
  if (c.includes('infra') || c.includes('oracle')) return 'Infra';
  return 'Payment & Khác';
}

/**
 * Chấm điểm Tỉ Lệ Nên Mua (%) & Tín Hiệu "Nên Đánh Gì Hiện Tại" cho từng đồng coin
 */
export function evaluateTradeSignal(
  token: TokenItem,
  etfFlowMap: Record<string, number> = {}
): TradeSignalItem {
  const livePrice = token.globalAvgPrice || token.binancePrice || token.basePrice || 1;
  const audit = getCapTierAudit({
    symbol: token.symbol,
    name: token.name,
    basePrice: livePrice,
    globalAvgPrice: livePrice,
    marketCapUSD: token.marketCapUSD,
  });

  const rank = token.marketCapRank || 999;
  const etfNetFlowM = etfFlowMap[token.symbol.toUpperCase()] ?? 0;

  const smartMoney: SmartMoneyBreakdown =
    token.megaWhaleOutflowUSD !== undefined && token.sharkOutflowUSD !== undefined
      ? {
          megaWhaleInflowUSD: token.megaWhaleInflowUSD ?? 0,
          megaWhaleOutflowUSD: token.megaWhaleOutflowUSD ?? 0,
          megaWhaleNetUSD: token.megaWhaleNetUSD ?? 0,
          sharkInflowUSD: token.sharkInflowUSD ?? 0,
          sharkOutflowUSD: token.sharkOutflowUSD ?? 0,
          sharkNetUSD: token.sharkNetUSD ?? 0,
          whaleSharkConsensus: token.whaleSharkConsensus ?? 'BOTH_BUY',
        }
      : computeWhaleSharkSplit({
          symbol: token.symbol,
          inflowM: token.whaleInflowUSD,
          outflowM: token.whaleOutflowUSD,
          marketCapUSD: audit.marketCapUSD,
          priceChange24h: token.priceChange24h,
          coinbasePremiumPct: token.coinbasePremiumPct,
          rank,
        });

  const totalFlow = token.whaleInflowUSD + token.whaleOutflowUSD || 1;
  const outflowRatio = token.whaleOutflowUSD / totalFlow; // 0..1

  // 1. Thành phần Dòng tiền Cá Voi + Cá Mập (0 - 34 điểm)
  const flowPts = Math.round(outflowRatio * 34);

  // 2. Thành phần Spot Score hiện tại (0 - 28 điểm)
  const spotPts = Math.round((token.spotScore / 100) * 28);

  // 3. Thành phần Đồng thuận Cá Voi & Cá Mập (-14 .. +14 điểm)
  const consensusPts =
    smartMoney.whaleSharkConsensus === 'BOTH_BUY'
      ? 14
      : smartMoney.whaleSharkConsensus === 'WHALE_BUY_SHARK_SELL'
      ? 6
      : smartMoney.whaleSharkConsensus === 'SHARK_BUY_WHALE_SELL'
      ? 4
      : -14;

  // 4. Thành phần RSI tối ưu (-14 .. +11 điểm)
  const rsiPts =
    token.rsi >= 45 && token.rsi <= 64
      ? 11
      : token.rsi >= 36 && token.rsi < 45
      ? 7
      : token.rsi > 64 && token.rsi <= 70
      ? 4
      : token.rsi < 36
      ? 2
      : -14;

  // 5. Thành phần ETF & Thanh khoản Top 100 (-4 .. +10 điểm)
  const etfPts = etfNetFlowM >= 25 ? 7 : etfNetFlowM > 0 ? 4 : etfNetFlowM < -25 ? -5 : 0;
  const capLiquidityPts =
    audit.tier === 'MEGA_CAP'
      ? 7
      : audit.tier === 'LARGE_CAP'
      ? 6
      : audit.tier === 'MID_CAP'
      ? 4
      : audit.tier === 'SMALL_CAP'
      ? 2
      : audit.tier === 'MICRO_CAP'
      ? -1
      : -5;

  // 6. Phạt nếu Futures-only hoặc đang gãy mạnh
  const spotTradablePenalty = token.isSpot === false || token.futuresOnly ? -12 : 0;
  const momentumAdj = Math.max(-6, Math.min(6, Math.round(token.priceChange24h * 0.45)));

  const rawBuyProb =
    flowPts + spotPts + consensusPts + rsiPts + etfPts + capLiquidityPts + momentumAdj + spotTradablePenalty;
  const buyProbabilityPct = Math.min(97, Math.max(12, Math.round(rawBuyProb)));

  // Điểm sức mạnh tổng hợp (dùng xếp hạng trong Top 100)
  const rankBonus = rank <= 20 ? 6 : rank <= 50 ? 4 : rank <= 100 ? 2 : 0;
  const strengthScore = Math.min(99, Math.max(10, Math.round(buyProbabilityPct * 0.88 + rankBonus + (token.priceChange24h > 0 ? 4 : 0))));

  // Phân loại hành động đánh hiện tại
  let action: TradeActionType;
  let actionLabel: string;
  const playbooks: TradePlaybook[] = [];

  if (buyProbabilityPct >= 80 && smartMoney.whaleSharkConsensus === 'BOTH_BUY') {
    action = 'STRONG_SPOT_LONG';
    actionLabel = 'MUA SPOT / LONG MẠNH';
    playbooks.push('TOP_BUY');
  } else if (buyProbabilityPct >= 70 && token.priceChange24h >= 3.5 && token.rsi <= 68) {
    action = 'BREAKOUT_SWING';
    actionLabel = 'ĐÁNH BREAKOUT SÓNG NGẮN';
    playbooks.push('TOP_BUY', 'MOMENTUM');
  } else if (buyProbabilityPct >= 62 && token.rsi <= 46 && smartMoney.megaWhaleNetUSD > 0) {
    action = 'OVERSOLD_BOUNCE';
    actionLabel = 'BẮT ĐÁY HỒI PHỤC';
    playbooks.push('REVERSAL');
  } else if (buyProbabilityPct >= 60) {
    action = 'DCA_ACCUMULATE';
    actionLabel = 'DCA GOM AN TOÀN';
    playbooks.push('SAFE_SPOT');
  } else {
    action = 'SHORT_OR_AVOID';
    actionLabel = token.rsi > 70 ? 'QUÁ MUA — KHÔNG FOMO' : 'NÉ / CANH SHORT HỒI';
    playbooks.push('AVOID_SHORT');
  }

  // Bổ sung tag playbook chính xác để mỗi tab lọc đều đầy đủ kèo chất lượng
  if (buyProbabilityPct >= 72 && !playbooks.includes('TOP_BUY')) playbooks.push('TOP_BUY');
  if (token.priceChange24h >= 2.5 && buyProbabilityPct >= 64 && token.rsi <= 69 && !playbooks.includes('MOMENTUM')) {
    playbooks.push('MOMENTUM');
  }
  if (
    (audit.tier === 'MEGA_CAP' || audit.tier === 'LARGE_CAP' || audit.tier === 'MID_CAP') &&
    buyProbabilityPct >= 64 &&
    smartMoney.megaWhaleNetUSD >= 0 &&
    !playbooks.includes('SAFE_SPOT')
  ) {
    playbooks.push('SAFE_SPOT');
  }
  if (token.rsi <= 52 && buyProbabilityPct >= 56 && token.netWhaleFlow >= 0 && !playbooks.includes('REVERSAL')) {
    playbooks.push('REVERSAL');
  }
  if ((buyProbabilityPct < 52 || token.netWhaleFlow < 0 || token.rsi > 71) && !playbooks.includes('AVOID_SHORT')) {
    playbooks.push('AVOID_SHORT');
  }

  // Tính Entry / TP1 / TP2 / SL sát giá live hiện tại
  const volMult =
    audit.tier === 'MEGA_CAP'
      ? 1
      : audit.tier === 'LARGE_CAP'
      ? 1.25
      : audit.tier === 'MID_CAP'
      ? 1.55
      : 1.9;

  const isBear = action === 'SHORT_OR_AVOID';
  const entryLow = livePrice * (isBear ? 1.01 : 0.982);
  const entryHigh = livePrice * (isBear ? 1.03 : 1.004);
  const slPct = 0.055 * volMult;
  const tp1Pct = 0.095 * volMult;
  const tp2Pct = 0.185 * volMult;

  const entryZone = `${formatCryptoPrice(entryLow)} – ${formatCryptoPrice(entryHigh)}`;
  const stopLoss = isBear
    ? formatCryptoPrice(livePrice * (1 + slPct))
    : formatCryptoPrice(livePrice * (1 - slPct));
  const tp1 = isBear
    ? formatCryptoPrice(livePrice * (1 - tp1Pct * 0.8))
    : formatCryptoPrice(livePrice * (1 + tp1Pct));
  const tp2 = isBear
    ? formatCryptoPrice(livePrice * (1 - tp2Pct * 0.75))
    : formatCryptoPrice(livePrice * (1 + tp2Pct));
  const rrNum = +(tp2Pct / Math.max(0.01, slPct)).toFixed(1);
  const riskReward = `1 : ${Math.max(1.8, rrNum)}`;

  // Lý do nổi bật ngắn gọn súc tích
  const reasonParts: string[] = [];
  if (smartMoney.whaleSharkConsensus === 'BOTH_BUY') {
    reasonParts.push(`Voi (+$${smartMoney.megaWhaleNetUSD}M) & Mập (+$${smartMoney.sharkNetUSD}M) cùng gom`);
  } else if (smartMoney.megaWhaleNetUSD > 0) {
    reasonParts.push(`Cá Voi rút ví +$${smartMoney.megaWhaleNetUSD}M`);
  } else if (smartMoney.sharkNetUSD > 0) {
    reasonParts.push(`Cá Mập đẩy sóng +$${smartMoney.sharkNetUSD}M`);
  } else {
    reasonParts.push(`Áp lực xả ròng -$${Math.abs(token.netWhaleFlow).toFixed(1)}M`);
  }

  if (etfNetFlowM > 0) {
    reasonParts.push(`ETF +$${etfNetFlowM}M`);
  } else if (etfNetFlowM < 0) {
    reasonParts.push(`ETF -$${Math.abs(etfNetFlowM)}M`);
  }
  reasonParts.push(`RSI ${token.rsi}`);

  return {
    token,
    marketCapRank: rank,
    capTier: audit.tier,
    capTierLabel: audit.tierLabel,
    marketCapFormatted: audit.marketCapFormatted,
    marketCapUSD: audit.marketCapUSD,
    buyProbabilityPct,
    strengthScore,
    action,
    actionLabel,
    highlightReason: reasonParts.join(' • '),
    entryZone,
    tp1,
    tp2,
    stopLoss,
    riskReward,
    etfNetFlowM,
    smartMoney,
    playbooks,
  };
}

/**
 * Tổng hợp Bối Cảnh Thị Trường & Bản Đồ Nhiệt Top 100 cho trung tâm "Nên Đánh Gì Hiện Tại"
 */
export function buildMarketRegimeSummary(
  top100Signals: TradeSignalItem[],
  etfNetM: number,
  fearGreedValue: number
): MarketRegimeSummary {
  let buyCount = 0;
  let avoidCount = 0;
  let whaleNetM = 0;
  let sharkNetM = 0;

  const sectorMap = new Map<
    string,
    { count: number; sumProb: number; sumNetM: number; topCoin: string; topProb: number }
  >();

  for (const sig of top100Signals) {
    if (sig.buyProbabilityPct >= 62) buyCount++;
    else avoidCount++;

    whaleNetM += sig.smartMoney.megaWhaleNetUSD;
    sharkNetM += sig.smartMoney.sharkNetUSD;

    const sector = normalizeSector(sig.token.category);
    const prev = sectorMap.get(sector) || {
      count: 0,
      sumProb: 0,
      sumNetM: 0,
      topCoin: sig.token.symbol,
      topProb: -1,
    };
    prev.count += 1;
    prev.sumProb += sig.buyProbabilityPct;
    prev.sumNetM += sig.token.netWhaleFlow;
    if (sig.buyProbabilityPct > prev.topProb) {
      prev.topProb = sig.buyProbabilityPct;
      prev.topCoin = sig.token.symbol;
    }
    sectorMap.set(sector, prev);
  }

  const total = top100Signals.length || 1;
  const buyPct = Math.round((buyCount / total) * 100);
  const totalSmartNet = whaleNetM + sharkNetM;

  let regime: MarketRegimeSummary['regime'];
  let badge: string;
  let headline: string;
  let subtext: string;
  let allocationSuggestion: string;

  if (buyPct >= 56 && totalSmartNet >= 0 && etfNetM >= -20) {
    regime = 'RISK_ON';
    badge = '🟢 RISK-ON — ƯU TIÊN ĐÁNH LÊN';
    headline = 'Dòng tiền Cá Voi & Cá Mập đang áp đảo Top 100 — Ưu tiên Mua Spot / Long các đồng dẫn sóng';
    subtext = `${buyCount}/${total} coin Top 100 đạt chuẩn mua (${buyPct}%). Cá Voi gom ròng +$${whaleNetM.toFixed(0)}M và Cá Mập +$${sharkNetM.toFixed(0)}M.`;
    allocationSuggestion = '50% Trụ Mega/Large (BTC, ETH, SOL) • 35% Altcoin Top 100 Dòng Tiền Mạnh • 15% USDT dự phòng';
  } else if (buyPct >= 38) {
    regime = 'SELECTIVE_ROTATION';
    badge = '🟡 PHÂN HÓA — CHỌN LỌC KỸ';
    headline = 'Thị trường đang phân hóa dòng tiền — Chỉ đánh các mã Top 100 có cả Cá Voi & Cá Mập cùng gom';
    subtext = `Chỉ ${buyCount}/${total} coin Top 100 có xác suất mua cao. Hạn chế FOMO diện rộng, tập trung vào nhóm ngành hút tiền mạnh nhất.`;
    allocationSuggestion = '45% Trụ lớn dẫn sóng • 25% Săn Breakout chọn lọc • 30% USDT chờ nhịp rung lắc';
  } else {
    regime = 'DEFENSIVE';
    badge = '🔴 PHÒNG THỦ — HẠ TỶ TRỌNG';
    headline = 'Áp lực xả trên sàn tăng cao — Ưu tiên giữ USDT, chỉ DCA nhỏ các trụ mạnh hoặc canh Short mã yếu';
    subtext = `${avoidCount}/${total} coin Top 100 đang chịu áp lực nạp sàn hoặc quá mua. Kỷ luật bảo toàn vốn là số 1.`;
    allocationSuggestion = '30% BTC/ETH trụ an toàn • 10% Đánh hồi kỹ thuật • 60% USDT phòng thủ';
  }

  const sectorHeat: SectorHeatItem[] = Array.from(sectorMap.entries())
    .map(([sector, st]) => {
      const avgBuyProb = Math.round(st.sumProb / Math.max(1, st.count));
      const totalNetFlowM = +st.sumNetM.toFixed(1);
      const sentiment: SectorHeatItem['sentiment'] =
        avgBuyProb >= 74 && totalNetFlowM > 0
          ? 'HOT'
          : avgBuyProb >= 64
          ? 'WARM'
          : avgBuyProb >= 52
          ? 'NEUTRAL'
          : 'COLD';
      return {
        sector,
        coinCount: st.count,
        avgBuyProb,
        totalNetFlowM,
        topCoin: st.topCoin,
        topCoinProb: st.topProb,
        sentiment,
      };
    })
    .sort((a, b) => b.avgBuyProb - a.avgBuyProb || b.totalNetFlowM - a.totalNetFlowM);

  return {
    regime,
    badge,
    headline,
    subtext,
    allocationSuggestion,
    top100BuyCount: buyCount,
    top100AvoidCount: avoidCount,
    top100BuyPct: buyPct,
    top100WhaleNetM: +whaleNetM.toFixed(1),
    top100SharkNetM: +sharkNetM.toFixed(1),
    etfNetM,
    fearGreedValue,
    sectorHeat,
  };
}

