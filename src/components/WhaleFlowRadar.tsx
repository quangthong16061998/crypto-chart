"use client";

import React, { useState, useMemo, useCallback } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowRightLeft,
  Search,
  ChevronDown,
  RefreshCw,
  Activity,
  BarChart3,
  Crown,
  Zap,
  Flame,
  Layers,
} from 'lucide-react';
import { TokenIcon } from '@/components/TokenIcon';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { CapBadge } from '@/components/dashboard/CapBadge';
import { EtfFlowTracker } from '@/components/dashboard/EtfFlowTracker';
import { WhaleBadgeIcon, SharkBadgeIcon } from '@/components/dashboard/CoinDailyFlowChart';
import { CAP_TIER_LIST, CapTierFilter, getCapTierAudit } from '@/lib/capTierEngine';
import type { RankTier } from '@/config/top300Coins';

export interface TokenFlow {
  symbol: string;
  name: string;
  inflowUsd: number; // Tổng nạp sàn CEX (Xả) in USD
  outflowUsd: number; // Tổng rút ví (Gom) in USD
  // Tách biệt Cá Voi (Whale >= $1M) vs Cá Mập (Shark $100K-$1M)
  megaWhaleInflowUsd: number;
  megaWhaleOutflowUsd: number;
  sharkInflowUsd: number;
  sharkOutflowUsd: number;
  whaleSharkConsensus: 'BOTH_BUY' | 'WHALE_BUY_SHARK_SELL' | 'SHARK_BUY_WHALE_SELL' | 'BOTH_SELL';
  marketCapRank: number;
  rankTier: RankTier;
  binancePrice: number;
  globalAvgPrice: number;
  spreadPct?: number;
  category?: string;
  spotScore?: number;
  priceChange24h?: number;
  volume24h?: string | number;
  quoteVolumeUSD?: number;
  marketCapUSD?: number;
}

interface WhaleFlowRadarProps {
  tokens: TokenFlow[];
  onSelectToken?: (symbol: string) => void;
  onOpenChart?: (symbol: string) => void;
  lastUpdated?: number | null;
  onRefresh?: () => void;
  loading?: boolean;
  showEtfTracker?: boolean;
}

export type RadarSortOption =
  | 'RANK_ASC'
  | 'NET_FLOW_DESC'
  | 'WHALE_NET_DESC'
  | 'SHARK_NET_DESC'
  | 'NET_FLOW_ASC'
  | 'VOLUME_DESC'
  | 'CHANGE_DESC';

export type RankScopeTab =
  | 'TOP_100'
  | 'BAND_101_200'
  | 'BAND_201_300'
  | 'CUMULATIVE_200'
  | 'CUMULATIVE_300';

export type EntityFilter =
  | 'ALL'
  | 'BOTH_BUY'
  | 'WHALE_BUY'
  | 'SHARK_BUY'
  | 'DIVERGENCE'
  | 'BOTH_SELL';

const formatPrice = (price: number) => formatCryptoPrice(price);

const formatMillions = (usd: number) => {
  const abs = Math.abs(usd);
  if (abs >= 1_000_000_000) return (abs / 1_000_000_000).toFixed(2) + 'B';
  if (abs >= 1_000_000) return (abs / 1_000_000).toFixed(1) + 'M';
  if (abs >= 1_000) return (abs / 1_000).toFixed(0) + 'K';
  return abs.toFixed(0);
};

function getRankTierBadgeStyle(tier: RankTier) {
  if (tier === 'TOP_100') {
    return {
      label: 'TOP 100',
      cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/45',
    };
  }
  if (tier === 'TOP_200') {
    return {
      label: 'TOP 200',
      cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/45',
    };
  }
  return {
    label: 'TOP 300',
    cls: 'bg-amber-500/20 text-amber-300 border-amber-500/45',
  };
}

interface WhaleRadarCardProps {
  token: TokenFlow;
  onSelectToken?: (symbol: string) => void;
  onOpenChart?: (symbol: string) => void;
}

