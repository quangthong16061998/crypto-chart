"use client";

import React from 'react';
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Layers,
  ArrowUp,
  ArrowDown,
  X,
  Coins,
  CheckCircle2,
} from 'lucide-react';
import { CAP_TIER_LIST, CapTier, CapTierFilter } from '@/lib/capTierEngine';

export type ExchangeFilter = 'ALL' | 'BINANCE' | 'OKX' | 'COINBASE' | 'DEX';
export type SignalFilter = 'ALL' | 'BUY_SPOT' | 'AVOID_DUMP' | 'HIGH_SPREAD';
export type SortOption = 'MARKET_CAP' | 'SPOT_SCORE' | 'NET_FLOW' | 'PRICE_CHANGE' | 'SPREAD';
export type RankBandFilter = 'ALL' | 'TOP_100' | 'TOP_200' | 'TOP_300';

export interface MarketFiltersProps {
  selectedExchange: ExchangeFilter;
  setSelectedExchange: (val: ExchangeFilter) => void;
  selectedSignal: SignalFilter;
  setSelectedSignal: (val: SignalFilter) => void;
  selectedCategory: string;
  setSelectedCategory: (val: string) => void;
  selectedCapTier: CapTierFilter;
  setSelectedCapTier: (val: CapTierFilter) => void;
  selectedRankBand: RankBandFilter;
  setSelectedRankBand: (val: RankBandFilter) => void;
  capTierCounts: Record<CapTier, number>;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  sortBy: SortOption;
  setSortBy: (val: SortOption) => void;
  sortDirection: 'asc' | 'desc';
  setSortDirection: (val: 'asc' | 'desc') => void;
  tableScope: number;
  setTableScope: (val: number) => void;
  totalCount: number;
  filteredCount: number;
  buyCount: number;
  avoidCount: number;
  highSpreadCount: number;
}

const CAP_PILL_ACTIVE: Record<CapTier, string> = {
  MEGA_CAP: 'bg-cyan-500/25 text-cyan-200 border-cyan-400 shadow-sm shadow-cyan-500/15',
  LARGE_CAP: 'bg-sky-500/25 text-sky-200 border-sky-400 shadow-sm shadow-sky-500/15',
  MID_CAP: 'bg-emerald-500/25 text-emerald-200 border-emerald-400 shadow-sm shadow-emerald-500/15',
  SMALL_CAP: 'bg-amber-500/25 text-amber-200 border-amber-400 shadow-sm shadow-amber-500/15',
  MICRO_CAP: 'bg-orange-500/25 text-orange-200 border-orange-400 shadow-sm shadow-orange-500/15',
  SUPER_LOW_CAP: 'bg-rose-500/25 text-rose-200 border-rose-400 shadow-sm shadow-rose-500/15',
};

