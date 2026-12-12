"use client";

import React, { useMemo, useState } from 'react';
import {
  Crosshair,
  Flame,
  ShieldCheck,
  ShieldAlert,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Zap,
  Star,
  Crown,
  Layers,
  Sparkles,
  Search,
  Activity,
  Scale,
} from 'lucide-react';
import { TokenIcon, type TokenItem } from '@/components/TokenIcon';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { CapBadge } from './CapBadge';
import { WhaleBadgeIcon, SharkBadgeIcon } from './CoinDailyFlowChart';
import {
  evaluateTradeSignal,
  buildMarketRegimeSummary,
  TradePlaybook,
  TradeSignalItem,
} from '@/lib/tradeSignalEngine';
import { CAP_TIER_LIST, CapTierFilter } from '@/lib/capTierEngine';

interface WhatToTradeNowProps {
  tokens: TokenItem[];
  etfFlowMap?: Record<string, number>;
  etfTotalNetM?: number;
  fearGreedValue?: number;
  watchlist?: string[];
  onToggleWatch?: (symbol: string) => void;
  onSelectToken: (token: TokenItem) => void;
  onOpenDailyChart: (symbol: string) => void;
  onCompareCoin?: (symbol: string) => void;
  priceFlashMap?: Record<string, 'up' | 'down'>;
}