const WhaleRadarCard = React.memo(function WhaleRadarCard({
  token,
  onSelectToken,
  onOpenChart,
}: WhaleRadarCardProps) {
  const whaleTotal = token.megaWhaleInflowUsd + token.megaWhaleOutflowUsd || 1;
  const whaleInPct = Math.round((token.megaWhaleInflowUsd / whaleTotal) * 100);
  const whaleOutPct = 100 - whaleInPct;
  const whaleNet = token.megaWhaleOutflowUsd - token.megaWhaleInflowUsd;

  const sharkTotal = token.sharkInflowUsd + token.sharkOutflowUsd || 1;
  const sharkInPct = Math.round((token.sharkInflowUsd / sharkTotal) * 100);
  const sharkOutPct = 100 - sharkInPct;
  const sharkNet = token.sharkOutflowUsd - token.sharkInflowUsd;

  const netTotal = token.outflowUsd - token.inflowUsd;
  const change = token.priceChange24h ?? 0;
  const tierBadge = getRankTierBadgeStyle(token.rankTier);

  const consensusBadge =
    token.whaleSharkConsensus === 'BOTH_BUY'
      ? {
          text: 'Voi & Mập cùng GOM',
          cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45',
        }
      : token.whaleSharkConsensus === 'WHALE_BUY_SHARK_SELL'
      ? {
          text: 'Voi gom • Mập chốt',
          cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
        }
      : token.whaleSharkConsensus === 'SHARK_BUY_WHALE_SELL'
      ? {
          text: 'Mập đánh sóng • Voi xả',
          cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        }
      : {
          text: 'Voi & Mập cùng XẢ',
          cls: 'bg-rose-500/20 text-rose-300 border-rose-500/45',
        };

  return (
    <div
      onClick={() => onSelectToken?.(token.symbol)}
      className="bg-slate-900/65 hover:bg-slate-800/80 p-3.5 sm:p-4 rounded-2xl border border-slate-800/85 hover:border-cyan-500/50 transition-all cursor-pointer group shadow-lg gpu-layer space-y-3"
    >
      {/* Row 1: Rank Tier, Identity, Price, Consensus & Quick Chart Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Phân biệt cực rõ TOP 100 / TOP 200 / TOP 300 + Rank # */}
          <span
            className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md border shrink-0 ${tierBadge.cls}`}
          >
            {tierBadge.label} • #{token.marketCapRank}
          </span>

          <TokenIcon symbol={token.symbol} className="w-7 h-7" />

          <span className="font-black text-white text-sm uppercase group-hover:text-cyan-300 transition-colors">
            {token.symbol}
          </span>
          <span className="text-xs text-slate-400">({token.name})</span>

          <CapBadge
            symbol={token.symbol}
            marketCapUSD={token.marketCapUSD}
            basePrice={token.globalAvgPrice || token.binancePrice}
            showDetails
          />

          <span
            className={`text-[10.5px] font-mono font-bold px-1.5 py-0.5 rounded border ${
              change >= 0
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
            }`}
          >
            {change >= 0 ? '+' : ''}
            {change.toFixed(2)}%
          </span>

          <span className="text-xs font-mono font-bold text-slate-200 px-2 py-0.5 rounded bg-slate-950/90 border border-slate-800">
            {formatPrice(token.globalAvgPrice || token.binancePrice)}
          </span>
        </div>

        {/* Consensus + Total Net + Open Chart */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-lg border ${consensusBadge.cls}`}>
            {consensusBadge.text}
          </span>

          <span
            className={`text-xs font-mono font-extrabold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
              netTotal >= 0
                ? 'text-emerald-300 bg-emerald-950/60 border-emerald-600/50'
                : 'text-rose-300 bg-rose-950/60 border-rose-600/50'
            }`}
          >
            {netTotal >= 0 ? (
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
            )}
            Tổng: {netTotal >= 0 ? '+' : '-'}${formatMillions(netTotal)}
          </span>

          {onOpenChart && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenChart(token.symbol);
              }}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title={`Xem biểu đồ dòng tiền ngày Cá Voi & Cá Mập của ${token.symbol}`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Biểu đồ</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: 2 THANH DÒNG TIỀN TÁCH BIỆT RÕ RÀNG — CÁ VOI (WHALE) vs CÁ MẬP (SHARK) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* TRACK 1: 🐋 CÁ VOI (WHALE >= $1M) */}
        <div className="p-2.5 rounded-xl bg-slate-950/85 border border-slate-800/90 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 font-extrabold text-white">
              <WhaleBadgeIcon size={20} tone={whaleNet >= 0 ? 'in' : 'out'} />
              <span>CÁ VOI (Whale ≥ $1M)</span>
            </div>
            <span
              className={`font-mono font-extrabold ${
                whaleNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {whaleNet >= 0 ? `Gom +$${formatMillions(whaleNet)}` : `Xả -$${formatMillions(whaleNet)}`}
            </span>
          </div>

          <div className="flex justify-between text-[10px] font-mono">
            <span className="text-rose-400 font-semibold">
              Nạp CEX: ${formatMillions(token.megaWhaleInflowUsd)} ({whaleInPct}%)
            </span>
            <span className="text-emerald-400 font-semibold">
              Rút ví lạnh: ${formatMillions(token.megaWhaleOutflowUsd)} ({whaleOutPct}%)
            </span>
          </div>

          <div className="w-full h-2.5 bg-slate-900 rounded-full flex overflow-hidden p-0.5 border border-slate-800">
            <div
              style={{ width: `${whaleInPct}%` }}
              className="bg-gradient-to-r from-rose-600 to-rose-400 h-full rounded-l-full transition-all duration-500"
            />
            <div className="w-0.5 h-full bg-white/90" />
            <div
              style={{ width: `${whaleOutPct}%` }}
              className="bg-gradient-to-r from-emerald-400 to-teal-400 h-full rounded-r-full transition-all duration-500"
            />
          </div>
        </div>

        {/* TRACK 2: 🦈 CÁ MẬP (SHARK $100K - $1M) */}
        <div className="p-2.5 rounded-xl bg-slate-950/85 border border-slate-800/90 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 font-extrabold text-white">
              <SharkBadgeIcon size={20} tone={sharkNet >= 0 ? 'in' : 'out'} />
              <span>CÁ MẬP (Shark $100K–$1M)</span>
            </div>
            <span
              className={`font-mono font-extrabold ${
                sharkNet >= 0 ? 'text-cyan-300' : 'text-rose-400'
              }`}
            >
              {sharkNet >= 0 ? `Gom +$${formatMillions(sharkNet)}` : `Xả -$${formatMillions(sharkNet)}`}
            </span>
          </div>

          <div className="flex justify-between text-[10px] font-mono">
            <span className="text-rose-400 font-semibold">
              Bán/Nạp: ${formatMillions(token.sharkInflowUsd)} ({sharkInPct}%)
            </span>
            <span className="text-cyan-300 font-semibold">
              Mua/Rút: ${formatMillions(token.sharkOutflowUsd)} ({sharkOutPct}%)
            </span>
          </div>

          <div className="w-full h-2.5 bg-slate-900 rounded-full flex overflow-hidden p-0.5 border border-slate-800">
            <div
              style={{ width: `${sharkInPct}%` }}
              className="bg-gradient-to-r from-orange-500 to-rose-500 h-full rounded-l-full transition-all duration-500"
            />
            <div className="w-0.5 h-full bg-white/90" />
            <div
              style={{ width: `${sharkOutPct}%` }}
              className="bg-gradient-to-r from-sky-400 to-cyan-400 h-full rounded-r-full transition-all duration-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
});

function summarizeBand(list: TokenFlow[]) {
  let whaleIn = 0;
  let whaleOut = 0;
  let sharkIn = 0;
  let sharkOut = 0;
  let bothBuyCount = 0;

  for (const t of list) {
    whaleIn += t.megaWhaleInflowUsd;
    whaleOut += t.megaWhaleOutflowUsd;
    sharkIn += t.sharkInflowUsd;
    sharkOut += t.sharkOutflowUsd;
    if (t.whaleSharkConsensus === 'BOTH_BUY') bothBuyCount++;
  }
  const whaleNet = whaleOut - whaleIn;
  const sharkNet = sharkOut - sharkIn;
  const totalOut = whaleOut + sharkOut;
  const totalIn = whaleIn + sharkIn;
  const total = totalOut + totalIn || 1;
  const buyPct = Math.round((totalOut / total) * 100);
  return {
    count: list.length,
    whaleNet,
    sharkNet,
    totalNet: whaleNet + sharkNet,
    buyPct,
    sellPct: 100 - buyPct,
    bothBuyCount,
  };
}

function WhaleFlowRadarComponent({
  tokens,
  onSelectToken,
  onOpenChart,
  lastUpdated,
  onRefresh,
  loading = false,
  showEtfTracker = false,
}: WhaleFlowRadarProps) {
  const [rankScope, setRankScope] = useState<RankScopeTab>('TOP_100');
  const [entityFilter, setEntityFilter] = useState<EntityFilter>('ALL');
  const [capFilter, setCapFilter] = useState<CapTierFilter>('ALL');
  const [displayLimit, setDisplayLimit] = useState<number>(20);
  const [radarSearch, setRadarSearch] = useState<string>('');
  const [radarSort, setRadarSort] = useState<RadarSortOption>('NET_FLOW_DESC');

  // Phân chia 3 phân tầng riêng biệt rõ ràng: #1-#100, #101-#200, #201-#300
  const tierStats = useMemo(() => {
    const top100 = tokens.filter((t) => t.marketCapRank <= 100);
    const band200 = tokens.filter((t) => t.marketCapRank > 100 && t.marketCapRank <= 200);
    const band300 = tokens.filter((t) => t.marketCapRank > 200 && t.marketCapRank <= 300);
    return {
      top100: summarizeBand(top100),
      band200: summarizeBand(band200),
      band300: summarizeBand(band300),
    };
  }, [tokens]);

  // Bước 1: Lọc theo nhóm Top 100 / Top 101-200 / Top 201-300 / Gộp 200 / Toàn bộ 300
  const scopedTokens = useMemo(() => {
    if (rankScope === 'TOP_100') return tokens.filter((t) => t.marketCapRank <= 100);
    if (rankScope === 'BAND_101_200') return tokens.filter((t) => t.marketCapRank > 100 && t.marketCapRank <= 200);
    if (rankScope === 'BAND_201_300') return tokens.filter((t) => t.marketCapRank > 200 && t.marketCapRank <= 300);
    if (rankScope === 'CUMULATIVE_200') return tokens.filter((t) => t.marketCapRank <= 200);
    return tokens;
  }, [tokens, rankScope]);

  const activeAggregate = useMemo(() => summarizeBand(scopedTokens), [scopedTokens]);

  // Bước 2: Lọc theo Cá Voi/Cá Mập, Cap Tier, Search và Sắp xếp
  const filteredTokens = useMemo(() => {
    const q = radarSearch.trim().toLowerCase();
    return scopedTokens
      .filter((t) => {
        if (q) {
          const match =
            t.symbol.toLowerCase().includes(q) ||
            t.name.toLowerCase().includes(q) ||
            (t.category || '').toLowerCase().includes(q);
          if (!match) return false;
        }

        const whaleNet = t.megaWhaleOutflowUsd - t.megaWhaleInflowUsd;
        const sharkNet = t.sharkOutflowUsd - t.sharkInflowUsd;

        if (entityFilter === 'BOTH_BUY' && t.whaleSharkConsensus !== 'BOTH_BUY') return false;
        if (entityFilter === 'WHALE_BUY' && whaleNet <= 0) return false;
        if (entityFilter === 'SHARK_BUY' && sharkNet <= 0) return false;
        if (
          entityFilter === 'DIVERGENCE' &&
          t.whaleSharkConsensus !== 'WHALE_BUY_SHARK_SELL' &&
          t.whaleSharkConsensus !== 'SHARK_BUY_WHALE_SELL'
        ) {
          return false;
        }
        if (entityFilter === 'BOTH_SELL' && t.whaleSharkConsensus !== 'BOTH_SELL') return false;

        if (capFilter !== 'ALL') {
          const audit = getCapTierAudit({
            symbol: t.symbol,
            marketCapUSD: t.marketCapUSD,
            basePrice: t.globalAvgPrice || t.binancePrice,
          });
          if (audit.tier !== capFilter) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const netA = a.outflowUsd - a.inflowUsd;
        const netB = b.outflowUsd - b.inflowUsd;
        const wNetA = a.megaWhaleOutflowUsd - a.megaWhaleInflowUsd;
        const wNetB = b.megaWhaleOutflowUsd - b.megaWhaleInflowUsd;
        const sNetA = a.sharkOutflowUsd - a.sharkInflowUsd;
        const sNetB = b.sharkOutflowUsd - b.sharkInflowUsd;

        if (radarSort === 'RANK_ASC') return a.marketCapRank - b.marketCapRank;
        if (radarSort === 'NET_FLOW_DESC') return netB - netA;
        if (radarSort === 'WHALE_NET_DESC') return wNetB - wNetA;
        if (radarSort === 'SHARK_NET_DESC') return sNetB - sNetA;
        if (radarSort === 'NET_FLOW_ASC') return netA - netB;
        if (radarSort === 'VOLUME_DESC') {
          return (b.quoteVolumeUSD || b.inflowUsd + b.outflowUsd) - (a.quoteVolumeUSD || a.inflowUsd + a.outflowUsd);
        }
        if (radarSort === 'CHANGE_DESC') return (b.priceChange24h || 0) - (a.priceChange24h || 0);
        return 0;
      });
  }, [scopedTokens, radarSearch, entityFilter, capFilter, radarSort]);

  const displayedList = useMemo(() => filteredTokens.slice(0, displayLimit), [filteredTokens, displayLimit]);

  const formattedUpdateTime = useMemo(() => {
    if (!lastUpdated) return 'Vừa cập nhật';
    return new Date(lastUpdated).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [lastUpdated]);

  const handleSelectEtfToken = useCallback(
    (symbol: string) => {
      setRadarSearch(symbol);
      onSelectToken?.(symbol);
    },
    [onSelectToken]
  );

  return (
    <div className="bg-[#0B0F1E]/95 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur-xl space-y-4">
      {/* 1. HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-slate-800/80 gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center -space-x-1.5">
              <WhaleBadgeIcon size={28} tone="in" />
              <SharkBadgeIcon size={28} tone="in" />
            </div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-wide">
              RADAR ON-CHAIN: CÁ VOI (WHALE) & CÁ MẬP (SHARK) — TOP 100 / 200 / 300
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono font-bold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              {tokens.length} COIN REALTIME
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Phân tách minh bạch <strong>Cá Voi (≥ $1M • Tổ chức/Ví lạnh)</strong> và{' '}
            <strong>Cá Mập ($100K–$1M • Smart Money/MM)</strong> qua 3 phân tầng Top 100, Top 200 & Top 300
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg text-slate-300 text-[11px]">
            <span className="text-slate-400">Đồng bộ:</span>
            <span className="text-cyan-300 font-bold">{formattedUpdateTime}</span>
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={loading}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
                title="Làm mới ngay"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>
      </div>

      {showEtfTracker && <EtfFlowTracker onSelectToken={handleSelectEtfToken} />}

      {/* 2. SO SÁNH TRỰC QUAN 3 PHÂN TẦNG: TOP 100 (#1-100) • TOP 200 (#101-200) • TOP 300 (#201-300) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Card Top 100 */}
        <button
          onClick={() => {
            setRankScope('TOP_100');
            setDisplayLimit(20);
          }}
          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
            rankScope === 'TOP_100'
              ? 'bg-gradient-to-br from-cyan-950/50 via-[#0B1528] to-slate-950 border-cyan-400 shadow-lg shadow-cyan-500/15'
              : 'bg-slate-950/80 border-slate-800 hover:border-cyan-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-cyan-300">
              <Crown className="w-4 h-4 text-cyan-400" />
              TOP 100 (RANK #1 – #100)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/35 font-bold">
              {tierStats.top100.count} coin
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[9.5px] text-slate-400 flex items-center gap-1">
                <WhaleBadgeIcon size={14} tone={tierStats.top100.whaleNet >= 0 ? 'in' : 'out'} /> Cá Voi Net
              </span>
              <strong className={tierStats.top100.whaleNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {tierStats.top100.whaleNet >= 0 ? '+' : '-'}${formatMillions(tierStats.top100.whaleNet)}
              </strong>
            </div>
            <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[9.5px] text-slate-400 flex items-center gap-1">
                <SharkBadgeIcon size={14} tone={tierStats.top100.sharkNet >= 0 ? 'in' : 'out'} /> Cá Mập Net
              </span>
              <strong className={tierStats.top100.sharkNet >= 0 ? 'text-cyan-300' : 'text-rose-400'}>
                {tierStats.top100.sharkNet >= 0 ? '+' : '-'}${formatMillions(tierStats.top100.sharkNet)}
              </strong>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono">
              <span className="text-emerald-400 font-bold">Gom {tierStats.top100.buyPct}%</span>
              <span className="text-slate-400">{tierStats.top100.bothBuyCount} coin Voi+Mập cùng gom</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden flex">
              <div style={{ width: `${tierStats.top100.buyPct}%` }} className="bg-emerald-400" />
              <div style={{ width: `${tierStats.top100.sellPct}%` }} className="bg-rose-500" />
            </div>
          </div>
        </button>

        {/* Card Top 101 - 200 */}
        <button
          onClick={() => {
            setRankScope('BAND_101_200');
            setDisplayLimit(20);
          }}
          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
            rankScope === 'BAND_101_200'
              ? 'bg-gradient-to-br from-indigo-950/50 via-[#10132C] to-slate-950 border-indigo-400 shadow-lg shadow-indigo-500/15'
              : 'bg-slate-950/80 border-slate-800 hover:border-indigo-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-300">
              <Zap className="w-4 h-4 text-indigo-400" />
              TOP 200 (RANK #101 – #200)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/35 font-bold">
              {tierStats.band200.count} coin
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[9.5px] text-slate-400 flex items-center gap-1">
                <WhaleBadgeIcon size={14} tone={tierStats.band200.whaleNet >= 0 ? 'in' : 'out'} /> Cá Voi Net
              </span>
              <strong className={tierStats.band200.whaleNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {tierStats.band200.whaleNet >= 0 ? '+' : '-'}${formatMillions(tierStats.band200.whaleNet)}
              </strong>
            </div>
            <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[9.5px] text-slate-400 flex items-center gap-1">
                <SharkBadgeIcon size={14} tone={tierStats.band200.sharkNet >= 0 ? 'in' : 'out'} /> Cá Mập Net
              </span>
              <strong className={tierStats.band200.sharkNet >= 0 ? 'text-cyan-300' : 'text-rose-400'}>
                {tierStats.band200.sharkNet >= 0 ? '+' : '-'}${formatMillions(tierStats.band200.sharkNet)}
              </strong>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono">
              <span className="text-emerald-400 font-bold">Gom {tierStats.band200.buyPct}%</span>
              <span className="text-slate-400">{tierStats.band200.bothBuyCount} coin Voi+Mập cùng gom</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden flex">
              <div style={{ width: `${tierStats.band200.buyPct}%` }} className="bg-indigo-400" />
              <div style={{ width: `${tierStats.band200.sellPct}%` }} className="bg-rose-500" />
            </div>
          </div>
        </button>

        {/* Card Top 201 - 300 */}
        <button
          onClick={() => {
            setRankScope('BAND_201_300');
            setDisplayLimit(20);
          }}
          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
            rankScope === 'BAND_201_300'
              ? 'bg-gradient-to-br from-amber-950/50 via-[#1D150A] to-slate-950 border-amber-400 shadow-lg shadow-amber-500/15'
              : 'bg-slate-950/80 border-slate-800 hover:border-amber-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-300">
              <Flame className="w-4 h-4 text-amber-400" />
              TOP 300 (RANK #201 – #300)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/35 font-bold">
              {tierStats.band300.count} coin
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[9.5px] text-slate-400 flex items-center gap-1">
                <WhaleBadgeIcon size={14} tone={tierStats.band300.whaleNet >= 0 ? 'in' : 'out'} /> Cá Voi Net
              </span>
              <strong className={tierStats.band300.whaleNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {tierStats.band300.whaleNet >= 0 ? '+' : '-'}${formatMillions(tierStats.band300.whaleNet)}
              </strong>
            </div>
            <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[9.5px] text-slate-400 flex items-center gap-1">
                <SharkBadgeIcon size={14} tone={tierStats.band300.sharkNet >= 0 ? 'in' : 'out'} /> Cá Mập Net
              </span>
              <strong className={tierStats.band300.sharkNet >= 0 ? 'text-cyan-300' : 'text-rose-400'}>
                {tierStats.band300.sharkNet >= 0 ? '+' : '-'}${formatMillions(tierStats.band300.sharkNet)}
              </strong>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono">
              <span className="text-emerald-400 font-bold">Gom {tierStats.band300.buyPct}%</span>
              <span className="text-slate-400">{tierStats.band300.bothBuyCount} coin Voi+Mập cùng gom</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden flex">
              <div style={{ width: `${tierStats.band300.buyPct}%` }} className="bg-amber-400" />
              <div style={{ width: `${tierStats.band300.sellPct}%` }} className="bg-rose-500" />
            </div>
          </div>
        </button>
      </div>

      {/* 3. BỘ LỌC PHÂN TẦNG TOP 100 / 200 / 300 + BỘ LỌC CÁ VOI / CÁ MẬP + CAP TIER */}
      <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3 text-xs">
        {/* Hàng 1: Phân tầng Rank Top 100 / 200 / 300 */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400 font-bold text-[11px] mr-1">Phân tầng xếp hạng:</span>
            {([
              { id: 'TOP_100', label: '🏆 Top 100 (#1–100)', activeCls: 'bg-cyan-500 text-slate-950 border-cyan-400' },
              { id: 'BAND_101_200', label: '⚡ Nhóm Top 200 (#101–200)', activeCls: 'bg-indigo-500 text-white keep-white border-indigo-400' },
              { id: 'BAND_201_300', label: '🔥 Nhóm Top 300 (#201–300)', activeCls: 'bg-amber-500 text-slate-950 border-amber-400' },
              { id: 'CUMULATIVE_200', label: 'Gộp #1–200', activeCls: 'bg-sky-500 text-slate-950 border-sky-400' },
              { id: 'CUMULATIVE_300', label: 'Toàn bộ #1–300', activeCls: 'bg-emerald-500 text-slate-950 border-emerald-400' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setRankScope(tab.id);
                  setDisplayLimit(20);
                }}
                className={`px-3 py-1.5 rounded-xl font-extrabold border transition-all cursor-pointer ${
                  rankScope === tab.id
                    ? `${tab.activeCls} shadow-md`
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
            <select
              value={radarSort}
              onChange={(e) => setRadarSort(e.target.value as RadarSortOption)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-cyan-300 font-bold focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              <option value="NET_FLOW_DESC">Tổng Voi+Mập gom mạnh nhất</option>
              <option value="WHALE_NET_DESC">🐋 Cá Voi gom mạnh nhất</option>
              <option value="SHARK_NET_DESC">🦈 Cá Mập gom mạnh nhất</option>
              <option value="NET_FLOW_ASC">Áp lực xả ròng mạnh nhất</option>
              <option value="RANK_ASC">Thứ hạng vốn hóa (#1 → #300)</option>
              <option value="VOLUME_DESC">Volume 24h lớn nhất</option>
              <option value="CHANGE_DESC">Tăng giá 24h mạnh nhất</option>
            </select>

            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Tìm coin trong nhóm..."
                value={radarSearch}
                onChange={(e) => setRadarSearch(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>
        </div>

        {/* Hàng 2: Lọc theo hành vi Cá Voi vs Cá Mập */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400 font-bold text-[11px] mr-1">Hành vi Voi & Mập:</span>
            {([
              { id: 'ALL', label: `Tất cả (${scopedTokens.length})` },
              { id: 'BOTH_BUY', label: '🐋🦈 Cả Voi & Mập GOM' },
              { id: 'WHALE_BUY', label: '🐋 Cá Voi Gom' },
              { id: 'SHARK_BUY', label: '🦈 Cá Mập Gom' },
              { id: 'DIVERGENCE', label: '🔀 Phân Kỳ Voi/Mập' },
              { id: 'BOTH_SELL', label: '🔴 Cùng Xả' },
            ] as const).map((f) => (
              <button
                key={f.id}
                onClick={() => setEntityFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  entityFilter === f.id
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              Đang lọc <strong className="text-white">{filteredTokens.length}</strong> coin • Net nhóm:{' '}
              <strong className={activeAggregate.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {activeAggregate.totalNet >= 0 ? '+' : '-'}${formatMillions(activeAggregate.totalNet)}
              </strong>
            </span>
          </div>
        </div>

        {/* Hàng 3: Lọc nhanh theo Phân Khúc Vốn Hóa (Cap Tier) */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-2 border-t border-slate-800/80">
          <span className="text-slate-400 font-bold text-[11px] shrink-0 flex items-center gap-1 mr-1">
            <Layers className="w-3.5 h-3.5 text-cyan-400" /> Nhóm Cap:
          </span>
          <button
            onClick={() => setCapFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
              capFilter === 'ALL'
                ? 'bg-slate-800 text-white border-slate-600'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            Tất cả Cap
          </button>
          {CAP_TIER_LIST.map((tier) => (
            <button
              key={tier.id}
              onClick={() => setCapFilter(tier.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                capFilter === tier.id
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {tier.label} ({tier.shortRange})
            </button>
          ))}
        </div>
      </div>

      {/* 4. DANH SÁCH COIN ĐÃ TÁCH BẠCH CÁ VOI & CÁ MẬP */}
      <div className="space-y-3">
        {displayedList.length === 0 ? (
          <div className="py-10 text-center rounded-2xl bg-slate-950/70 border border-slate-800 text-slate-400 text-xs font-mono">
            Không có đồng coin nào thỏa bộ lọc Top / Cá Voi / Cá Mập / Cap hiện tại. Hãy chọn nhóm khác!
          </div>
        ) : (
          displayedList.map((token) => (
            <WhaleRadarCard
              key={token.symbol}
              token={token}
              onSelectToken={onSelectToken}
              onOpenChart={onOpenChart}
            />
          ))
        )}
      </div>

      {/* 5. LOAD MORE */}
      {filteredTokens.length > displayLimit && (
        <div className="pt-2 flex items-center justify-center gap-2 flex-wrap">
          <button
            onClick={() => setDisplayLimit((prev) => Math.min(filteredTokens.length, prev + 25))}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs border border-slate-700 hover:border-cyan-500/50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>
              Xem thêm 25 đồng tiếp theo (Đang hiện {displayLimit} / {filteredTokens.length} coin)
            </span>
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDisplayLimit(filteredTokens.length)}
            className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-bold text-xs border border-cyan-500/40 transition-colors cursor-pointer"
          >
            Hiện toàn bộ {filteredTokens.length} coin
          </button>
        </div>
      )}
    </div>
  );
}

export const WhaleFlowRadar = React.memo(WhaleFlowRadarComponent);
export default WhaleFlowRadar;
