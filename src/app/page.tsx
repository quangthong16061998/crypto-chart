"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Activity,
  X,
  RefreshCw,
  LayoutDashboard,
  Target,
  Sparkles,
  Building2,
  Waves,
  Table2,
  Calculator,
  Star,
  Scale,
  Gauge,
  ChevronRight,
  Flame,
  Zap,
} from 'lucide-react';
import { useMultiExchangePrices } from '@/hooks/useMultiExchangePrices';
import { WhaleFlowRadar, TokenFlow } from '@/components/WhaleFlowRadar';
import { TOP_100_COINS } from '@/config/top100Coins';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { getTokenLogoUrl } from '@/config/tokenLogos';
import { MarketFilters, ExchangeFilter, SignalFilter, SortOption } from '@/components/dashboard/MarketFilters';
import { CoinTable } from '@/components/dashboard/CoinTable';
import { getCapTierAudit } from '@/lib/capTierEngine';
import { CapBadge } from '@/components/dashboard/CapBadge';
import { LiveWhaleFlipAlert, WhaleAlertItem } from '@/components/dashboard/LiveWhaleFlipAlert';
import TopMacroBuyRadar from '@/components/dashboard/TopMacroBuyRadar';
import { EtfFlowTracker, EtfFlowApiResponse } from '@/components/dashboard/EtfFlowTracker';
import { CoinDetailRealtimeModal } from '@/components/dashboard/CoinDetailRealtimeModal';
import { WatchlistAndTools, SentimentPayload } from '@/components/dashboard/WatchlistAndTools';
import { analyzeMacroCoin } from '@/lib/macroFlowEngine';

// High-fidelity crypto logos with official CDN avatar support and crisp vector SVG fallback
export const TokenIcon = React.memo(({ symbol, className = "w-7 h-7" }: { symbol: string; className?: string }) => {
  const [imgError, setImgError] = useState(false);
  const logoUrl = getTokenLogoUrl(symbol);

  useEffect(() => {
    setImgError(false);
  }, [symbol]);

  if (logoUrl && !imgError) {
    return (
      <img
        src={logoUrl}
        alt={symbol}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        className={`${className} rounded-full object-contain bg-slate-900/90 p-0.5 border border-slate-700/60 shrink-0 inline-block shadow-sm transition-transform duration-200 group-hover:scale-105`}
        onError={() => setImgError(true)}
      />
    );
  }

  const s = symbol.toUpperCase();
  switch (s) {
    case 'BTC':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="16" cy="16" r="16" fill="#F7931A" />
          <path d="M22.5 14.1c.3-2.1-1.3-3.3-3.5-4.1l.7-2.9-1.8-.4-.7 2.8c-.5-.1-.9-.2-1.4-.3l.7-2.9-1.8-.4-.7 2.9c-.4-.1-.8-.2-1.2-.3l-2.4-.6-.5 1.9s1.3.3 1.3.3c.7.2.9.7.8 1.1l-.8 3.3c.1 0 .1 0 .2.1l-.2-.1-1.2 4.7c-.1.2-.3.6-.8.5 0 0-1.3-.3-1.3-.3l-.9 2.1 2.3.6c.4.1.9.2 1.3.3l-.7 3 1.8.4.7-2.9c.5.1.9.2 1.4.3l-.7 2.9 1.8.4.7-2.9c2.4.5 4.2.3 5-1.9.6-1.8 0-2.8-1.3-3.5 1-.2 1.7-1 1.9-2.5zm-3.4 5.2c-.4 1.8-3.3.8-4.2.6l.8-3.1c.9.2 3.8.7 3.4 2.5zm.4-5.3c-.4 1.6-2.8.8-3.6.6l.7-2.8c.8.2 3.3.6 2.9 2.2z" fill="#FFF" />
        </svg>
      );
    case 'ETH':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="16" cy="16" r="16" fill="#627EEA" />
          <g fill="#FFF">
            <path d="M16 4l-.2.8v15.3l.2.2 7.1-4.2L16 4z" fillOpacity=".6" />
            <path d="M16 4L8.9 16.1l7.1 4.2V4z" />
            <path d="M16 21.6l-.1.2v6.2l.1.3 7.1-9.9-7.1 3.2z" fillOpacity=".6" />
            <path d="M16 28.3v-6.7l-7.1-3.2 7.1 9.9z" />
          </g>
        </svg>
      );
    case 'SOL':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="16" cy="16" r="16" fill="#141414" />
          <defs>
            <linearGradient id="solG1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00FFA3" />
              <stop offset="100%" stopColor="#DC1FFF" />
            </linearGradient>
          </defs>
          <path d="M8 21.2a1 1 0 01.7-.3h14.6a.5.5 0 01.4.8l-2.4 2.4a1 1 0 01-.7.3H6a.5.5 0 01-.4-.8l2.4-2.4zm0-9.6a1 1 0 01.7-.3h14.6a.5.5 0 01.4.8l-2.4 2.4a1 1 0 01-.7.3H6a.5.5 0 01-.4-.8l2.4-2.4zm16-4.8a1 1 0 00-.7-.3H8.7a.5.5 0 00-.4.8l2.4 2.4a1 1 0 00.7.3h14.6a.5.5 0 00.4-.8l-2.4-2.4z" fill="url(#solG1)" />
        </svg>
      );
    default: {
      const charCode = symbol.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const gradientStyles = [
        'from-cyan-600 via-sky-600 to-blue-700 text-cyan-100 border-cyan-400/50',
        'from-purple-600 via-fuchsia-600 to-indigo-700 text-purple-100 border-purple-400/50',
        'from-emerald-600 via-teal-600 to-teal-800 text-emerald-100 border-emerald-400/50',
        'from-amber-600 via-orange-600 to-red-700 text-amber-100 border-amber-400/50',
        'from-rose-600 via-pink-600 to-rose-800 text-rose-100 border-rose-400/50',
        'from-blue-600 via-indigo-600 to-violet-800 text-sky-100 border-blue-400/50',
      ];
      const style = gradientStyles[charCode % gradientStyles.length];
      return (
        <div
          className={`${className} rounded-full bg-gradient-to-br ${style} flex items-center justify-center font-black text-[9px] sm:text-[10px] tracking-tight font-mono shadow-md border shrink-0 select-none`}
          title={symbol}
        >
          {symbol.slice(0, 3).toUpperCase()}
        </div>
      );
    }
  }
});

export interface TokenItem {
  id: string;
  symbol: string;
  name: string;
  category: string;
  basePrice: number;
  priceChange24h: number;
  high24h: number;
  low24h: number;
  volume24h: string;
  rsi: number;
  whaleInflowUSD: number;
  whaleOutflowUSD: number;
  netWhaleFlow: number;
  spotScore: number;
  status: 'BUY_SPOT' | 'AVOID';
  statusLabel: string;
  confidence: number;
  reasons: string[];
  risks: string[];
  entryTarget: string;
  stopLoss: string;
  takeProfit: string;
  isSpot?: boolean;
  futuresOnly?: boolean;
  binancePrice?: number;
  okxPrice?: number;
  coinbasePrice?: number;
  bybitPrice?: number;
  gatePrice?: number;
  dexPrice?: number;
  globalAvgPrice?: number;
  spreadPct?: number;
  arbitrageLeader?: string;
  coinbasePremiumPct?: number;
  consensusScore?: string;
  exchangeCount?: number;
  volumeBreakdown?: Record<string, number>;
  isMultiExchangeVerified?: boolean;
}

