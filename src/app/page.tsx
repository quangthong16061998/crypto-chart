"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Search,
  Activity,
  X,
  RefreshCw,
  LayoutDashboard,
  Crosshair,
  Sparkles,
  Building2,
  Waves,
  Table2,
  Calculator,
  Scale,
  Gauge,
  ChevronRight,
  BarChart3,
  ShieldCheck,
  Flame,
  Coins,
} from 'lucide-react';
import { useMultiExchangePrices } from '@/hooks/useMultiExchangePrices';
import { WhaleFlowRadar, TokenFlow } from '@/components/WhaleFlowRadar';
import { TOP_300_COINS, computeWhaleSharkSplit, RankTier } from '@/config/top300Coins';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import {
  MarketFilters,
  ExchangeFilter,
  SignalFilter,
  SortOption,
  RankBandFilter,
} from '@/components/dashboard/MarketFilters';
import { CoinTable } from '@/components/dashboard/CoinTable';
import { getCapTierAudit, CapTier, CapTierFilter } from '@/lib/capTierEngine';
import { CapBadge } from '@/components/dashboard/CapBadge';
import { LiveWhaleFlipAlert, WhaleAlertItem } from '@/components/dashboard/LiveWhaleFlipAlert';
import TopMacroBuyRadar from '@/components/dashboard/TopMacroBuyRadar';
import { EtfFlowTracker, EtfFlowApiResponse } from '@/components/dashboard/EtfFlowTracker';
import { CoinDetailRealtimeModal, ModalTab } from '@/components/dashboard/CoinDetailRealtimeModal';
import { WatchlistAndTools, SentimentPayload } from '@/components/dashboard/WatchlistAndTools';
import { CoinDailyFlowChart } from '@/components/dashboard/CoinDailyFlowChart';
import { Top10BuyStandouts } from '@/components/dashboard/Top10BuyStandouts';
import { WhatToTradeNow } from '@/components/dashboard/WhatToTradeNow';
import { HeaderThemeToggle } from '@/components/ThemeProvider';
import { TokenIcon, TokenItem } from '@/components/TokenIcon';

type MainMenuTab =
  | 'OVERVIEW'
  | 'TRADE_NOW'
  | 'FLOW_CHART'
  | 'ETF_FLOWS'
  | 'WHALE_RADAR'
  | 'SCREENER'
  | 'LONG_TERM'
  | 'TOOLS';

const WATCHLIST_STORAGE_KEY = 'whalepulse_watchlist_v1';