export function WhatToTradeNow({
  tokens,
  etfFlowMap = {},
  etfTotalNetM = 0,
  fearGreedValue = 52,
  watchlist = [],
  onToggleWatch,
  onSelectToken,
  onOpenDailyChart,
  onCompareCoin,
  priceFlashMap = {},
}: WhatToTradeNowProps) {
  const [playbook, setPlaybook] = useState<TradePlaybook>('TOP_BUY');
  const [selectedSector, setSelectedSector] = useState<string>('ALL');
  const [capFilter, setCapFilter] = useState<CapTierFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCount, setShowCount] = useState(20);

  // Tập trung tuyệt đối vào TOP 100 đồng coin mạnh nhất (Rank #1 → #100)
  const top100Signals: TradeSignalItem[] = useMemo(() => {
    return tokens
      .filter((t) => (t.marketCapRank ?? 999) <= 100)
      .map((t) => evaluateTradeSignal(t, etfFlowMap))
      .sort(
        (a, b) =>
          b.buyProbabilityPct - a.buyProbabilityPct ||
          b.strengthScore - a.strengthScore
      );
  }, [tokens, etfFlowMap]);

  const regime = useMemo(
    () => buildMarketRegimeSummary(top100Signals, etfTotalNetM, fearGreedValue),
    [top100Signals, etfTotalNetM, fearGreedValue]
  );

  // Top 3 Kèo Sáng Nhất Ngay Lúc Này từ Top 100 Spot
  const heroTop3 = useMemo(() => {
    return top100Signals
      .filter((s) => s.token.isSpot !== false && !s.token.futuresOnly)
      .slice(0, 3);
  }, [top100Signals]);

  const filteredSignals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return top100Signals
      .filter((sig) => {
        if (q) {
          const match =
            sig.token.symbol.toLowerCase().includes(q) ||
            sig.token.name.toLowerCase().includes(q) ||
            sig.token.category.toLowerCase().includes(q);
          if (!match) return false;
        }

        if (capFilter !== 'ALL' && sig.capTier !== capFilter) return false;

        if (selectedSector !== 'ALL') {
          const cat = sig.token.category.toLowerCase();
          const sec = selectedSector.toLowerCase();
          if (sec.includes('ai') && !cat.includes('ai')) return false;
          else if (sec.includes('layer 1') && !cat.includes('layer 1')) return false;
          else if (sec.includes('layer 2') && !cat.includes('layer 2') && !cat.includes('zk')) return false;
          else if (sec.includes('defi') && !cat.includes('defi') && !cat.includes('perp') && !cat.includes('staking')) return false;
          else if (sec.includes('meme') && !cat.includes('meme')) return false;
          else if (sec.includes('rwa') && !cat.includes('rwa')) return false;
          else if (sec.includes('gaming') && !cat.includes('gaming') && !cat.includes('nft')) return false;
          else if (sec.includes('infra') && !cat.includes('infra')) return false;
        }

        if (!sig.playbooks.includes(playbook)) return false;
        return true;
      })
      .sort((a, b) => {
        if (playbook === 'AVOID_SHORT') {
          return a.buyProbabilityPct - b.buyProbabilityPct;
        }
        if (playbook === 'MOMENTUM') {
          return b.token.priceChange24h - a.token.priceChange24h || b.buyProbabilityPct - a.buyProbabilityPct;
        }
        if (playbook === 'SAFE_SPOT') {
          return b.smartMoney.megaWhaleNetUSD - a.smartMoney.megaWhaleNetUSD || b.buyProbabilityPct - a.buyProbabilityPct;
        }
        if (playbook === 'REVERSAL') {
          return a.token.rsi - b.token.rsi || b.buyProbabilityPct - a.buyProbabilityPct;
        }
        return b.buyProbabilityPct - a.buyProbabilityPct || b.strengthScore - a.strengthScore;
      });
  }, [top100Signals, searchQuery, capFilter, selectedSector, playbook]);

  const playbookTabs: Array<{
    id: TradePlaybook;
    label: string;
    desc: string;
    count: number;
  }> = [
    {
      id: 'TOP_BUY',
      label: '🔥 Mạnh Nhất (Top Mua)',
      desc: 'Tỉ lệ nên mua cao nhất + Voi & Mập gom',
      count: top100Signals.filter((s) => s.playbooks.includes('TOP_BUY')).length,
    },
    {
      id: 'MOMENTUM',
      label: '⚡ Đánh Sóng Ngắn / Lướt T+',
      desc: 'Động lượng tăng mạnh + Cá Mập đẩy sóng',
      count: top100Signals.filter((s) => s.playbooks.includes('MOMENTUM')).length,
    },
    {
      id: 'SAFE_SPOT',
      label: '💎 Gom Spot Bền Vững',
      desc: 'Mega / Large / Mid Cap được Cá Voi gom mạnh',
      count: top100Signals.filter((s) => s.playbooks.includes('SAFE_SPOT')).length,
    },
    {
      id: 'REVERSAL',
      label: '🔄 Bắt Đáy Hồi Phục',
      desc: 'RSI thấp + dòng tiền bắt đầu gom âm thầm',
      count: top100Signals.filter((s) => s.playbooks.includes('REVERSAL')).length,
    },
    {
      id: 'AVOID_SHORT',
      label: '⚠️ Kèo Yếu / Né & Canh Short',
      desc: 'Áp lực xả sàn mạnh hoặc quá mua FOMO',
      count: top100Signals.filter((s) => s.playbooks.includes('AVOID_SHORT')).length,
    },
  ];

  return (
    <div className="space-y-5">
      {/* =================================================================== */}
      {/* 1. HERO EXECUTIVE VERDICT: BỐI CẢNH THỊ TRƯỜNG & NÊN ĐÁNH GÌ NGAY LÚC NÀY */}
      {/* =================================================================== */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-4 ${
          regime.regime === 'RISK_ON'
            ? 'bg-gradient-to-br from-emerald-950/45 via-[#0B1528] to-[#070B16] border-emerald-400/45'
            : regime.regime === 'SELECTIVE_ROTATION'
            ? 'bg-gradient-to-br from-cyan-950/40 via-[#0B1528] to-[#070B16] border-cyan-400/45'
            : 'bg-gradient-to-br from-rose-950/45 via-[#180C18] to-[#070B16] border-rose-400/45'
        }`}
      >
        <div className="pointer-events-none absolute -right-24 -top-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/45 text-xs font-mono font-black">
                <Crosshair className="w-3.5 h-3.5" />
                TRUNG TÂM TÍN HIỆU TOP 100 COIN MẠNH NHẤT
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-mono font-black border ${
                  regime.regime === 'RISK_ON'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                    : regime.regime === 'SELECTIVE_ROTATION'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                    : 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                }`}
              >
                {regime.badge}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-white leading-tight tracking-tight">
              {regime.headline}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {regime.subtext}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-cyan-500/35 text-xs text-cyan-200 font-semibold">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Gợi ý phân bổ vốn ngay lúc này: {regime.allocationSuggestion}</span>
            </div>
          </div>

          {/* 4 Live Macro Pulse Pills */}
          <div className="grid grid-cols-2 gap-2.5 font-mono text-xs shrink-0 xl:w-[360px]">
            <div className="p-3 rounded-xl bg-slate-950/85 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-sans">Top 100 Đạt Chuẩn Mua</span>
              <strong className="text-lg font-black text-emerald-400">
                {regime.top100BuyCount} <span className="text-xs text-slate-400">/ 100 ({regime.top100BuyPct}%)</span>
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/85 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-sans">ETF Mỹ Net Flow</span>
              <strong className={`text-lg font-black ${etfTotalNetM >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {etfTotalNetM >= 0 ? '+' : ''}${etfTotalNetM}M
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/85 border border-slate-800">
              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-sans">
                <WhaleBadgeIcon size={14} tone={regime.top100WhaleNetM >= 0 ? 'in' : 'out'} /> Cá Voi Top 100
              </span>
              <strong className={`text-base font-black ${regime.top100WhaleNetM >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {regime.top100WhaleNetM >= 0 ? '+' : ''}${regime.top100WhaleNetM}M
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/85 border border-slate-800">
              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-sans">
                <SharkBadgeIcon size={14} tone={regime.top100SharkNetM >= 0 ? 'in' : 'out'} /> Cá Mập Top 100
              </span>
              <strong className={`text-base font-black ${regime.top100SharkNetM >= 0 ? 'text-cyan-300' : 'text-rose-400'}`}>
                {regime.top100SharkNetM >= 0 ? '+' : ''}${regime.top100SharkNetM}M
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* 2. TOP 3 KÈO SÁNG NHẤT NGAY LÚC NÀY (SPOTLIGHT CARDS TỪ TOP 100) */}
      {/* =================================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <span>TOP 3 KÈO SÁNG NHẤT NGAY LÚC NÀY (TRONG TOP 100 MẠNH NHẤT)</span>
          </h2>
          <span className="text-[11px] font-mono text-slate-400">
            Cập nhật liên tục theo giá đa sàn, dòng tiền Cá Voi & Cá Mập
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {heroTop3.map((sig, idx) => {
            const c = sig.token;
            const livePrice = c.globalAvgPrice || c.basePrice;
            const isWatched = watchlist.includes(c.symbol.toUpperCase());

            return (
              <div
                key={c.symbol}
                onClick={() => onSelectToken(c)}
                className="relative rounded-2xl bg-gradient-to-b from-[#0E1A30] via-[#0A1122] to-[#070B16] border border-emerald-400/45 hover:border-cyan-400 p-4 shadow-xl transition-all cursor-pointer group space-y-3"
              >
                {/* Ribbon */}
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-mono font-black text-[10.5px] shadow-sm">
                    KÈO #{idx + 1} • RANK #{sig.marketCapRank}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/45 font-mono font-black text-xs">
                      {sig.buyProbabilityPct}% NÊN MUA
                    </span>
                    {onToggleWatch && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatch(c.symbol);
                        }}
                        className={`p-1 rounded-lg border cursor-pointer ${
                          isWatched
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                            : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-amber-300'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isWatched ? 'fill-amber-400' : ''}`} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Identity + Live Price */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TokenIcon symbol={c.symbol} className="w-11 h-11 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-black text-white text-base group-hover:text-cyan-300 truncate">
                        {c.name}{' '}
                        <span className="font-mono text-xs text-slate-400">({c.symbol})</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <CapBadge symbol={c.symbol} basePrice={livePrice} showDetails />
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {c.category}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono shrink-0">
                    <div className="font-black text-white text-base">
                      {formatCryptoPrice(livePrice)}
                    </div>
                    <div
                      className={`text-xs font-bold ${
                        c.priceChange24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {c.priceChange24h >= 0 ? `+${c.priceChange24h}%` : `${c.priceChange24h}%`}
                    </div>
                  </div>
                </div>

                {/* Action Banner */}
                <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-between text-xs">
                  <span className="font-black text-emerald-300 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-emerald-400" />
                    {sig.actionLabel}
                  </span>
                  <span className="font-mono font-bold text-cyan-300">R:R {sig.riskReward}</span>
                </div>

                {/* Kế hoạch giao dịch chi tiết (Entry / TP1 / TP2 / SL) */}
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                    <span className="text-[9.5px] text-slate-400 block font-sans">Vùng Entry Đẹp</span>
                    <strong className="text-cyan-300 block truncate">{sig.entryZone}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                    <span className="text-[9.5px] text-slate-400 block font-sans">Cắt Lỗ (Stop-Loss)</span>
                    <strong className="text-rose-400 block">{sig.stopLoss}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                    <span className="text-[9.5px] text-slate-400 block font-sans">Chốt Lời TP1</span>
                    <strong className="text-emerald-400 block">{sig.tp1}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                    <span className="text-[9.5px] text-slate-400 block font-sans">Mục Tiêu TP2</span>
                    <strong className="text-emerald-300 block">{sig.tp2}</strong>
                  </div>
                </div>

                {/* Lý do dòng tiền */}
                <p className="text-[11px] text-slate-300 bg-slate-950/60 px-2.5 py-2 rounded-lg border border-slate-800/80 leading-relaxed">
                  {sig.highlightReason}
                </p>

                {/* CTA Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenDailyChart(c.symbol);
                    }}
                    className="flex-1 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Biểu Đồ Voi/Mập</span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectToken(c);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Live 10s</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* 3. BẢN ĐỒ NHIỆT DÒNG TIỀN THEO HỆ TRONG TOP 100 (NÊN ĐÁNH HỆ NÀO?) */}
      {/* =================================================================== */}
      <div className="rounded-2xl bg-[#090E1D]/95 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-2 uppercase tracking-wide">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <span>Dòng Tiền Top 100 Đang Chảy Vào Hệ Nào? (Bấm chọn hệ để lọc kèo)</span>
          </h3>
          {selectedSector !== 'ALL' && (
            <button
              onClick={() => setSelectedSector('ALL')}
              className="text-xs font-bold text-cyan-400 hover:underline cursor-pointer"
            >
              ✕ Xóa lọc hệ ({selectedSector})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
          {regime.sectorHeat.map((sec) => {
            const active = selectedSector === sec.sector;
            return (
              <button
                key={sec.sector}
                onClick={() => setSelectedSector(active ? 'ALL' : sec.sector)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400 shadow-md shadow-cyan-500/15'
                    : sec.sentiment === 'HOT'
                    ? 'bg-emerald-950/25 border-emerald-500/35 hover:border-emerald-400'
                    : sec.sentiment === 'COLD'
                    ? 'bg-rose-950/20 border-rose-500/30 hover:border-rose-400'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-extrabold text-white truncate">{sec.sector}</span>
                  <span className="text-[9.5px] font-mono text-slate-400">{sec.coinCount}</span>
                </div>
                <div
                  className={`text-sm font-black font-mono ${
                    sec.avgBuyProb >= 70
                      ? 'text-emerald-400'
                      : sec.avgBuyProb >= 58
                      ? 'text-cyan-300'
                      : 'text-rose-400'
                  }`}
                >
                  {sec.avgBuyProb}% mua
                </div>
                <div className="text-[9.5px] font-mono text-slate-400 truncate">
                  Dẫn đầu: <strong className="text-white">{sec.topCoin}</strong>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* 4. CHỌN CHIẾN LƯỢC ĐÁNH & BẢNG XẾP HẠNG TOP 100 KÈO HÀNH ĐỘNG */}
      {/* =================================================================== */}
      <div className="rounded-2xl bg-[#090E1D]/95 border border-slate-800 p-4 sm:p-5 space-y-4">
        {/* Playbook Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {playbookTabs.map((tab) => {
            const active = playbook === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setPlaybook(tab.id);
                  setShowCount(20);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                  active
                    ? tab.id === 'AVOID_SHORT'
                      ? 'bg-rose-500/20 border-rose-400 shadow-md'
                      : 'bg-gradient-to-br from-cyan-500/20 to-emerald-500/15 border-cyan-400 shadow-md shadow-cyan-500/15'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-xs font-black ${active ? 'text-white' : 'text-slate-300'}`}>
                    {tab.label}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                    {tab.count}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">{tab.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Sub-filters: Cap Tier & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            <span className="text-[11px] font-bold text-slate-400 shrink-0 flex items-center gap-1 mr-1">
              <Layers className="w-3.5 h-3.5 text-cyan-400" /> Nhóm Cap (Top 100):
            </span>
            <button
              onClick={() => setCapFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                capFilter === 'ALL'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              Tất cả
            </button>
            {CAP_TIER_LIST.filter((t) =>
              ['MEGA_CAP', 'LARGE_CAP', 'MID_CAP', 'SMALL_CAP'].includes(t.id)
            ).map((tier) => (
              <button
                key={tier.id}
                onClick={() => setCapFilter(tier.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                  capFilter === tier.id
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {tier.label} ({tier.shortRange})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm coin trong Top 100..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Actionable List */}
        <div className="space-y-2.5">
          {filteredSignals.length === 0 ? (
            <div className="py-10 text-center rounded-xl bg-slate-950/70 border border-slate-800 text-slate-400 text-xs font-mono">
              Không có đồng coin Top 100 nào khớp điều kiện lọc hiện tại.
            </div>
          ) : (
            filteredSignals.slice(0, showCount).map((sig, idx) => {
              const c = sig.token;
              const livePrice = c.globalAvgPrice || c.basePrice;
              const isBear = sig.action === 'SHORT_OR_AVOID';
              const flash = priceFlashMap[c.symbol];

              return (
                <div
                  key={c.symbol}
                  onClick={() => onSelectToken(c)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer group flex flex-col xl:flex-row xl:items-center justify-between gap-3 ${
                    isBear
                      ? 'bg-rose-950/15 border-rose-900/45 hover:border-rose-500/60'
                      : 'bg-slate-900/65 hover:bg-slate-800/80 border-slate-800/90 hover:border-cyan-500/55'
                  }`}
                >
                  {/* Left: Rank + Identity + Flow */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-center font-mono text-xs font-black text-slate-400 shrink-0">
                      #{idx + 1}
                    </span>
                    <TokenIcon symbol={c.symbol} className="w-9 h-9 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-black text-white text-sm group-hover:text-cyan-300">
                          {c.name}
                        </span>
                        <span className="text-xs font-mono text-slate-400">({c.symbol})</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                          Top #{sig.marketCapRank}
                        </span>
                        <CapBadge symbol={c.symbol} basePrice={livePrice} showDetails />
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                            isBear
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          }`}
                        >
                          {sig.actionLabel}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-1 flex items-center gap-2.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                          <WhaleBadgeIcon size={14} tone={sig.smartMoney.megaWhaleNetUSD >= 0 ? 'in' : 'out'} />
                          Voi: {sig.smartMoney.megaWhaleNetUSD >= 0 ? '+' : ''}${sig.smartMoney.megaWhaleNetUSD}M
                        </span>
                        <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                          <SharkBadgeIcon size={14} tone={sig.smartMoney.sharkNetUSD >= 0 ? 'in' : 'out'} />
                          Mập: {sig.smartMoney.sharkNetUSD >= 0 ? '+' : ''}${sig.smartMoney.sharkNetUSD}M
                        </span>
                        <span>RSI: <strong className="text-slate-200">{c.rsi}</strong></span>
                        <span className="hidden md:inline text-slate-500">•</span>
                        <span className="hidden md:inline text-slate-300">
                          Entry: <strong className="text-cyan-300">{sig.entryZone}</strong> | TP1:{' '}
                          <strong className="text-emerald-400">{sig.tp1}</strong> | SL:{' '}
                          <strong className="text-rose-400">{sig.stopLoss}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Price + Buy Probability + Actions */}
                  <div className="flex items-center justify-between xl:justify-end gap-3 shrink-0">
                    <div className="text-left xl:text-right font-mono">
                      <div
                        className={`font-black text-sm ${
                          flash === 'up'
                            ? 'text-emerald-300'
                            : flash === 'down'
                            ? 'text-rose-300'
                            : 'text-white'
                        }`}
                      >
                        {formatCryptoPrice(livePrice)}
                      </div>
                      <div
                        className={`text-xs font-bold inline-flex items-center ${
                          c.priceChange24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {c.priceChange24h >= 0 ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3" />
                        )}
                        {c.priceChange24h >= 0 ? `+${c.priceChange24h}%` : `${c.priceChange24h}%`}
                      </div>
                    </div>

                    <div
                      className={`px-3 py-1.5 rounded-xl border font-mono text-center min-w-[78px] ${
                        sig.buyProbabilityPct >= 75
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : sig.buyProbabilityPct >= 60
                          ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                          : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                      }`}
                    >
                      <div className="text-[9px] uppercase font-sans font-bold opacity-85">Nên mua</div>
                      <div className="text-sm font-black">{sig.buyProbabilityPct}%</div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenDailyChart(c.symbol);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Biểu đồ</span>
                      </button>

                      {onCompareCoin && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onCompareCoin(c.symbol);
                          }}
                          title={`So sánh dài hạn ${c.symbol}`}
                          className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-cyan-300 cursor-pointer"
                        >
                          <Scale className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {filteredSignals.length > showCount && (
          <div className="text-center pt-2">
            <button
              onClick={() => setShowCount((n) => n + 25)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs border border-slate-700 cursor-pointer"
            >
              Xem thêm kèo Top 100 ({showCount} / {filteredSignals.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default WhatToTradeNow;