type MainMenuTab =
  | 'OVERVIEW'
  | 'SPOT_TODAY'
  | 'LONG_TERM'
  | 'ETF_FLOWS'
  | 'WHALE_RADAR'
  | 'SCREENER'
  | 'TOOLS';

type SpotSubFilter = 'SPLIT' | 'BUY_ONLY' | 'AVOID_ONLY' | 'GAINERS' | 'WATCHLIST';

const WATCHLIST_STORAGE_KEY = 'whalepulse_watchlist_v1';

interface SpotCoinCardProps {
  coin: TokenItem;
  index: number;
  variant: 'BUY' | 'AVOID';
  flash?: 'up' | 'down';
  isWatched: boolean;
  onToggleWatch: (symbol: string) => void;
  onSelectToken: (coin: TokenItem) => void;
  onCompareCoin: (symbol: string) => void;
  formatUSD: (price: number) => string;
  etfFlowMap?: Record<string, number>;
  showLongTermHint?: boolean;
}

const SpotCoinCard = React.memo(function SpotCoinCard({
  coin,
  index,
  variant,
  flash,
  isWatched,
  onToggleWatch,
  onSelectToken,
  onCompareCoin,
  formatUSD,
  etfFlowMap,
  showLongTermHint = false,
}: SpotCoinCardProps) {
  const isBuy = variant === 'BUY';
  const macro = useMemo(() => (showLongTermHint ? analyzeMacroCoin(coin, etfFlowMap) : null), [
    showLongTermHint,
    coin,
    etfFlowMap,
  ]);

  return (
    <div
      onClick={() => onSelectToken(coin)}
      className={`group cursor-pointer rounded-xl bg-slate-900/80 hover:bg-slate-800/85 border p-3 transition-all duration-200 gpu-layer space-y-2 ${
        isBuy
          ? 'border-emerald-900/45 hover:border-emerald-500/60 hover:shadow-lg hover:shadow-emerald-950/30'
          : 'border-rose-900/45 hover:border-rose-500/60 hover:shadow-lg hover:shadow-rose-950/30'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <span
              className={`absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full font-bold text-[10px] flex items-center justify-center border ${
                isBuy && index < 3
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                  : isBuy
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-600/50'
                  : 'bg-rose-950 text-rose-300 border-rose-600/50'
              }`}
            >
              #{index + 1}
            </span>
            <TokenIcon symbol={coin.symbol} className="w-8 h-8" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-nowrap">
              <span
                className={`font-bold text-white transition-colors text-xs sm:text-sm truncate max-w-[95px] sm:max-w-none ${
                  isBuy ? 'group-hover:text-cyan-300' : 'group-hover:text-rose-300'
                }`}
              >
                {coin.name}
              </span>
              <span className="text-xs font-mono text-slate-400 shrink-0">({coin.symbol})</span>
              <span className="hidden sm:inline-block text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 whitespace-nowrap shrink-0">
                {coin.category}
              </span>
              <CapBadge symbol={coin.symbol} basePrice={coin.basePrice} className="whitespace-nowrap shrink-0" />
            </div>

            <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5 whitespace-nowrap truncate font-mono">
              <span className={isBuy ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'}>
                {isBuy ? `Rút gom: +$${coin.whaleOutflowUSD}M` : `Nạp xả: -$${coin.whaleInflowUSD}M`}
              </span>
              <span>•</span>
              <span className={coin.rsi > 70 ? 'text-amber-400 font-bold' : ''}>RSI: {coin.rsi}</span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline text-cyan-400/90">Live 10s</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <div
              className={`font-mono font-bold text-xs sm:text-sm transition-all duration-300 ${
                flash === 'up'
                  ? 'text-emerald-300 bg-emerald-500/20 px-1.5 rounded'
                  : flash === 'down'
                  ? 'text-rose-300 bg-rose-500/20 px-1.5 rounded'
                  : 'text-slate-100'
              }`}
            >
              {formatUSD(coin.globalAvgPrice || coin.basePrice)}
            </div>
            <div className="flex items-center justify-end gap-1.5 mt-0.5">
              <span
                className={`text-[11px] font-semibold font-mono ${
                  coin.priceChange24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {coin.priceChange24h >= 0 ? `+${coin.priceChange24h}%` : `${coin.priceChange24h}%`}
              </span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded border font-mono ${
                  isBuy
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                {coin.spotScore}đ
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatch(coin.symbol);
              }}
              title={isWatched ? 'Bỏ theo dõi' : 'Thêm vào Watchlist'}
              className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                isWatched
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                  : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-amber-300'
              }`}
            >
              <Star className={`w-3 h-3 ${isWatched ? 'fill-amber-400' : ''}`} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onCompareCoin(coin.symbol);
              }}
              title={`So sánh dài hạn ${coin.symbol}`}
              className="p-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-500 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
            >
              <Scale className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {showLongTermHint && macro && (
        <div
          className={`px-2.5 py-1.5 rounded-lg text-[10.5px] border flex items-center justify-between gap-2 ${
            macro.prediction.verdict === 'BUY'
              ? 'bg-emerald-950/25 border-emerald-500/25 text-emerald-200/95'
              : 'bg-rose-950/25 border-rose-500/25 text-rose-200/95'
          }`}
        >
          <span className="truncate">{macro.prediction.futureOutlookHeadline}</span>
          <span className="font-mono font-bold shrink-0 text-[10px] text-cyan-300">
            {macro.prediction.longTermMultiplier}
          </span>
        </div>
      )}
    </div>
  );
});

export default function App() {
  const [activeMenu, setActiveMenu] = useState<MainMenuTab>('OVERVIEW');
  const [spotSubFilter, setSpotSubFilter] = useState<SpotSubFilter>('SPLIT');

  const [tokens, setTokens] = useState<TokenItem[]>(TOP_100_COINS);
  const [selectedExchange, setSelectedExchange] = useState<ExchangeFilter>('ALL');
  const [selectedSignal, setSelectedSignal] = useState<SignalFilter>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [headerSearch, setHeaderSearch] = useState('');
  const [headerSearchFocused, setHeaderSearchFocused] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>('SPOT_SCORE');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [tableScope, setTableScope] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedToken, setSelectedToken] = useState<TokenItem | null>(null);
  const [priceFlashMap, setPriceFlashMap] = useState<Record<string, 'up' | 'down'>>({});
  const [autoLiveFeed, setAutoLiveFeed] = useState(true);

  const [etfData, setEtfData] = useState<EtfFlowApiResponse | null>(null);
  const [sentimentData, setSentimentData] = useState<SentimentPayload | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>(['BTC', 'ETH', 'SOL', 'SUI']);
  const [compareSymbols, setCompareSymbols] = useState<string[]>(['BTC', 'ETH', 'SOL']);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Nạp Watchlist từ localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setWatchlist(parsed);
      }
    } catch {}
  }, []);

  const handleToggleWatch = useCallback((symbol: string) => {
    const upper = symbol.toUpperCase();
    setWatchlist((prev) => {
      const next = prev.includes(upper) ? prev.filter((s) => s !== upper) : [upper, ...prev];
      try {
        window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Phím tắt Ctrl+K hoặc / để tìm nhanh bất kỳ đồng coin nào từ mọi menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Hook đa sàn realtime 10s
  const { prices: multiPrices, loading: multiLoading, lastUpdated, refreshPrices } = useMultiExchangePrices();

  // Tải ETF Flows & Fear & Greed Sentiment dùng chung cho toàn app (không gọi lặp)
  useEffect(() => {
    let active = true;
    const loadMacroFeeds = async () => {
      try {
        const [etfRes, sentRes] = await Promise.allSettled([
          fetch('/api/etf-flows', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
          fetch('/api/sentiment', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
        ]);
        if (!active) return;
        if (etfRes.status === 'fulfilled' && etfRes.value?.success) {
          setEtfData(etfRes.value);
        }
        if (sentRes.status === 'fulfilled' && sentRes.value?.success) {
          setSentimentData(sentRes.value);
        }
      } catch {}
    };
    loadMacroFeeds();
    const timer = setInterval(loadMacroFeeds, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const etfFlowMap = useMemo(() => {
    const map: Record<string, number> = {};
    if (etfData?.items) {
      for (const item of etfData.items) {
        map[item.symbol.toUpperCase()] = item.netFlowMillions;
      }
    }
    return map;
  }, [etfData]);

  // Đồng bộ giá & dòng tiền thật từ 5 sàn vào tokens state + flash màu khi giá đổi thật
  const prevPricesRef = useRef<Record<string, number>>({});
  useEffect(() => {
    if (!multiPrices || Object.keys(multiPrices).length === 0) return;
    const flashes: Record<string, 'up' | 'down'> = {};

    setTokens((prev) =>
      prev.map((token) => {
        const key = token.symbol.toLowerCase();
        const p = multiPrices[key];
        if (!p) return token;

        const nextPrice = p.globalAvg || token.basePrice;
        const oldPrice = prevPricesRef.current[token.symbol];
        if (oldPrice && oldPrice !== nextPrice) {
          flashes[token.symbol] = nextPrice > oldPrice ? 'up' : 'down';
        }
        prevPricesRef.current[token.symbol] = nextPrice;

        const liveInflow =
          p.inflowUSD !== undefined ? +(p.inflowUSD / 1_000_000).toFixed(1) : token.whaleInflowUSD;
        const liveOutflow =
          p.outflowUSD !== undefined ? +(p.outflowUSD / 1_000_000).toFixed(1) : token.whaleOutflowUSD;
        const net = +(liveOutflow - liveInflow).toFixed(1);
        const totalFlow = liveInflow + liveOutflow || 1;
        const outflowRatio = liveOutflow / totalFlow;
        const chg = p.change24h !== 0 ? +p.change24h.toFixed(2) : token.priceChange24h;

        // Tính lại Spot Score nhất quán với dòng tiền & biến động thực tế
        const flowScorePart = Math.round(outflowRatio * 65);
        const momentumPart = Math.min(20, Math.max(-15, Math.round(chg * 1.4)));
        const rsiPenalty = token.rsi > 72 ? -14 : token.rsi < 35 ? -4 : 12;
        const liveSpotScore = Math.min(98, Math.max(12, flowScorePart + momentumPart + rsiPenalty));
        const isAccumulating = net >= 0 && liveSpotScore >= 50 && token.rsi < 72;

        const liveVol = p.quoteVolume
          ? p.quoteVolume >= 1e9
            ? `${(p.quoteVolume / 1e9).toFixed(1)}B`
            : `${(p.quoteVolume / 1e6).toFixed(1)}M`
          : token.volume24h;

        return {
          ...token,
          basePrice: nextPrice,
          binancePrice: p.binance || token.basePrice,
          okxPrice: p.okx,
          coinbasePrice: p.coinbase,
          bybitPrice: p.bybit,
          gatePrice: p.gate,
          dexPrice: p.dexAvg,
          globalAvgPrice: p.globalAvg,
          spreadPct: p.spreadPct,
          arbitrageLeader: p.arbitrageLeader,
          coinbasePremiumPct: p.coinbasePremiumPct,
          consensusScore: p.consensusScore,
          exchangeCount: p.exchangeCount,
          volumeBreakdown: p.volumeBreakdown,
          isMultiExchangeVerified: p.isMultiExchangeVerified,
          priceChange24h: chg,
          whaleInflowUSD: liveInflow,
          whaleOutflowUSD: liveOutflow,
          netWhaleFlow: net,
          spotScore: liveSpotScore,
          volume24h: liveVol,
          status: isAccumulating ? 'BUY_SPOT' : 'AVOID',
          statusLabel: isAccumulating
            ? liveSpotScore >= 82
              ? 'TOP SPOT MUA NGAY'
              : 'TÍCH LŨY SPOT'
            : token.rsi > 72
            ? 'CẢNH BÁO QUÁ MUA'
            : 'CẢNH BÁO NÉ SPOT',
        };
      })
    );

    if (Object.keys(flashes).length > 0) {
      setPriceFlashMap(flashes);
      const t = setTimeout(() => setPriceFlashMap({}), 800);
      return () => clearTimeout(t);
    }
  }, [multiPrices]);

  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;

  // Cập nhật selectedToken khi giá mới đổ về
  useEffect(() => {
    if (selectedToken) {
      const refreshed = tokens.find((t) => t.id === selectedToken.id);
      if (
        refreshed &&
        (refreshed.basePrice !== selectedToken.basePrice ||
          refreshed.netWhaleFlow !== selectedToken.netWhaleFlow)
      ) {
        setSelectedToken(refreshed);
      }
    }
  }, [tokens, selectedToken?.id]);

  // Sinh Live Flip Alerts TỰ ĐỘNG từ dữ liệu realtime thực tế (không còn chuỗi gán cứng giả!)
  const liveWhaleAlerts: WhaleAlertItem[] = useMemo(() => {
    const alerts: WhaleAlertItem[] = [];
    let idCounter = 1;

    // 1. Top ETF inflow/outflow hôm nay nếu có dữ liệu thật
    if (etfData?.items && etfData.dataQuality !== 'UNAVAILABLE') {
      const activeEtfs = etfData.items.filter((i) => Math.abs(i.netFlowMillions) >= 1).slice(0, 2);
      for (const etf of activeEtfs) {
        const isIn = etf.netFlowMillions >= 0;
        alerts.push({
          id: idCounter++,
          type: isIn ? 'OUTFLOW' : 'INFLOW',
          coin: etf.symbol,
          time: etfData.referenceDate || 'Phiên ETF',
          text: isIn
            ? `US Spot ETF $${etf.symbol} hút ròng +$${etf.netFlowMillions}M (Tổng ETF Net: ${etfData.summary.totalNetInflowMillions >= 0 ? '+' : ''}$${etfData.summary.totalNetInflowMillions}M)`
            : `US Spot ETF $${etf.symbol} bị rút ròng -$${Math.abs(etf.netFlowMillions)}M — Theo dõi phản ứng giá tại ${formatCryptoPrice(etf.binancePrice || 0)}`,
        });
      }
    }

    // 2. Top 3 đồng gom ròng mạnh nhất 24h & Top 2 đồng xả mạnh nhất 24h
    const sortedBuy = [...tokens]
      .filter((t) => t.netWhaleFlow > 0)
      .sort((a, b) => b.netWhaleFlow - a.netWhaleFlow)
      .slice(0, 3);

    for (const c of sortedBuy) {
      alerts.push({
        id: idCounter++,
        type: 'OUTFLOW',
        coin: c.symbol,
        time: 'Live 5 sàn',
        text: `$${c.symbol} đang gom ròng +$${c.netWhaleFlow}M (Rút ví $${c.whaleOutflowUSD}M) • Giá ${formatCryptoPrice(c.globalAvgPrice || c.basePrice)} (${c.priceChange24h >= 0 ? '+' : ''}${c.priceChange24h}%)`,
      });
    }

    const sortedSell = [...tokens]
      .filter((t) => t.netWhaleFlow < 0)
      .sort((a, b) => a.netWhaleFlow - b.netWhaleFlow)
      .slice(0, 2);

    for (const c of sortedSell) {
      alerts.push({
        id: idCounter++,
        type: 'INFLOW',
        coin: c.symbol,
        time: 'Cảnh báo',
        text: `$${c.symbol} áp lực xả ròng -$${Math.abs(c.netWhaleFlow)}M (Nạp sàn $${c.whaleInflowUSD}M) • Giá ${formatCryptoPrice(c.globalAvgPrice || c.basePrice)} (${c.priceChange24h}%)`,
      });
    }

    return alerts;
  }, [tokens, etfData]);

  // Top Spot Buys & Avoids & Gainers
  const topBuys = useMemo(() => {
    return [...tokens]
      .filter(
        (t) =>
          t.status === 'BUY_SPOT' &&
          t.isSpot !== false &&
          !t.futuresOnly &&
          !['KAS', 'BRETT', 'XPL'].includes(t.symbol.toUpperCase())
      )
      .sort((a, b) => b.spotScore - a.spotScore);
  }, [tokens]);

  const topAvoids = useMemo(() => {
    return [...tokens]
      .filter((t) => t.status === 'AVOID')
      .sort((a, b) => a.spotScore - b.spotScore);
  }, [tokens]);

  const topGainers24h = useMemo(() => {
    return [...tokens].sort((a, b) => b.priceChange24h - a.priceChange24h).slice(0, 12);
  }, [tokens]);

  const watchedSpotCoins = useMemo(() => {
    const set = new Set(watchlist.map((s) => s.toUpperCase()));
    return tokens.filter((t) => set.has(t.symbol.toUpperCase()));
  }, [tokens, watchlist]);

  const { buyCount, avoidCount, highSpreadCount } = useMemo(() => {
    let buy = 0;
    let avoid = 0;
    let highSpread = 0;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.status === 'BUY_SPOT') buy++;
      else if (t.status === 'AVOID') avoid++;
      if ((t.spreadPct ?? 0.12) >= 0.35) highSpread++;
    }
    return { buyCount: buy, avoidCount: avoid, highSpreadCount: highSpread };
  }, [tokens]);

  // Screener filtered tokens
  const filteredTokens = useMemo(() => {
    return tokens
      .filter((t) => {
        const q = searchQuery.toLowerCase();
        const matchSearch =
          t.name.toLowerCase().includes(q) ||
          t.symbol.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q);
        if (!matchSearch) return false;
        if (selectedSignal === 'BUY_SPOT' && t.status !== 'BUY_SPOT') return false;
        if (selectedSignal === 'AVOID_DUMP' && t.status !== 'AVOID') return false;
        if (selectedSignal === 'HIGH_SPREAD' && (t.spreadPct ?? 0.12) < 0.35) return false;
        if (selectedCategory !== 'ALL' && !t.category.toLowerCase().includes(selectedCategory.toLowerCase())) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortBy === 'SPOT_SCORE') diff = b.spotScore - a.spotScore;
        else if (sortBy === 'NET_FLOW') diff = b.netWhaleFlow - a.netWhaleFlow;
        else if (sortBy === 'PRICE_CHANGE') diff = b.priceChange24h - a.priceChange24h;
        else if (sortBy === 'SPREAD') diff = (b.spreadPct ?? 0.12) - (a.spreadPct ?? 0.12);
        return sortDirection === 'desc' ? diff : -diff;
      });
  }, [tokens, selectedSignal, selectedCategory, searchQuery, sortBy, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredTokens.length / tableScope));
  const paginatedTokens = useMemo(() => {
    const start = (currentPage - 1) * tableScope;
    return filteredTokens.slice(start, start + tableScope);
  }, [filteredTokens, currentPage, tableScope]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedSignal, selectedExchange, selectedCategory, searchQuery, tableScope]);

  // Header global quick search matches
  const quickSearchResults = useMemo(() => {
    const q = headerSearch.trim().toLowerCase();
    if (!q) return [];
    return tokens
      .filter(
        (t) =>
          t.symbol.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [tokens, headerSearch]);

  const tokenFlowList: TokenFlow[] = useMemo(() => {
    return tokens.map((t) => {
      const capAudit = getCapTierAudit({ symbol: t.symbol });
      return {
        symbol: t.symbol,
        name: t.name,
        inflowUsd: t.whaleInflowUSD * 1_000_000,
        outflowUsd: t.whaleOutflowUSD * 1_000_000,
        binancePrice: t.binancePrice || t.basePrice,
        globalAvgPrice: t.globalAvgPrice || t.basePrice,
        spreadPct: t.spreadPct,
        category: t.category,
        spotScore: t.spotScore,
        priceChange24h: t.priceChange24h,
        volume24h: t.volume24h,
        quoteVolumeUSD: (t.whaleInflowUSD + t.whaleOutflowUSD) * 5_000_000,
        marketCapUSD: capAudit.marketCapUSD,
      };
    });
  }, [tokens]);

  const aggregateFlow = useMemo(() => {
    let totalInflow = 0;
    let totalOutflow = 0;
    for (let i = 0; i < tokens.length; i++) {
      totalInflow += tokens[i].whaleInflowUSD;
      totalOutflow += tokens[i].whaleOutflowUSD;
    }
    const net = totalOutflow - totalInflow;
    const totalVol = totalInflow + totalOutflow || 1;
    const outflowRatio = Math.round((totalOutflow / totalVol) * 100);
    const inflowRatio = 100 - outflowRatio;
    return { totalInflow, totalOutflow, net, outflowRatio, inflowRatio };
  }, [tokens]);

  const formatUSD = useCallback((val: number) => formatCryptoPrice(val), []);

  const handleSelectTokenSymbol = useCallback((symbol: string) => {
    const found = tokensRef.current.find((t) => t.symbol.toUpperCase() === symbol.toUpperCase());
    if (found) setSelectedToken(found);
  }, []);

  const handleCompareCoin = useCallback((symbol: string) => {
    const upper = symbol.toUpperCase();
    setCompareSymbols((prev) => {
      if (prev.includes(upper)) return prev;
      return [upper, ...prev.slice(0, 2)];
    });
    setActiveMenu('LONG_TERM');
  }, []);

  // Cấu hình thanh Menu Điều Hướng chính (Gọn gàng • Dễ hiểu • Chọn gì Show đó)
  const navMenuItems: Array<{
    id: MainMenuTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: string;
    badgeTone?: 'emerald' | 'cyan' | 'rose' | 'amber';
  }> = [
    {
      id: 'OVERVIEW',
      label: 'Tổng Quan',
      shortLabel: 'Tổng Quan',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'SPOT_TODAY',
      label: 'Mua Hôm Nay',
      shortLabel: 'Mua Hôm Nay',
      icon: <Target className="w-4 h-4" />,
      badge: `${topBuys.length}`,
      badgeTone: 'emerald',
    },
    {
      id: 'LONG_TERM',
      label: 'Dài Hạn & So Sánh',
      shortLabel: 'Dài Hạn',
      icon: <Sparkles className="w-4 h-4" />,
      badge: 'AI',
      badgeTone: 'cyan',
    },
    {
      id: 'ETF_FLOWS',
      label: 'Dòng Tiền ETF',
      shortLabel: 'ETF Mỹ',
      icon: <Building2 className="w-4 h-4" />,
      badge: etfData?.summary
        ? `${etfData.summary.totalNetInflowMillions >= 0 ? '+' : ''}${etfData.summary.totalNetInflowMillions}M`
        : 'LIVE',
      badgeTone:
        (etfData?.summary?.totalNetInflowMillions ?? 0) >= 0 ? 'emerald' : 'rose',
    },
    {
      id: 'WHALE_RADAR',
      label: 'Cá Mập On-Chain',
      shortLabel: 'Cá Mập',
      icon: <Waves className="w-4 h-4" />,
    },
    {
      id: 'SCREENER',
      label: 'Bảng Đa Sàn',
      shortLabel: 'Top 100',
      icon: <Table2 className="w-4 h-4" />,
      badge: `${tokens.length}`,
      badgeTone: 'cyan',
    },
    {
      id: 'TOOLS',
      label: 'Watchlist & DCA',
      shortLabel: 'Công Cụ',
      icon: <Calculator className="w-4 h-4" />,
      badge: watchlist.length > 0 ? `${watchlist.length}` : undefined,
      badgeTone: 'amber',
    },
  ];

  const etfNet = etfData?.summary?.totalNetInflowMillions ?? 0;
  const etfIn =
    (etfData?.summary?.fundGrossInflowMillions ?? 0) > (etfData?.summary?.totalInflowMillions ?? 0)
      ? etfData!.summary.fundGrossInflowMillions!
      : etfData?.summary?.totalInflowMillions ?? 0;
  const etfOut =
    (etfData?.summary?.fundGrossOutflowMillions ?? 0) > (etfData?.summary?.totalOutflowMillions ?? 0)
      ? etfData!.summary.fundGrossOutflowMillions!
      : etfData?.summary?.totalOutflowMillions ?? 0;

  return (
    <div className="min-h-screen bg-[#070A12] text-slate-100 font-sans antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden gpu-layer">
        <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] bg-cyan-600/10 rounded-full blur-[110px]" />
        <div className="absolute top-1/3 -right-40 w-[460px] h-[460px] bg-emerald-600/10 rounded-full blur-[110px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-20" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* STICKY HEADER + NAVIGATION MENU */}
        <header className="border-b border-slate-800/90 bg-[#090D18]/92 backdrop-blur-xl sticky top-0 z-40">
          {/* Live Dynamic Whale & ETF Flip Banner */}
          <LiveWhaleFlipAlert
            alerts={liveWhaleAlerts}
            onRefreshPrices={refreshPrices}
            multiLoading={multiLoading}
            autoLiveFeed={autoLiveFeed}
            setAutoLiveFeed={setAutoLiveFeed}
            onSelectToken={handleSelectTokenSymbol}
          />

          {/* Brand + Global Search + Market Pulse */}
          <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
            {/* Logo */}
            <button
              onClick={() => setActiveMenu('OVERVIEW')}
              className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 via-emerald-500 to-indigo-600 p-[1.5px] shadow-lg shadow-cyan-500/20">
                <div className="w-full h-full bg-[#0B0F1D] rounded-[10px] flex items-center justify-center">
                  <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base sm:text-lg font-black tracking-tight text-white">
                    WHALEPULSE{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400">
                      PRO
                    </span>
                  </span>
                  <span className="hidden sm:inline-block bg-cyan-500/10 text-cyan-400 text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded-full border border-cyan-500/30">
                    v3.0
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-400 hidden sm:block">
                  Radar Dòng Tiền ETF, Cá Mập & Dự Báo Dài Hạn
                </p>
              </div>
            </button>

            {/* Global Quick Coin Search (Ctrl+K) */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={headerSearch}
                onFocus={() => setHeaderSearchFocused(true)}
                onBlur={() => setTimeout(() => setHeaderSearchFocused(false), 180)}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Tìm nhanh coin xem dòng tiền Live 10s (BTC, SOL, SUI)..."
                className="w-full bg-slate-950/90 border border-slate-800 focus:border-cyan-400 rounded-xl pl-9 pr-14 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
              />
              {headerSearch ? (
                <button
                  onClick={() => setHeaderSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-500">
                  Ctrl+K
                </span>
              )}

              {/* Quick Search Dropdown */}
              {headerSearchFocused && quickSearchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[#0B1120] border border-cyan-500/40 shadow-2xl overflow-hidden z-50 divide-y divide-slate-800/70">
                  {quickSearchResults.map((coin) => (
                    <button
                      key={coin.id}
                      onMouseDown={() => {
                        setSelectedToken(coin);
                        setHeaderSearch('');
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TokenIcon symbol={coin.symbol} className="w-6 h-6" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {coin.name} <span className="text-slate-400 font-mono">({coin.symbol})</span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {coin.category} • {coin.status === 'BUY_SPOT' ? '🟢 Nên Mua' : '🔴 Nên Né'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="text-xs font-bold text-white">
                          {formatUSD(coin.globalAvgPrice || coin.basePrice)}
                        </div>
                        <div className="text-[10px] text-cyan-400">Xem Live 10s →</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Status Compact Pills */}
            <div className="hidden xl:flex items-center gap-2 text-xs font-mono shrink-0">
              <button
                onClick={() => setActiveMenu('TOOLS')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                title="Chỉ số Fear & Greed thị trường"
              >
                <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                <span>F&G:</span>
                <strong className="text-cyan-300">{sentimentData?.current?.value ?? 52}</strong>
              </button>

              <button
                onClick={() => setActiveMenu('WHALE_RADAR')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 cursor-pointer"
              >
                <span className="text-emerald-400 font-bold">↑ {aggregateFlow.outflowRatio}% Gom</span>
                <span className="text-slate-600">|</span>
                <span className="text-rose-400 font-bold">↓ {aggregateFlow.inflowRatio}% Xả</span>
              </button>

              <button
                onClick={refreshPrices}
                disabled={multiLoading}
                className="p-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 cursor-pointer disabled:opacity-50"
                title="Làm mới giá 5 sàn ngay lập tức"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${multiLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* CLEAN NAVIGATION MENU BAR ("CHỌN GÌ SHOW ĐÓ") */}
          <nav
            aria-label="Menu chức năng chính"
            className="border-t border-slate-800/70 bg-[#070B14]/90"
          >
            <div className="w-full max-w-[1680px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {navMenuItems.map((item) => {
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveMenu(item.id)}
                    className={`relative px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-gradient-to-r from-cyan-500/20 via-teal-500/15 to-emerald-500/20 text-cyan-200 border-cyan-400/60 shadow-[0_0_16px_rgba(0,240,255,0.16)]'
                        : 'bg-slate-900/50 text-slate-400 border-transparent hover:bg-slate-900 hover:text-slate-100 hover:border-slate-800'
                    }`}
                  >
                    <span className={isActive ? 'text-cyan-300' : 'text-slate-500'}>
                      {item.icon}
                    </span>
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="inline sm:hidden">{item.shortLabel}</span>

                    {item.badge && (
                      <span
                        className={`text-[10px] font-mono font-extrabold px-1.5 py-0.2 rounded-md border ${
                          item.badgeTone === 'emerald'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                            : item.badgeTone === 'rose'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/35'
                            : item.badgeTone === 'amber'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                            : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        </header>

        {/* MAIN CONTENT — CHỌN MENU NÀO SHOW ĐÚNG CHỨC NĂNG ĐÓ (SIÊU GỌN GÀNG, KHÔNG DÀI LÊ THÊ) */}
        <main className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex-1 space-y-5">
          {/* ========================================================== */}
          {/* TAB 1: TỔNG QUAN (EXECUTIVE OVERVIEW) */}
          {/* ========================================================== */}
          {activeMenu === 'OVERVIEW' && (
            <div className="space-y-5">
              {/* 4 KPI COMMAND CARDS (Bấm vào từng thẻ nhảy ngay đến chuyên mục chi tiết) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                {/* KPI 1: ETF FLOW HÔM NAY */}
                <button
                  onClick={() => setActiveMenu('ETF_FLOWS')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-br from-[#0C1528] to-slate-950 border border-cyan-500/35 hover:border-cyan-400 transition-all cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" /> DÒNG TIỀN ETF HÔM NAY
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div
                    className={`text-2xl font-black font-mono ${
                      etfNet > 0 ? 'text-emerald-400' : etfNet < 0 ? 'text-rose-400' : 'text-slate-200'
                    }`}
                  >
                    {etfNet > 0 ? '+' : ''}
                    ${etfNet}M USD
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
                    <span className="text-emerald-400">Vào +${etfIn}M</span>
                    <span>•</span>
                    <span className="text-rose-400">Ra -${etfOut}M</span>
                  </div>
                </button>

                {/* KPI 2: CƠ HỘI MUA SPOT HÔM NAY */}
                <button
                  onClick={() => setActiveMenu('SPOT_TODAY')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-br from-emerald-950/30 to-slate-950 border border-emerald-500/35 hover:border-emerald-400 transition-all cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" /> TÍN HIỆU MUA / NÉ HÔM NAY
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-2xl font-black font-mono text-white">
                    <span className="text-emerald-400">{buyCount}</span>{' '}
                    <span className="text-sm font-normal text-slate-500">Mua</span>{' '}
                    <span className="text-slate-600">/</span>{' '}
                    <span className="text-rose-400">{avoidCount}</span>{' '}
                    <span className="text-sm font-normal text-slate-500">Né</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Top #1 hôm nay:{' '}
                    <strong className="text-emerald-300 font-mono">
                      {topBuys[0]?.symbol || 'BTC'} ({topBuys[0]?.spotScore || 90}đ)
                    </strong>
                  </div>
                </button>

                {/* KPI 3: TỶ LỆ CÁ MẬP GOM VS XẢ */}
                <button
                  onClick={() => setActiveMenu('WHALE_RADAR')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-br from-[#0A1324] to-slate-950 border border-slate-800 hover:border-cyan-500/50 transition-all cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <Waves className="w-4 h-4 text-cyan-400" /> ÁP LỰC CÁ MẬP TOÀN SÀN
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-2xl font-black font-mono text-emerald-400">
                    {aggregateFlow.outflowRatio}% Gom{' '}
                    <span className="text-sm text-rose-400">/ {aggregateFlow.inflowRatio}% Xả</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Net Flow:{' '}
                    <strong className={aggregateFlow.net >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {aggregateFlow.net >= 0 ? '+' : '-'}${Math.abs(aggregateFlow.net).toFixed(1)}M USD
                    </strong>
                  </div>
                </button>

                {/* KPI 4: TÂM LÝ THỊ TRƯỜNG FEAR & GREED */}
                <button
                  onClick={() => setActiveMenu('TOOLS')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-br from-indigo-950/30 to-slate-950 border border-indigo-500/35 hover:border-indigo-400 transition-all cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                      <Gauge className="w-4 h-4" /> TÂM LÝ FEAR & GREED
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-300 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-2xl font-black font-mono text-white flex items-baseline gap-2">
                    <span className="text-cyan-300">{sentimentData?.current?.value ?? 52}</span>
                    <span className="text-xs font-sans font-bold text-slate-300">
                      {sentimentData?.current?.classificationVi || 'Trung Lập'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    ⭐ {watchlist.length} coin đang theo dõi • Công cụ DCA
                  </div>
                </button>
              </div>

              {/* TOP 5 NÊN MUA HÔM NAY vs TOP 5 CẢNH BÁO NÉ (KÈM DỰ BÁO DÀI HẠN) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-gradient-to-b from-emerald-950/20 via-slate-900/60 to-slate-950 border border-emerald-500/30 p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between pb-3 border-b border-emerald-500/20">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-white">
                          TOP 5 NÊN MUA HÔM NAY
                        </h2>
                        <p className="text-[11px] text-emerald-400/80">
                          Bấm vào bất kỳ coin nào để mở dòng tiền Live 10s & dự báo
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveMenu('SPOT_TODAY')}
                      className="text-xs font-bold text-emerald-300 hover:text-emerald-200 flex items-center gap-0.5 cursor-pointer"
                    >
                      Xem tất cả <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {topBuys.slice(0, 5).map((coin, index) => (
                      <SpotCoinCard
                        key={coin.id}
                        coin={coin}
                        index={index}
                        variant="BUY"
                        flash={priceFlashMap[coin.symbol]}
                        isWatched={watchlist.includes(coin.symbol)}
                        onToggleWatch={handleToggleWatch}
                        onSelectToken={setSelectedToken}
                        onCompareCoin={handleCompareCoin}
                        formatUSD={formatUSD}
                        etfFlowMap={etfFlowMap}
                        showLongTermHint
                      />
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-b from-rose-950/20 via-slate-900/60 to-slate-950 border border-rose-500/30 p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between pb-3 border-b border-rose-500/20">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-rose-400" />
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-white">
                          TOP 5 CẢNH BÁO NÉ / RỦI RO XẢ
                        </h2>
                        <p className="text-[11px] text-rose-400/80">
                          Áp lực nạp sàn xả mạnh hoặc quá mua FOMO cần tránh đu đỉnh
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSpotSubFilter('AVOID_ONLY');
                        setActiveMenu('SPOT_TODAY');
                      }}
                      className="text-xs font-bold text-rose-300 hover:text-rose-200 flex items-center gap-0.5 cursor-pointer"
                    >
                      Xem tất cả <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {topAvoids.slice(0, 5).map((coin, index) => (
                      <SpotCoinCard
                        key={coin.id}
                        coin={coin}
                        index={index}
                        variant="AVOID"
                        flash={priceFlashMap[coin.symbol]}
                        isWatched={watchlist.includes(coin.symbol)}
                        onToggleWatch={handleToggleWatch}
                        onSelectToken={setSelectedToken}
                        onCompareCoin={handleCompareCoin}
                        formatUSD={formatUSD}
                        etfFlowMap={etfFlowMap}
                        showLongTermHint
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* QUICK ACCESS TO DÀI HẠN & ETF */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/35 to-slate-950 border border-cyan-500/30 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono font-bold text-cyan-300 flex items-center gap-1.5">
                      <Scale className="w-4 h-4" /> PHÂN TÍCH DÀI HẠN & SO SÁNH COIN
                    </div>
                    <p className="text-xs text-slate-300">
                      Xem dự báo sau này coin sẽ tăng hay giảm & so sánh đối đầu để biết chính xác nên mua đồng nào hơn.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveMenu('LONG_TERM')}
                    className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shrink-0 cursor-pointer transition-colors"
                  >
                    Mở So Sánh →
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/30 to-slate-950 border border-emerald-500/30 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono font-bold text-emerald-300 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" /> BÁO CÁO DÒNG TIỀN ETF MỸ HÔM NAY
                    </div>
                    <p className="text-xs text-slate-300">
                      Tổng vào +${etfIn}M • Tổng ra -${etfOut}M • Ròng{' '}
                      <strong className={etfNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {etfNet >= 0 ? '+' : ''}${etfNet}M
                      </strong>{' '}
                      (BlackRock, Fidelity, Grayscale...).
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveMenu('ETF_FLOWS')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0 cursor-pointer transition-colors"
                  >
                    Xem ETF →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 2: MUA HÔM NAY (SPOT BUYS & AVOIDS VỚI SUB-MENU CHỌN GÌ SHOW ĐÓ) */}
          {/* ========================================================== */}
          {activeMenu === 'SPOT_TODAY' && (
            <div className="space-y-4">
              {/* Sub-menu chọn lọc góc nhìn Spot hôm nay */}
              <div className="p-3 rounded-2xl bg-[#0A0F1D]/95 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-slate-400 mr-1">Chế độ xem:</span>
                  {([
                    { id: 'SPLIT', label: '⚖️ Song Song (Mua vs Né)' },
                    { id: 'BUY_ONLY', label: `🟢 Chỉ Nên Mua (${topBuys.length})` },
                    { id: 'AVOID_ONLY', label: `🔴 Chỉ Cảnh Báo Né (${topAvoids.length})` },
                    { id: 'GAINERS', label: '🚀 Tăng Mạnh 24H' },
                    { id: 'WATCHLIST', label: `⭐ Đang Theo Dõi (${watchedSpotCoins.length})` },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setSpotSubFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        spotSubFilter === tab.id
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <span className="text-[11px] font-mono text-slate-400">
                  Bấm vào đồng coin để xem dòng tiền vào/ra realtime 10s
                </span>
              </div>

              {spotSubFilter === 'SPLIT' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="rounded-2xl bg-gradient-to-b from-emerald-950/20 via-slate-900/60 to-slate-950 border border-emerald-500/30 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-emerald-500/20">
                      <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-emerald-400" />
                        TOP 12 SPOT NÊN MUA HÔM NAY
                      </h2>
                      <span className="text-[10.5px] font-mono font-bold text-emerald-300 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30">
                        XÁC SUẤT TĂNG CAO
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {topBuys.slice(0, 12).map((coin, idx) => (
                        <SpotCoinCard
                          key={coin.id}
                          coin={coin}
                          index={idx}
                          variant="BUY"
                          flash={priceFlashMap[coin.symbol]}
                          isWatched={watchlist.includes(coin.symbol)}
                          onToggleWatch={handleToggleWatch}
                          onSelectToken={setSelectedToken}
                          onCompareCoin={handleCompareCoin}
                          formatUSD={formatUSD}
                          etfFlowMap={etfFlowMap}
                          showLongTermHint
                        />
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-b from-rose-950/20 via-slate-900/60 to-slate-950 border border-rose-500/30 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-rose-500/20">
                      <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                        <ShieldAlert className="w-5 h-5 text-rose-400" />
                        TOP 12 CẢNH BÁO NÉ / XẢ MẠNH
                      </h2>
                      <span className="text-[10.5px] font-mono font-bold text-rose-300 px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30">
                        TRÁNH ĐU ĐỈNH
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {topAvoids.slice(0, 12).map((coin, idx) => (
                        <SpotCoinCard
                          key={coin.id}
                          coin={coin}
                          index={idx}
                          variant="AVOID"
                          flash={priceFlashMap[coin.symbol]}
                          isWatched={watchlist.includes(coin.symbol)}
                          onToggleWatch={handleToggleWatch}
                          onSelectToken={setSelectedToken}
                          onCompareCoin={handleCompareCoin}
                          formatUSD={formatUSD}
                          etfFlowMap={etfFlowMap}
                          showLongTermHint
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {spotSubFilter === 'BUY_ONLY' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topBuys.slice(0, 24).map((coin, idx) => (
                    <SpotCoinCard
                      key={coin.id}
                      coin={coin}
                      index={idx}
                      variant="BUY"
                      flash={priceFlashMap[coin.symbol]}
                      isWatched={watchlist.includes(coin.symbol)}
                      onToggleWatch={handleToggleWatch}
                      onSelectToken={setSelectedToken}
                      onCompareCoin={handleCompareCoin}
                      formatUSD={formatUSD}
                      etfFlowMap={etfFlowMap}
                      showLongTermHint
                    />
                  ))}
                </div>
              )}

              {spotSubFilter === 'AVOID_ONLY' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topAvoids.slice(0, 24).map((coin, idx) => (
                    <SpotCoinCard
                      key={coin.id}
                      coin={coin}
                      index={idx}
                      variant="AVOID"
                      flash={priceFlashMap[coin.symbol]}
                      isWatched={watchlist.includes(coin.symbol)}
                      onToggleWatch={handleToggleWatch}
                      onSelectToken={setSelectedToken}
                      onCompareCoin={handleCompareCoin}
                      formatUSD={formatUSD}
                      etfFlowMap={etfFlowMap}
                      showLongTermHint
                    />
                  ))}
                </div>
              )}

              {spotSubFilter === 'GAINERS' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topGainers24h.map((coin, idx) => (
                    <SpotCoinCard
                      key={coin.id}
                      coin={coin}
                      index={idx}
                      variant={coin.status === 'BUY_SPOT' ? 'BUY' : 'AVOID'}
                      flash={priceFlashMap[coin.symbol]}
                      isWatched={watchlist.includes(coin.symbol)}
                      onToggleWatch={handleToggleWatch}
                      onSelectToken={setSelectedToken}
                      onCompareCoin={handleCompareCoin}
                      formatUSD={formatUSD}
                      etfFlowMap={etfFlowMap}
                      showLongTermHint
                    />
                  ))}
                </div>
              )}

              {spotSubFilter === 'WATCHLIST' && (
                watchedSpotCoins.length === 0 ? (
                  <div className="py-12 text-center rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-400 text-sm">
                    Chưa có đồng coin nào trong Watchlist. Hãy bấm ⭐ để theo dõi coin yêu thích.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {watchedSpotCoins.map((coin, idx) => (
                      <SpotCoinCard
                        key={coin.id}
                        coin={coin}
                        index={idx}
                        variant={coin.status === 'BUY_SPOT' ? 'BUY' : 'AVOID'}
                        flash={priceFlashMap[coin.symbol]}
                        isWatched={true}
                        onToggleWatch={handleToggleWatch}
                        onSelectToken={setSelectedToken}
                        onCompareCoin={handleCompareCoin}
                        formatUSD={formatUSD}
                        etfFlowMap={etfFlowMap}
                        showLongTermHint
                      />
                    ))}
                  </div>
                )
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 3: ĐẦU TƯ DÀI HẠN & SO SÁNH (SAU NÀY SẼ TĂNG HAY GIẢM? NÊN MUA CÁI NÀO HƠN?) */}
          {/* ========================================================== */}
          {activeMenu === 'LONG_TERM' && (
            <TopMacroBuyRadar
              tokens={tokens}
              onSelectToken={setSelectedToken}
              onSelectSymbol={handleSelectTokenSymbol}
              formatUSD={formatUSD}
              externalEtfFlowMap={etfFlowMap}
              compareSymbols={compareSymbols}
              onChangeCompareSymbols={setCompareSymbols}
              watchlist={watchlist}
              onToggleWatch={handleToggleWatch}
            />
          )}

          {/* ========================================================== */}
          {/* TAB 4: DÒNG TIỀN ETF MỸ HÔM NAY (TỔNG VÀO / TỔNG RA / NET CHÍNH XÁC) */}
          {/* ========================================================== */}
          {activeMenu === 'ETF_FLOWS' && (
            <EtfFlowTracker
              externalData={etfData}
              onDataLoaded={setEtfData}
              onSelectToken={handleSelectTokenSymbol}
            />
          )}

          {/* ========================================================== */}
          {/* TAB 5: CÁ MẬP ON-CHAIN RADAR (NẠP SÀN VS RÚT VÍ TOP 100) */}
          {/* ========================================================== */}
          {activeMenu === 'WHALE_RADAR' && (
            <WhaleFlowRadar
              tokens={tokenFlowList}
              onSelectToken={handleSelectTokenSymbol}
              lastUpdated={lastUpdated}
              onRefresh={refreshPrices}
              loading={multiLoading}
              showEtfTracker={false}
            />
          )}

          {/* ========================================================== */}
          {/* TAB 6: BẢNG GIÁ ĐA SÀN TOP 100 (SCREENER) */}
          {/* ========================================================== */}
          {activeMenu === 'SCREENER' && (
            <div className="space-y-4">
              <MarketFilters
                selectedExchange={selectedExchange}
                setSelectedExchange={setSelectedExchange}
                selectedSignal={selectedSignal}
                setSelectedSignal={setSelectedSignal}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                sortBy={sortBy}
                setSortBy={setSortBy}
                sortDirection={sortDirection}
                setSortDirection={setSortDirection}
                tableScope={tableScope}
                setTableScope={setTableScope}
                totalCount={tokens.length}
                filteredCount={filteredTokens.length}
                buyCount={buyCount}
                avoidCount={avoidCount}
                highSpreadCount={highSpreadCount}
              />

              <CoinTable
                tokens={paginatedTokens}
                selectedExchange={selectedExchange}
                priceFlashMap={priceFlashMap}
                onSelectToken={setSelectedToken}
                formatUSD={formatUSD}
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={filteredTokens.length}
                tableScope={tableScope}
              />
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 7: WATCHLIST, TÂM LÝ THỊ TRƯỜNG & MÁY TÍNH DCA */}
          {/* ========================================================== */}
          {activeMenu === 'TOOLS' && (
            <WatchlistAndTools
              tokens={tokens}
              watchlist={watchlist}
              onToggleWatch={handleToggleWatch}
              onSelectToken={setSelectedToken}
              etfFlowMap={etfFlowMap}
              sentiment={sentimentData}
            />
          )}
        </main>

        {/* MODAL CHI TIẾT COIN — REALTIME DÒNG TIỀN RA VÀO MỖI 10S + DỰ BÁO DÀI HẠN + CAP AUDIT */}
        <CoinDetailRealtimeModal
          token={selectedToken}
          onClose={() => setSelectedToken(null)}
          etfFlowMap={etfFlowMap}
          isWatched={selectedToken ? watchlist.includes(selectedToken.symbol.toUpperCase()) : false}
          onToggleWatch={handleToggleWatch}
          onCompareCoin={handleCompareCoin}
        />

        {/* FOOTER */}
        <footer className="border-t border-slate-800/80 bg-[#070A12] py-4 px-4 text-center text-xs text-slate-500">
          <div className="w-full max-w-[1680px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>WhalePulse Pro Radar v3.0 • ETF Realtime • Orderflow 10s • Dự Báo Dài Hạn</span>
            </div>
            <p className="text-slate-600">
              *Thông tin phân tích dữ liệu thị trường mang tính chất tham khảo, không phải lời khuyên đầu tư tài chính.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