export default function App() {
  const [activeMenu, setActiveMenu] = useState<MainMenuTab>('OVERVIEW');
  const [chartSymbol, setChartSymbol] = useState<string>('BTC');

  const [tokens, setTokens] = useState<TokenItem[]>(TOP_300_COINS);
  const [selectedExchange, setSelectedExchange] = useState<ExchangeFilter>('ALL');
  const [selectedSignal, setSelectedSignal] = useState<SignalFilter>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedCapTier, setSelectedCapTier] = useState<CapTierFilter>('ALL');
  const [selectedRankBand, setSelectedRankBand] = useState<RankBandFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [headerSearch, setHeaderSearch] = useState('');
  const [headerSearchFocused, setHeaderSearchFocused] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>('MARKET_CAP');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [tableScope, setTableScope] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedToken, setSelectedToken] = useState<TokenItem | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<ModalTab>('REALTIME_10S');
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

  // Phím tắt Ctrl+K để tìm nhanh bất kỳ đồng coin nào trong Top 300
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

  // Tải ETF Flows & Fear & Greed Sentiment dùng chung cho toàn app
  useEffect(() => {
    let active = true;
    const loadMacroFeeds = async () => {
      try {
        const [etfRes, sentRes] = await Promise.allSettled([
          fetch('/api/etf-flows?period=day', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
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

  // Đồng bộ giá live 5 sàn + tính động Market Cap & tách Cá Voi / Cá Mập cho toàn bộ Top 300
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

        const capAudit = getCapTierAudit({
          symbol: token.symbol,
          basePrice: nextPrice,
          globalAvgPrice: nextPrice,
        });

        const split = computeWhaleSharkSplit({
          symbol: token.symbol,
          inflowM: liveInflow,
          outflowM: liveOutflow,
          marketCapUSD: capAudit.marketCapUSD,
          priceChange24h: chg,
          coinbasePremiumPct: p.coinbasePremiumPct,
          rank: token.marketCapRank ?? 100,
        });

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
          marketCapUSD: capAudit.marketCapUSD,
          ...split,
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

  // Top 100 slice dùng cho thống kê lõi và Long-Term Radar
  const top100Tokens = useMemo(
    () => tokens.filter((t) => (t.marketCapRank ?? 999) <= 100),
    [tokens]
  );

  // Live Flip Alerts từ dữ liệu realtime thực tế
  const liveWhaleAlerts: WhaleAlertItem[] = useMemo(() => {
    const alerts: WhaleAlertItem[] = [];
    let idCounter = 1;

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
            : `US Spot ETF $${etf.symbol} rút ròng -$${Math.abs(etf.netFlowMillions)}M — Theo dõi phản ứng giá tại ${formatCryptoPrice(etf.binancePrice || 0)}`,
        });
      }
    }

    const sortedBuy = [...top100Tokens]
      .filter((t) => t.netWhaleFlow > 0)
      .sort((a, b) => b.netWhaleFlow - a.netWhaleFlow)
      .slice(0, 3);

    for (const c of sortedBuy) {
      alerts.push({
        id: idCounter++,
        type: 'OUTFLOW',
        coin: c.symbol,
        time: 'Live 5 sàn',
        text: `$${c.symbol} Cá Voi (+$${c.megaWhaleNetUSD ?? 0}M) & Cá Mập (+$${c.sharkNetUSD ?? 0}M) gom ròng +$${c.netWhaleFlow}M • Giá ${formatCryptoPrice(c.globalAvgPrice || c.basePrice)} (${c.priceChange24h >= 0 ? '+' : ''}${c.priceChange24h}%)`,
      });
    }

    const sortedSell = [...top100Tokens]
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
  }, [top100Tokens, etfData]);

  // Đếm chính xác số coin thuộc 6 nhóm Cap Tier (Mega, Large, Mid, Small, Micro, Super Low)
  const capTierCounts = useMemo(() => {
    const counts: Record<CapTier, number> = {
      MEGA_CAP: 0,
      LARGE_CAP: 0,
      MID_CAP: 0,
      SMALL_CAP: 0,
      MICRO_CAP: 0,
      SUPER_LOW_CAP: 0,
    };
    for (const t of tokens) {
      const audit = getCapTierAudit({
        symbol: t.symbol,
        basePrice: t.globalAvgPrice || t.basePrice,
        marketCapUSD: t.marketCapUSD,
      });
      counts[audit.tier]++;
    }
    return counts;
  }, [tokens]);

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

  // Screener filtered tokens (hỗ trợ lọc Cap Tier chuẩn 6 nhóm + Rank Top 100/200/300)
  const filteredTokens = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return tokens
      .filter((t) => {
        const matchSearch =
          t.name.toLowerCase().includes(q) ||
          t.symbol.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q);
        if (!matchSearch) return false;

        if (selectedRankBand !== 'ALL' && t.rankTier !== selectedRankBand) return false;

        if (selectedCapTier !== 'ALL') {
          const audit = getCapTierAudit({
            symbol: t.symbol,
            basePrice: t.globalAvgPrice || t.basePrice,
            marketCapUSD: t.marketCapUSD,
          });
          if (audit.tier !== selectedCapTier) return false;
        }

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
        if (sortBy === 'MARKET_CAP') {
          const capA = a.marketCapUSD ?? getCapTierAudit({ symbol: a.symbol, basePrice: a.basePrice }).marketCapUSD;
          const capB = b.marketCapUSD ?? getCapTierAudit({ symbol: b.symbol, basePrice: b.basePrice }).marketCapUSD;
          diff = capB - capA;
        } else if (sortBy === 'SPOT_SCORE') diff = b.spotScore - a.spotScore;
        else if (sortBy === 'NET_FLOW') diff = b.netWhaleFlow - a.netWhaleFlow;
        else if (sortBy === 'PRICE_CHANGE') diff = b.priceChange24h - a.priceChange24h;
        else if (sortBy === 'SPREAD') diff = (b.spreadPct ?? 0.12) - (a.spreadPct ?? 0.12);
        return sortDirection === 'desc' ? diff : -diff;
      });
  }, [
    tokens,
    selectedRankBand,
    selectedCapTier,
    selectedSignal,
    selectedCategory,
    searchQuery,
    sortBy,
    sortDirection,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTokens.length / tableScope));
  const paginatedTokens = useMemo(() => {
    const start = (currentPage - 1) * tableScope;
    return filteredTokens.slice(start, start + tableScope);
  }, [filteredTokens, currentPage, tableScope]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedRankBand, selectedCapTier, selectedSignal, selectedExchange, selectedCategory, searchQuery, tableScope]);

  // Header global quick search matches (quét toàn bộ Top 300)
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

  // Dữ liệu truyền vào Radar Cá Voi & Cá Mập (toàn bộ Top 300)
  const tokenFlowList: TokenFlow[] = useMemo(() => {
    return tokens.map((t, idx) => {
      const capAudit = getCapTierAudit({
        symbol: t.symbol,
        basePrice: t.globalAvgPrice || t.basePrice,
        marketCapUSD: t.marketCapUSD,
      });
      const rank = t.marketCapRank ?? idx + 1;
      const rankTier: RankTier = t.rankTier ?? (rank <= 100 ? 'TOP_100' : rank <= 200 ? 'TOP_200' : 'TOP_300');
      const split =
        t.megaWhaleOutflowUSD !== undefined
          ? {
              megaWhaleInflowUSD: t.megaWhaleInflowUSD ?? 0,
              megaWhaleOutflowUSD: t.megaWhaleOutflowUSD ?? 0,
              sharkInflowUSD: t.sharkInflowUSD ?? 0,
              sharkOutflowUSD: t.sharkOutflowUSD ?? 0,
              whaleSharkConsensus: t.whaleSharkConsensus ?? 'BOTH_BUY',
            }
          : computeWhaleSharkSplit({
              symbol: t.symbol,
              inflowM: t.whaleInflowUSD,
              outflowM: t.whaleOutflowUSD,
              marketCapUSD: capAudit.marketCapUSD,
              priceChange24h: t.priceChange24h,
              coinbasePremiumPct: t.coinbasePremiumPct,
              rank,
            });

      return {
        symbol: t.symbol,
        name: t.name,
        inflowUsd: t.whaleInflowUSD * 1_000_000,
        outflowUsd: t.whaleOutflowUSD * 1_000_000,
        megaWhaleInflowUsd: split.megaWhaleInflowUSD * 1_000_000,
        megaWhaleOutflowUsd: split.megaWhaleOutflowUSD * 1_000_000,
        sharkInflowUsd: split.sharkInflowUSD * 1_000_000,
        sharkOutflowUsd: split.sharkOutflowUSD * 1_000_000,
        whaleSharkConsensus: split.whaleSharkConsensus,
        marketCapRank: rank,
        rankTier,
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
    let totalWhaleNet = 0;
    let totalSharkNet = 0;
    for (let i = 0; i < top100Tokens.length; i++) {
      const t = top100Tokens[i];
      totalInflow += t.whaleInflowUSD;
      totalOutflow += t.whaleOutflowUSD;
      totalWhaleNet += t.megaWhaleNetUSD ?? 0;
      totalSharkNet += t.sharkNetUSD ?? 0;
    }
    const net = totalOutflow - totalInflow;
    const totalVol = totalInflow + totalOutflow || 1;
    const outflowRatio = Math.round((totalOutflow / totalVol) * 100);
    const inflowRatio = 100 - outflowRatio;
    return { totalInflow, totalOutflow, net, outflowRatio, inflowRatio, totalWhaleNet, totalSharkNet };
  }, [top100Tokens]);

  const formatUSD = useCallback((val: number) => formatCryptoPrice(val), []);

  const handleOpenTokenModal = useCallback((token: TokenItem, tab: ModalTab = 'REALTIME_10S') => {
    setModalInitialTab(tab);
    setSelectedToken(token);
  }, []);

  const handleSelectTokenSymbol = useCallback((symbol: string) => {
    const found = tokensRef.current.find((t) => t.symbol.toUpperCase() === symbol.toUpperCase());
    if (found) {
      setModalInitialTab('REALTIME_10S');
      setSelectedToken(found);
    }
  }, []);

  const handleOpenDailyChart = useCallback((symbol: string) => {
    setChartSymbol(symbol.toUpperCase());
    setActiveMenu('FLOW_CHART');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleCompareCoin = useCallback((symbol: string) => {
    const upper = symbol.toUpperCase();
    setCompareSymbols((prev) => {
      if (prev.includes(upper)) return prev;
      return [upper, ...prev.slice(0, 2)];
    });
    setActiveMenu('LONG_TERM');
  }, []);

  const etfNet = etfData?.summary?.totalNetInflowMillions ?? 0;
  const etfIn =
    (etfData?.summary?.fundGrossInflowMillions ?? 0) > (etfData?.summary?.totalInflowMillions ?? 0)
      ? etfData!.summary.fundGrossInflowMillions!
      : etfData?.summary?.totalInflowMillions ?? 0;
  const etfOut =
    (etfData?.summary?.fundGrossOutflowMillions ?? 0) > (etfData?.summary?.totalOutflowMillions ?? 0)
      ? etfData!.summary.fundGrossOutflowMillions!
      : etfData?.summary?.totalOutflowMillions ?? 0;

  // Cấu hình thanh Menu Điều Hướng chính — Đầy đủ, gọn gàng, chữ sắc nét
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
      id: 'TRADE_NOW',
      label: 'Nên Đánh Gì Hiện Tại',
      shortLabel: 'Nên Đánh Gì',
      icon: <Crosshair className="w-4 h-4" />,
      badge: 'TOP 100',
      badgeTone: 'emerald',
    },
    {
      id: 'FLOW_CHART',
      label: 'Biểu Đồ Dòng Tiền',
      shortLabel: 'Biểu Đồ',
      icon: <BarChart3 className="w-4 h-4" />,
      badge: '🐋🦈',
      badgeTone: 'cyan',
    },
    {
      id: 'ETF_FLOWS',
      label: 'Dòng Tiền ETF',
      shortLabel: 'ETF Mỹ',
      icon: <Building2 className="w-4 h-4" />,
      badge: etfData?.summary
        ? `${etfNet >= 0 ? '+' : ''}${etfNet}M`
        : 'LIVE',
      badgeTone: etfNet >= 0 ? 'emerald' : 'rose',
    },
    {
      id: 'WHALE_RADAR',
      label: 'Cá Voi & Cá Mập',
      shortLabel: 'Voi & Mập',
      icon: <Waves className="w-4 h-4" />,
      badge: '300',
      badgeTone: 'amber',
    },
    {
      id: 'SCREENER',
      label: 'Bảng Top 300 & Cap',
      shortLabel: 'Cap & Top 300',
      icon: <Table2 className="w-4 h-4" />,
      badge: '6 CAP',
      badgeTone: 'cyan',
    },
    {
      id: 'LONG_TERM',
      label: 'Dài Hạn & So Sánh',
      shortLabel: 'Dài Hạn',
      icon: <Sparkles className="w-4 h-4" />,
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

  return (
    <div className="min-h-screen bg-[#070A12] text-slate-100 font-sans antialiased selection:bg-cyan-500/30 selection:text-cyan-200 transition-colors duration-300">
      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden gpu-layer">
        <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] bg-cyan-600/10 rounded-full blur-[110px]" />
        <div className="absolute top-1/3 -right-40 w-[460px] h-[460px] bg-emerald-600/10 rounded-full blur-[110px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-20" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* STICKY HEADER + NIGHT/LIGHT TOGGLE + NAVIGATION MENU */}
        <header className="border-b border-slate-800/90 bg-[#090D18]/94 backdrop-blur-xl sticky top-0 z-40 transition-colors duration-300">
          {/* Live Dynamic Whale & ETF Flip Banner */}
          <LiveWhaleFlipAlert
            alerts={liveWhaleAlerts}
            onRefreshPrices={refreshPrices}
            multiLoading={multiLoading}
            autoLiveFeed={autoLiveFeed}
            setAutoLiveFeed={setAutoLiveFeed}
            onSelectToken={handleSelectTokenSymbol}
          />

          {/* Brand + Global Search + Status Pills + NIGHT/LIGHT SWITCH */}
          <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
            {/* Logo & Crisp Brand Typography */}
            <button
              onClick={() => setActiveMenu('OVERVIEW')}
              className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 via-emerald-500 to-indigo-600 p-[1.5px] shadow-lg shadow-cyan-500/20">
                <div className="w-full h-full bg-[#0B0F1D] rounded-[10px] flex items-center justify-center">
                  <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base sm:text-xl font-black tracking-tight text-white leading-none">
                    WHALEPULSE{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400">
                      PRO
                    </span>
                  </span>
                  <span className="hidden sm:inline-block bg-cyan-500/15 text-cyan-300 text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full border border-cyan-500/35">
                    v4.0
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-medium hidden md:block mt-0.5 tracking-tight">
                  Nên Đánh Gì Top 100 • ETF Ngày/Tuần/Tháng • Cá Voi &amp; Cá Mập Top 300
                </p>
              </div>
            </button>

            {/* Global Quick Coin Search (Ctrl+K) */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={headerSearch}
                onFocus={() => setHeaderSearchFocused(true)}
                onBlur={() => setTimeout(() => setHeaderSearchFocused(false), 180)}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Tìm nhanh trong 300 coin (BTC, SOL, SUI, XPL)..."
                className="w-full bg-slate-950/90 border border-slate-800 focus:border-cyan-400 rounded-xl pl-10 pr-14 py-2 text-xs sm:text-[13px] font-medium text-white placeholder-slate-500 focus:outline-none transition-colors"
              />
              {headerSearch ? (
                <button
                  onClick={() => setHeaderSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400">
                  Ctrl+K
                </span>
              )}

              {/* Quick Search Dropdown */}
              {headerSearchFocused && quickSearchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[#0B1120] border border-cyan-500/40 shadow-2xl overflow-hidden z-50 divide-y divide-slate-800/70">
                  {quickSearchResults.map((coin) => (
                    <div
                      key={coin.id}
                      onMouseDown={() => {
                        handleOpenTokenModal(coin, 'REALTIME_10S');
                        setHeaderSearch('');
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-slate-800/70 transition-colors text-left cursor-pointer gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TokenIcon symbol={coin.symbol} className="w-6 h-6" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                            <span>{coin.name}</span>
                            <span className="text-slate-400 font-mono">({coin.symbol})</span>
                            <CapBadge symbol={coin.symbol} basePrice={coin.globalAvgPrice || coin.basePrice} />
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Rank #{coin.marketCapRank} • {coin.category} • {coin.status === 'BUY_SPOT' ? '🟢 Nên Mua' : '🔴 Nên Né'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right font-mono">
                          <div className="text-xs font-bold text-white">
                            {formatUSD(coin.globalAvgPrice || coin.basePrice)}
                          </div>
                        </div>
                        <button
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleOpenDailyChart(coin.symbol);
                            setHeaderSearch('');
                          }}
                          className="px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold hover:bg-cyan-500 hover:text-slate-950 cursor-pointer"
                        >
                          Biểu đồ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Controls: Live Pills + NIGHT / LIGHT SWITCH (luôn hiện rõ ràng!) */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden xl:flex items-center gap-2 text-xs font-mono">
                <button
                  onClick={() => setActiveMenu('TOOLS')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer transition-colors"
                  title="Chỉ số Fear & Greed thị trường"
                >
                  <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="font-semibold">F&amp;G:</span>
                  <strong className="text-cyan-300">{sentimentData?.current?.value ?? 52}</strong>
                </button>

                <button
                  onClick={() => setActiveMenu('WHALE_RADAR')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 cursor-pointer transition-colors"
                  title="Tỷ lệ Cá Voi & Cá Mập Top 100 Gom vs Xả"
                >
                  <span className="text-emerald-400 font-extrabold">↑ {aggregateFlow.outflowRatio}% Gom</span>
                  <span className="text-slate-600">|</span>
                  <span className="text-rose-400 font-extrabold">↓ {aggregateFlow.inflowRatio}% Xả</span>
                </button>

                <button
                  onClick={refreshPrices}
                  disabled={multiLoading}
                  className="p-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 cursor-pointer disabled:opacity-50 transition-colors"
                  title="Làm mới giá 5 sàn ngay lập tức"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${multiLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {/* UI BẬT TẮT NIGHT / LIGHT MODE CAO CẤP TRÊN HEADER */}
              <HeaderThemeToggle />
            </div>
          </div>

          {/* CLEAN NAVIGATION MENU BAR */}
          <nav
            aria-label="Menu chức năng chính"
            className="border-t border-slate-800/70 bg-[#070B14]/90 transition-colors duration-300"
          >
            <div className="w-full max-w-[1680px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {navMenuItems.map((item) => {
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveMenu(item.id)}
                    className={`relative px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-[12.5px] font-extrabold tracking-tight flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-gradient-to-r from-cyan-500/20 via-teal-500/15 to-emerald-500/20 text-cyan-200 border-cyan-400/60 shadow-[0_0_16px_rgba(0,240,255,0.16)]'
                        : 'bg-slate-900/50 text-slate-300 border-transparent hover:bg-slate-900 hover:text-white hover:border-slate-800'
                    }`}
                  >
                    <span className={isActive ? 'text-cyan-300' : 'text-slate-400'}>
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

        {/* MAIN CONTENT */}
        <main className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex-1 space-y-5">
          {/* ========================================================== */}
          {/* TAB 1: TỔNG QUAN (EXECUTIVE OVERVIEW + TOP 10 NÊN MUA CAO NHẤT) */}
          {/* ========================================================== */}
          {activeMenu === 'OVERVIEW' && (
            <div className="space-y-5">
              {/* HERO BANNER NỔI BẬT DẪN THẲNG VÀO CHỨC NĂNG LỚN NHẤT: NÊN ĐÁNH GÌ HIỆN TẠI */}
              <div className="rounded-3xl bg-gradient-to-r from-emerald-950/45 via-[#0B162C] to-cyan-950/40 border border-cyan-400/40 p-4 sm:p-5 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/45 text-[10.5px] font-mono font-black inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" /> CHỨC NĂNG TRUNG TÂM MỚI
                    </span>
                    <span className="text-[11px] font-mono text-cyan-300 font-bold">
                      Tập trung Top 100 đồng coin mạnh nhất
                    </span>
                  </div>
                  <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
                    Nên Đánh Gì Hiện Tại? — Bảng Lệnh, Điểm Vào/Ra &amp; Bản Đồ Dòng Tiền Top 100
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
                    Tổng hợp trực tiếp Dòng Tiền ETF Mỹ, Cá Voi (≥$1M), Cá Mập ($100K–$1M) và xu hướng từng hệ để chỉ rõ nên đánh Long/Spot đồng nào, vào vùng giá nào và nên né mã nào ngay lúc này.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <button
                    onClick={() => setActiveMenu('TRADE_NOW')}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer transition-all"
                  >
                    <Crosshair className="w-4 h-4" />
                    <span>Mở Nên Đánh Gì Hiện Tại</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleOpenDailyChart('BTC')}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Biểu Đồ Cá Voi/Mập</span>
                  </button>
                </div>
              </div>

              {/* 4 KPI COMMAND CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                {/* KPI 1: ETF FLOW */}
                <button
                  onClick={() => setActiveMenu('ETF_FLOWS')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-br from-[#0C1528] to-slate-950 border border-cyan-500/35 hover:border-cyan-400 transition-all cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" /> DÒNG TIỀN ETF (NGÀY/TUẦN/THÁNG)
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

                {/* KPI 2: CÁ VOI & CÁ MẬP TOP 100/200/300 */}
                <button
                  onClick={() => setActiveMenu('WHALE_RADAR')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-br from-[#0A1324] to-slate-950 border border-indigo-500/35 hover:border-indigo-400 transition-all cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                      <Waves className="w-4 h-4" /> CÁ VOI &amp; CÁ MẬP TOP 300
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-300 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-2xl font-black font-mono text-emerald-400">
                    {aggregateFlow.outflowRatio}% Gom{' '}
                    <span className="text-sm text-rose-400">/ {aggregateFlow.inflowRatio}% Xả</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Voi:{' '}
                    <strong className={aggregateFlow.totalWhaleNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {aggregateFlow.totalWhaleNet >= 0 ? '+' : ''}${aggregateFlow.totalWhaleNet.toFixed(0)}M
                    </strong>{' '}
                    • Mập:{' '}
                    <strong className={aggregateFlow.totalSharkNet >= 0 ? 'text-cyan-300' : 'text-rose-400'}>
                      {aggregateFlow.totalSharkNet >= 0 ? '+' : ''}${aggregateFlow.totalSharkNet.toFixed(0)}M
                    </strong>
                  </div>
                </button>

                {/* KPI 3: PHÂN LOẠI 6 NHÓM CAP */}
                <button
                  onClick={() => setActiveMenu('SCREENER')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-br from-emerald-950/30 to-slate-950 border border-emerald-500/35 hover:border-emerald-400 transition-all cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                      <Coins className="w-4 h-4" /> PHÂN LOẠI 6 NHÓM VỐN HÓA
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-2xl font-black font-mono text-white">
                    {tokens.length}{' '}
                    <span className="text-sm font-normal text-slate-400">coin đã kiểm định</span>
                  </div>
                  <div className="text-[10.5px] font-mono text-slate-400 truncate">
                    Mega {capTierCounts.MEGA_CAP} • Large {capTierCounts.LARGE_CAP} • Mid {capTierCounts.MID_CAP} • SuperLow {capTierCounts.SUPER_LOW_CAP}
                  </div>
                </button>

                {/* KPI 4: TÂM LÝ THỊ TRƯỜNG */}
                <button
                  onClick={() => setActiveMenu('TOOLS')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-br from-amber-950/25 to-slate-950 border border-amber-500/35 hover:border-amber-400 transition-all cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-amber-300 flex items-center gap-1.5">
                      <Gauge className="w-4 h-4" /> TÂM LÝ FEAR &amp; GREED
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-2xl font-black font-mono text-white flex items-baseline gap-2">
                    <span className="text-cyan-300">{sentimentData?.current?.value ?? 52}</span>
                    <span className="text-xs font-sans font-bold text-slate-300">
                      {sentimentData?.current?.classificationVi || 'Trung Lập'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    ⭐ {watchlist.length} coin Watchlist • Máy tính DCA Spot
                  </div>
                </button>
              </div>

              {/* TOP 10 COIN NỔI BẬT CÓ TỈ LỆ NÊN MUA CAO NHẤT */}
              <Top10BuyStandouts
                tokens={tokens}
                etfFlowMap={etfFlowMap}
                watchlist={watchlist}
                onToggleWatch={handleToggleWatch}
                onSelectToken={(c) => handleOpenTokenModal(c, 'REALTIME_10S')}
                onOpenDailyChart={handleOpenDailyChart}
                onOpenTradeNow={() => setActiveMenu('TRADE_NOW')}
                priceFlashMap={priceFlashMap}
              />

              {/* QUICK ACCESS TO BIỂU ĐỒ DÒNG TIỀN & ETF NGÀY/TUẦN/THÁNG */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/35 to-slate-950 border border-cyan-500/30 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono font-bold text-cyan-300 flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4" /> BIỂU ĐỒ DÒNG TIỀN TỪNG COIN (VÀO XANH / RA ĐỎ)
                    </div>
                    <p className="text-xs text-slate-300">
                      Xem trực quan dòng tiền theo từng ngày với biểu tượng Cá Voi &amp; Cá Mập gắn ngay trên nến biểu đồ cho toàn bộ 300 đồng coin.
                    </p>
                  </div>
                  <button
                    onClick={() => handleOpenDailyChart('BTC')}
                    className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shrink-0 cursor-pointer transition-colors"
                  >
                    Mở Biểu Đồ →
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/30 to-slate-950 border border-emerald-500/30 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono font-bold text-emerald-300 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" /> TRA CỨU DÒNG TIỀN ETF THEO NGÀY / TUẦN / THÁNG
                    </div>
                    <p className="text-xs text-slate-300">
                      Chọn chính xác ngày, tuần hoặc tháng để đối soát dòng vốn BlackRock, Fidelity, Grayscale cùng biểu đồ tương tác.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveMenu('ETF_FLOWS')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0 cursor-pointer transition-colors"
                  >
                    Tra Cứu ETF →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 2: CHỨC NĂNG LỚN NHẤT — NÊN ĐÁNH GÌ HIỆN TẠI (TOP 100 MẠNH NHẤT) */}
          {/* ========================================================== */}
          {activeMenu === 'TRADE_NOW' && (
            <WhatToTradeNow
              tokens={tokens}
              etfFlowMap={etfFlowMap}
              etfTotalNetM={etfNet}
              fearGreedValue={sentimentData?.current?.value ?? 52}
              watchlist={watchlist}
              onToggleWatch={handleToggleWatch}
              onSelectToken={(c) => handleOpenTokenModal(c, 'REALTIME_10S')}
              onOpenDailyChart={handleOpenDailyChart}
              onCompareCoin={handleCompareCoin}
              priceFlashMap={priceFlashMap}
            />
          )}

          {/* ========================================================== */}
          {/* TAB 3: BIỂU ĐỒ DÒNG TIỀN TỪNG COIN (VÀO XANH / RA ĐỎ + ẢNH CÁ VOI & CÁ MẬP) */}
          {/* ========================================================== */}
          {activeMenu === 'FLOW_CHART' && (
            <CoinDailyFlowChart
              tokens={tokens}
              initialSymbol={chartSymbol}
              onSelectToken={handleSelectTokenSymbol}
            />
          )}

          {/* ========================================================== */}
          {/* TAB 4: DÒNG TIỀN ETF MỸ (CHỌN TÌM THEO NGÀY / TUẦN / THÁNG) */}
          {/* ========================================================== */}
          {activeMenu === 'ETF_FLOWS' && (
            <EtfFlowTracker
              externalData={etfData}
              onDataLoaded={setEtfData}
              onSelectToken={handleOpenDailyChart}
            />
          )}

          {/* ========================================================== */}
          {/* TAB 5: RADAR CÁ VOI & CÁ MẬP ON-CHAIN (PHÂN BIỆT TOP 100 / 200 / 300) */}
          {/* ========================================================== */}
          {activeMenu === 'WHALE_RADAR' && (
            <WhaleFlowRadar
              tokens={tokenFlowList}
              onSelectToken={handleSelectTokenSymbol}
              onOpenChart={handleOpenDailyChart}
              lastUpdated={lastUpdated}
              onRefresh={refreshPrices}
              loading={multiLoading}
              showEtfTracker={false}
            />
          )}

          {/* ========================================================== */}
          {/* TAB 6: BẢNG GIÁ ĐA SÀN TOP 300 & BỘ LỌC 6 NHÓM CAP */}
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
                selectedCapTier={selectedCapTier}
                setSelectedCapTier={setSelectedCapTier}
                selectedRankBand={selectedRankBand}
                setSelectedRankBand={setSelectedRankBand}
                capTierCounts={capTierCounts}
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
                onSelectToken={(c) => handleOpenTokenModal(c, 'REALTIME_10S')}
                onOpenChart={handleOpenDailyChart}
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
          {/* TAB 7: ĐẦU TƯ DÀI HẠN & SO SÁNH (TOP 100) */}
          {/* ========================================================== */}
          {activeMenu === 'LONG_TERM' && (
            <TopMacroBuyRadar
              tokens={top100Tokens}
              onSelectToken={(c) => handleOpenTokenModal(c, 'LONG_TERM')}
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
          {/* TAB 8: WATCHLIST, TÂM LÝ THỊ TRƯỜNG & MÁY TÍNH DCA */}
          {/* ========================================================== */}
          {activeMenu === 'TOOLS' && (
            <WatchlistAndTools
              tokens={tokens}
              watchlist={watchlist}
              onToggleWatch={handleToggleWatch}
              onSelectToken={(c) => handleOpenTokenModal(c, 'REALTIME_10S')}
              etfFlowMap={etfFlowMap}
              sentiment={sentimentData}
            />
          )}
        </main>

        {/* MODAL CHI TIẾT COIN — REALTIME 10S + BIỂU ĐỒ NGÀY CÁ VOI/MẬP + DÀI HẠN + CAP AUDIT */}
        <CoinDetailRealtimeModal
          token={selectedToken}
          initialTab={modalInitialTab}
          onClose={() => setSelectedToken(null)}
          etfFlowMap={etfFlowMap}
          isWatched={selectedToken ? watchlist.includes(selectedToken.symbol.toUpperCase()) : false}
          onToggleWatch={handleToggleWatch}
          onCompareCoin={handleCompareCoin}
        />

        {/* FOOTER */}
        <footer className="border-t border-slate-800/80 bg-[#070A12] py-4 px-4 text-center text-xs text-slate-500 transition-colors duration-300">
          <div className="w-full max-w-[1680px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>WhalePulse Pro Radar v4.0 • Nên Đánh Gì Top 100 • ETF Ngày/Tuần/Tháng • Cá Voi &amp; Cá Mập Top 300</span>
            </div>
            <p className="text-slate-500">
              *Thông tin phân tích dữ liệu thị trường mang tính chất tham khảo, không phải lời khuyên đầu tư tài chính.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