function MarketFiltersComponent({
  selectedExchange,
  setSelectedExchange,
  selectedSignal,
  setSelectedSignal,
  selectedCategory,
  setSelectedCategory,
  selectedCapTier,
  setSelectedCapTier,
  selectedRankBand,
  setSelectedRankBand,
  capTierCounts,
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  sortDirection,
  setSortDirection,
  tableScope,
  setTableScope,
  totalCount,
  filteredCount,
  buyCount,
  avoidCount,
  highSpreadCount,
}: MarketFiltersProps) {
  const handleToggleSort = (field: SortOption) => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(field);
      setSortDirection('desc');
    }
  };

  const exchangeOptions: { id: ExchangeFilter; label: string; badge: string; desc: string }[] = [
    { id: 'ALL', label: 'Tất Cả Sàn', badge: 'MATRIX', desc: 'Đối chiếu Spread 4 sàn song song' },
    { id: 'BINANCE', label: 'Binance Focus', badge: 'CEX', desc: 'Thanh khoản khớp lệnh nhanh nhất' },
    { id: 'OKX', label: 'OKX / Bybit', badge: 'ASIA', desc: 'Dòng tiền phái sinh & spot Châu Á' },
    { id: 'COINBASE', label: 'Coinbase Pro', badge: 'US FLOW', desc: 'Dòng tiền tổ chức & quỹ phương Tây' },
    { id: 'DEX', label: 'DEX Pools', badge: 'ON-CHAIN', desc: 'Giá bể thanh khoản thực Raydium/Uniswap' },
  ];

  const categories = ['ALL', 'Layer 1', 'Layer 2', 'DeFi', 'AI', 'Meme', 'Infra', 'RWA', 'Gaming'];

  return (
    <div className="bg-gradient-to-b from-[#0D1222]/95 via-[#090D18]/95 to-[#070A12]/95 border border-slate-800/90 hover:border-cyan-500/30 transition-all rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur-xl space-y-4">
      {/* TẦNG 0: BỘ LỌC PHÂN KHÚC VỐN HÓA CHUẨN (MEGA / LARGE / MID / SMALL / MICRO / SUPER LOW CAP) */}
      <div className="p-3.5 rounded-xl bg-slate-950/85 border border-cyan-500/25 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold text-cyan-300 flex items-center gap-1.5 uppercase tracking-wide text-[11px]">
              <Coins className="w-4 h-4 text-cyan-400" />
              Phân Loại Vốn Hóa Chuẩn (Market Cap = Giá Live × Cung Lưu Hành)
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
              <CheckCircle2 className="w-3 h-3" /> Đã kiểm định 6 phân khúc
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Đang lọc: <strong className="text-cyan-300">{filteredCount}</strong> / {totalCount} coin
          </span>
        </div>

        {/* 7 Cap Tier Filter Cards/Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          <button
            onClick={() => setSelectedCapTier('ALL')}
            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
              selectedCapTier === 'ALL'
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md font-black'
                : 'bg-slate-900/75 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-extrabold">
              <span>Tất cả Cap</span>
              <span className="font-mono text-[10px]">{totalCount}</span>
            </div>
            <div className={`text-[9.5px] font-mono mt-0.5 ${selectedCapTier === 'ALL' ? 'text-slate-900' : 'text-slate-500'}`}>
              Mọi phân khúc
            </div>
          </button>

          {CAP_TIER_LIST.map((tier) => {
            const active = selectedCapTier === tier.id;
            const count = capTierCounts[tier.id] ?? 0;
            return (
              <button
                key={tier.id}
                onClick={() => setSelectedCapTier(active ? 'ALL' : tier.id)}
                title={`${tier.label} (${tier.range}) • ${tier.desc}`}
                className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? `${CAP_PILL_ACTIVE[tier.id]} font-extrabold`
                    : 'bg-slate-900/70 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold">
                  <span className="truncate">{tier.label}</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-slate-950/70 border border-slate-700/80">
                    {count}
                  </span>
                </div>
                <div className="text-[9.5px] font-mono text-slate-400 mt-0.5 truncate">
                  {tier.shortRange}
                </div>
              </button>
            );
          })}
        </div>

        {/* Phân tầng Top 100 / Top 200 / Top 300 nhanh */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-slate-400 mr-1">Nhóm Xếp Hạng:</span>
            {([
              { id: 'ALL', label: `Toàn bộ (${totalCount})` },
              { id: 'TOP_100', label: '🏆 Top 100 (#1–100)' },
              { id: 'TOP_200', label: '⚡ Nhóm Top 200 (#101–200)' },
              { id: 'TOP_300', label: '🔥 Nhóm Top 300 (#201–300)' },
            ] as const).map((band) => (
              <button
                key={band.id}
                onClick={() => setSelectedRankBand(band.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                  selectedRankBand === band.id
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/60'
                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {band.label}
              </button>
            ))}
          </div>

          {selectedCapTier !== 'ALL' && (
            <button
              onClick={() => setSelectedCapTier('ALL')}
              className="text-[11px] font-bold text-cyan-400 hover:underline cursor-pointer"
            >
              ✕ Xóa lọc Cap
            </button>
          )}
        </div>
      </div>

      {/* TẦNG 1: SEARCH & NGUỒN SÀN HIỂN THỊ */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div className="relative w-full xl:w-80">
          <Search className="w-4 h-4 text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm theo Symbol, Tên (BTC, SUI, RENDER, XPL...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950/90 border border-slate-800 pl-10 pr-9 py-2.5 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 xl:pb-0 scrollbar-none touch-pan-x w-full xl:w-auto">
          <span className="text-xs text-slate-400 font-bold shrink-0 flex items-center gap-1 mr-1 uppercase tracking-wider text-[11px]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" /> Sàn:
          </span>
          {exchangeOptions.map((item) => {
            const isActive = selectedExchange === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedExchange(item.id)}
                title={item.desc}
                className={`group px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap border shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/25 to-teal-500/20 text-cyan-300 border-cyan-500/50 shadow-md shadow-cyan-500/10'
                    : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700 hover:bg-slate-900/60'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                    isActive
                      ? 'bg-cyan-500/30 text-cyan-200'
                      : 'bg-slate-800 text-slate-500 group-hover:text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TẦNG 2: BỘ LỌC TÍN HIỆU SPOT */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none touch-pan-x pb-1 sm:pb-0 w-full sm:w-auto">
          <span className="text-xs text-slate-400 font-bold shrink-0 mr-1 uppercase tracking-wider text-[11px]">
            Tín Hiệu:
          </span>

          <button
            onClick={() => setSelectedSignal('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSignal === 'ALL'
                ? 'bg-slate-800 text-white border-slate-600 shadow-sm'
                : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
            }`}
          >
            <span>Toàn Bộ</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-700/80 text-slate-300 font-mono">
              {totalCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedSignal('BUY_SPOT')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSignal === 'BUY_SPOT'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-md shadow-emerald-500/10'
                : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-emerald-300 hover:border-emerald-900/60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Khuyên Mua Spot</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/80 text-emerald-300 font-mono border border-emerald-800/40">
              {buyCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedSignal('AVOID_DUMP')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSignal === 'AVOID_DUMP'
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-md shadow-rose-500/10'
                : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-rose-300 hover:border-rose-900/60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            <span>Cảnh Báo Né / Xả</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-950/80 text-rose-300 font-mono border border-rose-800/40">
              {avoidCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedSignal('HIGH_SPREAD')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSignal === 'HIGH_SPREAD'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-md shadow-amber-500/10'
                : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-amber-300 hover:border-amber-900/60'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Chênh Lệch Giá Cao</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-300 font-mono border border-amber-800/40">
              {highSpreadCount}
            </span>
          </button>
        </div>

        {/* Scope Selector: 25 | 50 | 100 */}
        <div className="flex items-center justify-between sm:justify-start gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs shrink-0">
          <span className="text-slate-500 px-2 text-[11px] font-bold">Mỗi trang:</span>
          {[25, 50, 100].map((num) => (
            <button
              key={num}
              onClick={() => setTableScope(num)}
              className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs transition-colors cursor-pointer ${
                tableScope === num
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {num}
            </button>
          ))}
        </div>
      </div>

      {/* TẦNG 3: ECOSYSTEM & QUICK SORT */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-800/80 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none touch-pan-x pb-1 lg:pb-0 w-full lg:w-auto">
          <span className="text-slate-500 font-bold shrink-0 mr-1 flex items-center gap-1 text-[11px]">
            <Layers className="w-3 h-3 text-cyan-400" /> Hệ:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-bold'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800/80 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {cat === 'ALL' ? 'Tất cả' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none touch-pan-x pb-1 lg:pb-0 w-full lg:w-auto">
          <span className="text-slate-500 font-bold shrink-0 mr-1 flex items-center gap-1 text-[11px]">
            <ArrowUpDown className="w-3 h-3 text-cyan-400" /> Sắp xếp:
          </span>
          {[
            { id: 'MARKET_CAP' as SortOption, label: 'Vốn Hóa (Cap)' },
            { id: 'SPOT_SCORE' as SortOption, label: 'Điểm Spot' },
            { id: 'NET_FLOW' as SortOption, label: 'Net Voi/Mập' },
            { id: 'PRICE_CHANGE' as SortOption, label: 'Biến Động 24h' },
            { id: 'SPREAD' as SortOption, label: 'Spread' },
          ].map((item) => {
            const isCurrent = sortBy === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleToggleSort(item.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  isCurrent
                    ? 'bg-slate-800 text-cyan-300 border-cyan-500/40 shadow-sm font-bold'
                    : 'bg-slate-950/60 text-slate-400 border-slate-800/80 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span>{item.label}</span>
                {isCurrent &&
                  (sortDirection === 'desc' ? (
                    <ArrowDown className="w-3 h-3 text-cyan-400" />
                  ) : (
                    <ArrowUp className="w-3 h-3 text-cyan-400" />
                  ))}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export const MarketFilters = React.memo(MarketFiltersComponent);
