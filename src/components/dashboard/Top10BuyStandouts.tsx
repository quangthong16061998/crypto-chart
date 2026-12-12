"use client";

import React, { useMemo, useState } from 'react';
import {
  Trophy,
  BarChart3,
  Zap,
  Star,
  ArrowUpRight,
  ArrowDownRight,
  Flame,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { TokenIcon, type TokenItem } from '@/components/TokenIcon';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { CapBadge } from './CapBadge';
import { WhaleBadgeIcon, SharkBadgeIcon } from './CoinDailyFlowChart';
import { evaluateTradeSignal, TradeSignalItem } from '@/lib/tradeSignalEngine';
import { CAP_TIER_LIST, CapTierFilter } from '@/lib/capTierEngine';

interface Top10BuyStandoutsProps {
  tokens: TokenItem[];
  etfFlowMap?: Record<string, number>;
  watchlist?: string[];
  onToggleWatch?: (symbol: string) => void;
  onSelectToken: (token: TokenItem) => void;
  onOpenDailyChart: (symbol: string) => void;
  onOpenTradeNow?: () => void;
  priceFlashMap?: Record<string, 'up' | 'down'>;
}

export function Top10BuyStandouts({
  tokens,
  etfFlowMap = {},
  watchlist = [],
  onToggleWatch,
  onSelectToken,
  onOpenDailyChart,
  onOpenTradeNow,
  priceFlashMap = {},
}: Top10BuyStandoutsProps) {
  const [universe, setUniverse] = useState<'TOP_100' | 'ALL_300'>('TOP_100');
  const [capFilter, setCapFilter] = useState<CapTierFilter>('ALL');

  const top10Signals: TradeSignalItem[] = useMemo(() => {
    const pool =
      universe === 'TOP_100'
        ? tokens.filter((t) => (t.marketCapRank ?? 999) <= 100)
        : tokens;

    return pool
      .filter((t) => t.isSpot !== false && !t.futuresOnly)
      .map((t) => evaluateTradeSignal(t, etfFlowMap))
      .filter((sig) => (capFilter === 'ALL' ? true : sig.capTier === capFilter))
      .sort(
        (a, b) =>
          b.buyProbabilityPct - a.buyProbabilityPct ||
          b.strengthScore - a.strengthScore ||
          b.token.netWhaleFlow - a.token.netWhaleFlow
      )
      .slice(0, 10);
  }, [tokens, universe, capFilter, etfFlowMap]);

  return (
    <section className="rounded-2xl bg-gradient-to-b from-emerald-950/25 via-[#091220]/95 to-[#070B16]/95 border border-emerald-500/35 p-4 sm:p-5 shadow-2xl space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-emerald-500/20">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/20 border border-emerald-400/40 text-emerald-300 shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                TOP 10 COIN NỔI BẬT — TỈ LỆ NÊN MUA CAO NHẤT
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10.5px] font-mono font-extrabold">
                CHẤM ĐIỂM REALTIME %
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Xếp hạng minh bạch theo Tỉ Lệ Nên Mua (%) kết hợp Cá Voi + Cá Mập + ETF Mỹ + RSI + Thanh khoản vốn hóa
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
            <button
              onClick={() => setUniverse('TOP_100')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                universe === 'TOP_100'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Top 100 Mạnh
            </button>
            <button
              onClick={() => setUniverse('ALL_300')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                universe === 'ALL_300'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Toàn Top 300
            </button>
          </div>

          {onOpenTradeNow && (
            <button
              onClick={onOpenTradeNow}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-slate-950 font-black text-xs flex items-center gap-1 shadow-md shadow-emerald-500/20 cursor-pointer transition-all"
            >
              <span>Trung tâm Nên Đánh Gì</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Cap Tier nhanh */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
        <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1">Lọc nhóm Cap:</span>
        <button
          onClick={() => setCapFilter('ALL')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
            capFilter === 'ALL'
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
          }`}
        >
          Tất cả Cap
        </button>
        {CAP_TIER_LIST.map((tier) => (
          <button
            key={tier.id}
            onClick={() => setCapFilter(tier.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
              capFilter === tier.id
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/45'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            {tier.label}
          </button>
        ))}
      </div>

      {/* Top 10 Standout Cards Grid (2 cols on lg, 1 col on mobile) */}
      {top10Signals.length === 0 ? (
        <div className="py-10 text-center rounded-xl bg-slate-950/70 border border-slate-800 text-slate-400 text-xs font-mono">
          Không có đồng coin phù hợp trong nhóm Cap này. Hãy chọn &quot;Toàn Top 300&quot; hoặc &quot;Tất cả Cap&quot;.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {top10Signals.map((sig, idx) => {
            const c = sig.token;
            const isTop3 = idx < 3;
            const flash = priceFlashMap[c.symbol];
            const isWatched = watchlist.includes(c.symbol.toUpperCase());
            const livePrice = c.globalAvgPrice || c.basePrice;

            const rankStyle =
              idx === 0
                ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 border-amber-200 shadow-amber-400/30'
                : idx === 1
                ? 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-950 border-white'
                : idx === 2
                ? 'bg-gradient-to-br from-orange-400 to-amber-600 text-slate-950 border-orange-300'
                : 'bg-emerald-950 text-emerald-300 border-emerald-600/50';

            return (
              <div
                key={c.symbol}
                onClick={() => onSelectToken(c)}
                className={`group relative rounded-2xl p-3.5 border transition-all cursor-pointer space-y-2.5 gpu-layer ${
                  isTop3
                    ? 'bg-gradient-to-br from-emerald-950/35 via-[#0B1526] to-slate-950 border-emerald-400/45 hover:border-emerald-300 shadow-lg shadow-emerald-950/30'
                    : 'bg-slate-900/75 hover:bg-slate-800/80 border-slate-800 hover:border-emerald-500/45'
                }`}
              >
                {/* Row 1: Rank + Coin Info + Buy Probability % Gauge */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <span
                        className={`absolute -top-2 -left-2 w-6 h-6 rounded-full text-[10.5px] font-mono font-black flex items-center justify-center border shadow-md z-10 ${rankStyle}`}
                      >
                        #{idx + 1}
                      </span>
                      <TokenIcon symbol={c.symbol} className="w-10 h-10" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-black text-white text-sm sm:text-base group-hover:text-cyan-300 transition-colors truncate">
                          {c.name}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-400">
                          {c.symbol}
                        </span>
                        <CapBadge symbol={c.symbol} basePrice={livePrice} />
                        {isTop3 && (
                          <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 font-extrabold inline-flex items-center gap-0.5">
                            <Flame className="w-2.5 h-2.5" /> NỔI BẬT
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-mono mt-0.5 flex-wrap">
                        <span
                          className={`font-black transition-colors ${
                            flash === 'up'
                              ? 'text-emerald-300 bg-emerald-500/20 px-1 rounded'
                              : flash === 'down'
                              ? 'text-rose-300 bg-rose-500/20 px-1 rounded'
                              : 'text-white'
                          }`}
                        >
                          {formatCryptoPrice(livePrice)}
                        </span>
                        <span
                          className={`font-bold inline-flex items-center ${
                            c.priceChange24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {c.priceChange24h >= 0 ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          {c.priceChange24h >= 0 ? `+${c.priceChange24h}%` : `${c.priceChange24h}%`}
                        </span>
                        <span className="text-slate-500">•</span>
                        <span className="text-slate-400">Rank #{sig.marketCapRank}</span>
                      </div>
                    </div>
                  </div>

                  {/* TỈ LỆ NÊN MUA (%) PILL */}
                  <div className="text-right shrink-0 flex items-center gap-2">
                    <div className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-center">
                      <div className="text-[9px] font-bold uppercase text-emerald-300 tracking-wider leading-none">
                        Tỉ lệ nên mua
                      </div>
                      <div className="text-lg sm:text-xl font-black font-mono text-emerald-400 leading-tight">
                        {sig.buyProbabilityPct}%
                      </div>
                    </div>

                    {onToggleWatch && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatch(c.symbol);
                        }}
                        className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                          isWatched
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                            : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-amber-300'
                        }`}
                        title={isWatched ? 'Bỏ theo dõi' : 'Theo dõi'}
                      >
                        <Star className={`w-3.5 h-3.5 ${isWatched ? 'fill-amber-400' : ''}`} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Thanh tiến độ Tỉ Lệ Nên Mua */}
                <div className="space-y-1">
                  <div className="h-2 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${sig.buyProbabilityPct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-500"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-slate-300">
                    <span className="flex items-center gap-2 truncate">
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                        <WhaleBadgeIcon size={15} tone={sig.smartMoney.megaWhaleNetUSD >= 0 ? 'in' : 'out'} />
                        {sig.smartMoney.megaWhaleNetUSD >= 0 ? '+' : ''}${sig.smartMoney.megaWhaleNetUSD}M
                      </span>
                      <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                        <SharkBadgeIcon size={15} tone={sig.smartMoney.sharkNetUSD >= 0 ? 'in' : 'out'} />
                        {sig.smartMoney.sharkNetUSD >= 0 ? '+' : ''}${sig.smartMoney.sharkNetUSD}M
                      </span>
                      <span className="text-slate-400 hidden sm:inline">• RSI {c.rsi}</span>
                    </span>
                    <span className="text-emerald-300 font-bold shrink-0">{sig.actionLabel}</span>
                  </div>
                </div>

                {/* Row 3: Vùng Entry / Target + Nút Biểu Đồ & Live 10s */}
                <div className="pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono">
                  <div className="flex items-center gap-2 text-slate-400 flex-wrap">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      Vào: <strong className="text-white">{sig.entryZone}</strong>
                    </span>
                    <span className="hidden sm:inline">•</span>
                    <span className="hidden sm:inline">
                      TP1: <strong className="text-emerald-400">{sig.tp1}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDailyChart(c.symbol);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <BarChart3 className="w-3 h-3" />
                      <span>Biểu đồ ngày</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectToken(c);
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-slate-950 border border-slate-700 font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Zap className="w-3 h-3" />
                      <span>Live</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Top10BuyStandouts;

