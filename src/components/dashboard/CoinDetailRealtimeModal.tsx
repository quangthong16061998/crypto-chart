"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  X,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Pause,
  Play,
  Star,
  Scale,
  Activity,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  DollarSign,
  ExternalLink,
  Clock,
  Layers,
  TrendingUp,
  TrendingDown,
  Zap,
  Flame,
  BarChart3,
} from 'lucide-react';
import { TokenItem, TokenIcon } from '@/components/TokenIcon';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { getCapTierAudit } from '@/lib/capTierEngine';
import { CapTierModalSection } from './CapTierModalSection';
import { CapBadge } from './CapBadge';
import { analyzeMacroCoin } from '@/lib/macroFlowEngine';
import { CoinDailyFlowChart } from './CoinDailyFlowChart';
import type { CoinFlowResponse, RealtimeFlowEvent } from '@/app/api/coin-flow/route';

interface CoinDetailRealtimeModalProps {
  token: TokenItem | null;
  onClose: () => void;
  etfFlowMap?: Record<string, number>;
  isWatched?: boolean;
  onToggleWatch?: (symbol: string) => void;
  onCompareCoin?: (symbol: string) => void;
  initialTab?: ModalTab;
}

export type ModalTab = 'REALTIME_10S' | 'DAILY_CHART' | 'LONG_TERM' | 'AUDIT_CAP';
type TapeFilter = 'ALL' | 'IN' | 'OUT' | 'LARGE';

function formatCompactUSD(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) return `$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${(abs / 1_000).toFixed(1)}K`;
  return `$${abs.toFixed(0)}`;
}

function formatQty(qty: number): string {
  if (qty >= 1_000_000) return `${(qty / 1_000_000).toFixed(2)}M`;
  if (qty >= 1_000) return `${(qty / 1_000).toFixed(2)}K`;
  if (qty >= 1) return qty.toLocaleString('en-US', { maximumFractionDigits: 3 });
  return qty.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

export function CoinDetailRealtimeModal({
  token,
  onClose,
  etfFlowMap,
  isWatched = false,
  onToggleWatch,
  onCompareCoin,
  initialTab = 'REALTIME_10S',
}: CoinDetailRealtimeModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>(initialTab);
  const [tapeFilter, setTapeFilter] = useState<TapeFilter>('ALL');
  const [flowData, setFlowData] = useState<CoinFlowResponse | null>(null);
  const [flowLoading, setFlowLoading] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [flashPulse, setFlashPulse] = useState<'IN' | 'OUT' | null>(null);
  const prevNetRef = useRef<number | null>(null);

  const symbol = token?.symbol?.toUpperCase() || '';

  const fetchRealtimeFlow = useCallback(
    async (isManual = false) => {
      if (!symbol) return;
      if (isManual) setFlowLoading(true);
      try {
        const url = isManual
          ? `/api/coin-flow?symbol=${encodeURIComponent(symbol)}&refresh=true`
          : `/api/coin-flow?symbol=${encodeURIComponent(symbol)}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (res.ok) {
          const json: CoinFlowResponse = await res.json();
          if (json.success) {
            setFlowData(json);
            const nextNet = json.windowStats.netFlowUSD;
            if (prevNetRef.current !== null && prevNetRef.current !== nextNet) {
              setFlashPulse(nextNet >= prevNetRef.current ? 'IN' : 'OUT');
              setTimeout(() => setFlashPulse(null), 900);
            }
            prevNetRef.current = nextNet;
          }
        }
      } catch (err) {
        console.warn('Lỗi tải dòng tiền realtime 10s:', err);
      } finally {
        setFlowLoading(false);
        setCountdown(10);
      }
    },
    [symbol]
  );

  // Reset khi đổi coin & gọi ngay lập tức
  useEffect(() => {
    if (!symbol) return;
    setFlowData(null);
    prevNetRef.current = null;
    setCountdown(10);
    setActiveTab(initialTab);
    fetchRealtimeFlow(true);
  }, [symbol, initialTab, fetchRealtimeFlow]);

  // Đồng hồ đếm ngược 10 giây tự động gọi API mới
  useEffect(() => {
    if (!symbol || !autoRefresh) return;
    const tick = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchRealtimeFlow(false);
          return 10;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [symbol, autoRefresh, fetchRealtimeFlow]);

  // Đóng bằng Esc
  useEffect(() => {
    if (!token) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [token, onClose]);

  const macro = useMemo(() => {
    if (!token) return null;
    return analyzeMacroCoin(token, etfFlowMap);
  }, [token, etfFlowMap]);

  const capAudit = useMemo(() => {
    if (!token) return null;
    const p = flowData?.livePrice || token.globalAvgPrice || token.basePrice;
    return getCapTierAudit({
      symbol: token.symbol,
      name: token.name,
      basePrice: p,
      globalAvgPrice: p,
    });
  }, [token, flowData?.livePrice]);

  const filteredTape: RealtimeFlowEvent[] = useMemo(() => {
    const list = flowData?.recentFlows || [];
    if (tapeFilter === 'IN') return list.filter((e) => e.side === 'IN');
    if (tapeFilter === 'OUT') return list.filter((e) => e.side === 'OUT');
    if (tapeFilter === 'LARGE') return list.filter((e) => e.tier === 'WHALE' || e.tier === 'SHARK' || e.tier === 'LARGE');
    return list;
  }, [flowData, tapeFilter]);

  if (!token || !macro || !capAudit) return null;

  const livePrice = flowData?.livePrice || token.globalAvgPrice || token.basePrice || 1;
  const isBuy = macro.prediction.verdict === 'BUY';
  const modalBinancePrice = flowData?.livePrice || token.binancePrice || livePrice;
  const modalOkxPrice = token.okxPrice || modalBinancePrice;
  const modalBybitPrice = token.bybitPrice || modalOkxPrice;
  const modalCoinbasePrice = token.coinbasePrice || modalBinancePrice;
  const modalGatePrice = token.gatePrice || modalBinancePrice;
  const modalGlobalPrice = token.globalAvgPrice || livePrice;

  const allPrices = [modalBinancePrice, modalOkxPrice, modalBybitPrice, modalCoinbasePrice, modalGatePrice].filter((p) => p > 0);
  const minEx = Math.min(...allPrices);
  const maxEx = Math.max(...allPrices);
  const modalSpreadPct = minEx > 0 ? +(((maxEx - minEx) / minEx) * 100).toFixed(2) : token.spreadPct ?? 0.12;

  const maxMinuteBar = Math.max(
    1,
    ...(flowData?.minuteFlows || []).map((m) => Math.max(m.inflowUSD, m.outflowUSD))
  );

  const pred = macro.prediction;
  const isFutureRise =
    pred.futureOutlookDirection === 'WILL_RISE_STRONG' ||
    pred.futureOutlookDirection === 'WILL_RISE_STEADY';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#090D1A] border border-cyan-500/35 rounded-2xl shadow-[0_0_60px_rgba(0,240,255,0.16)] max-h-[93vh] flex flex-col overflow-hidden cursor-default"
      >
        {/* Top Accent Strip */}
        <div
          className={`h-1 w-full shrink-0 ${
            isBuy
              ? 'bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500'
              : 'bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500'
          }`}
        />

        {/* MODAL HEADER */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800/90 bg-[#0B1020] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <TokenIcon symbol={token.symbol} className="w-11 h-11 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-black text-white truncate">
                    {token.name}
                  </h3>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                    {token.symbol}
                  </span>
                  <span
                    className={`text-[10.5px] px-2 py-0.5 rounded-md font-bold border ${
                      isBuy
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    {isBuy ? '🟢 NÊN MUA SPOT' : '🔴 CẢNH BÁO NÉ'}
                  </span>
                  <CapBadge symbol={token.symbol} basePrice={livePrice} />
                </div>

                <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-1 flex-wrap">
                  <span className="text-white font-black text-sm">
                    {formatCryptoPrice(livePrice)}
                  </span>
                  <span
                    className={`font-bold ${
                      token.priceChange24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {token.priceChange24h >= 0 ? `+${token.priceChange24h}%` : `${token.priceChange24h}%`} (24h)
                  </span>
                  <span>•</span>
                  <span>
                    Macro Score: <strong className="text-cyan-300">{pred.macroScore}/100</strong>
                  </span>
                  <span>•</span>
                  <span>
                    An toàn dài hạn: <strong className="text-emerald-300">{pred.longTermSafetyScore}/100</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Right Header Action Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              {onToggleWatch && (
                <button
                  onClick={() => onToggleWatch(token.symbol)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                    isWatched
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-amber-300 hover:border-amber-500/40'
                  }`}
                  title={isWatched ? 'Bỏ khỏi Watchlist' : 'Thêm vào Watchlist'}
                >
                  <Star className={`w-3.5 h-3.5 ${isWatched ? 'fill-amber-400 text-amber-400' : ''}`} />
                  <span className="hidden sm:inline">{isWatched ? 'Đang theo dõi' : 'Theo dõi'}</span>
                </button>
              )}

              {onCompareCoin && (
                <button
                  onClick={() => {
                    onCompareCoin(token.symbol);
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                  title="So sánh dài hạn đồng coin này với các coin khác"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">So sánh</span>
                </button>
              )}

              <button
                onClick={onClose}
                aria-label="Đóng chi tiết"
                className="p-2 rounded-xl bg-slate-800/90 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* INTERNAL NAVIGATION TABS */}
          <div className="mt-3.5 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 bg-slate-950/90 p-1 rounded-xl border border-slate-800 flex-wrap">
              <button
                onClick={() => setActiveTab('REALTIME_10S')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'REALTIME_10S'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Realtime (10s)</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeTab === 'REALTIME_10S' ? 'bg-slate-950' : 'bg-emerald-400 animate-ping'
                  }`}
                />
              </button>
              <button
                onClick={() => setActiveTab('DAILY_CHART')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'DAILY_CHART'
                    ? 'bg-gradient-to-r from-emerald-500 to-cyan-400 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Biểu Đồ Ngày 🐋🦈</span>
              </button>
              <button
                onClick={() => setActiveTab('LONG_TERM')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'LONG_TERM'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Dài Hạn & So Sánh</span>
              </button>
              <button
                onClick={() => setActiveTab('AUDIT_CAP')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'AUDIT_CAP'
                    ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white keep-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Vốn Hóa & Cap</span>
              </button>
            </div>

            {/* Live 10s Timer Indicator */}
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  Cập nhật:{' '}
                  <strong className="text-cyan-300">
                    {autoRefresh ? `${countdown}s` : 'Tạm dừng'}
                  </strong>
                </span>
              </div>
              <button
                onClick={() => setAutoRefresh((v) => !v)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                title={autoRefresh ? 'Tạm dừng tự động cập nhật 10s' : 'Tiếp tục tự động cập nhật 10s'}
              >
                {autoRefresh ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
              </button>
              <button
                onClick={() => fetchRealtimeFlow(true)}
                disabled={flowLoading}
                className="p-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 cursor-pointer disabled:opacity-50"
                title="Làm mới dòng tiền ngay lập tức"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${flowLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* MODAL SCROLLABLE BODY */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* ========================================================== */}
          {/* TAB 1: DÒNG TIỀN REALTIME CẬP NHẬT MỖI 10 GIÂY */}
          {/* ========================================================== */}
          {activeTab === 'REALTIME_10S' && (
            <div className="space-y-4">
              {/* Source & Status Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    {flowData?.source || 'Đang kết nối sổ lệnh Realtime...'}
                  </span>
                  {flowData?.windowStats && (
                    <span className="text-slate-400 text-[11px]">
                      Cửa sổ khớp lệnh: <strong className="text-slate-200">{flowData.windowStats.windowSeconds}s</strong> gần nhất
                    </span>
                  )}
                </div>

                {flowData?.timestamp && (
                  <span className="text-[11px] text-slate-400">
                    Đồng bộ lúc:{' '}
                    <strong className="text-cyan-300">
                      {new Date(flowData.timestamp).toLocaleTimeString('vi-VN')}
                    </strong>
                  </span>
                )}
              </div>

              {/* 3 REALTIME FLOW CARDS: TIỀN VÀO • TIỀN RA • DÒNG RÒNG */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className={`p-3.5 rounded-xl border transition-all duration-300 ${
                    flashPulse === 'IN'
                      ? 'bg-emerald-950/55 border-emerald-400 shadow-lg shadow-emerald-500/20'
                      : 'bg-emerald-950/20 border-emerald-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-emerald-300 font-bold">
                    <span className="flex items-center gap-1">
                      <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                      TIỀN VÀO (MUA CHỦ ĐỘNG)
                    </span>
                    <span className="font-mono">{flowData?.windowStats.inflowPct ?? 50}%</span>
                  </div>
                  <div className="text-xl font-black font-mono text-emerald-400 mt-1">
                    +{formatCompactUSD(flowData?.windowStats.inflowUSD ?? 0)}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {flowData?.windowStats.buyTradeCount ?? 0} lệnh mua Taker khớp trực tiếp
                  </div>
                </div>

                <div
                  className={`p-3.5 rounded-xl border transition-all duration-300 ${
                    flashPulse === 'OUT'
                      ? 'bg-rose-950/55 border-rose-400 shadow-lg shadow-rose-500/20'
                      : 'bg-rose-950/20 border-rose-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-rose-300 font-bold">
                    <span className="flex items-center gap-1">
                      <ArrowDownRight className="w-4 h-4 text-rose-400" />
                      TIỀN RA (BÁN CHỦ ĐỘNG)
                    </span>
                    <span className="font-mono">{flowData?.windowStats.outflowPct ?? 50}%</span>
                  </div>
                  <div className="text-xl font-black font-mono text-rose-400 mt-1">
                    -{formatCompactUSD(flowData?.windowStats.outflowUSD ?? 0)}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {flowData?.windowStats.sellTradeCount ?? 0} lệnh bán Taker khớp trực tiếp
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-500/35">
                  <div className="flex items-center justify-between text-[11px] text-cyan-300 font-bold">
                    <span className="flex items-center gap-1">
                      <Zap className="w-4 h-4 text-cyan-400" />
                      DÒNG RÒNG TỨC THỜI (NET)
                    </span>
                    <span className="font-mono text-amber-300">
                      🐋 {flowData?.windowStats.whaleTradeCount ?? 0} lệnh lớn
                    </span>
                  </div>
                  <div
                    className={`text-xl font-black font-mono mt-1 ${
                      (flowData?.windowStats.netFlowUSD ?? 0) >= 0 ? 'text-cyan-300' : 'text-rose-400'
                    }`}
                  >
                    {(flowData?.windowStats.netFlowUSD ?? 0) >= 0 ? '+' : '-'}
                    {formatCompactUSD(Math.abs(flowData?.windowStats.netFlowUSD ?? 0))}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5 truncate">
                    {flowData?.windowStats.statusText || 'Đang phân tích...'}
                  </div>
                </div>
              </div>

              {/* DUAL RATIO BAR + ORDER BOOK DEPTH PRESSURE */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-400 font-bold">
                      Tiền Vào: {flowData?.windowStats.inflowPct ?? 50}%
                    </span>
                    <span className="text-slate-400">Áp lực khớp lệnh</span>
                    <span className="text-rose-400 font-bold">
                      Tiền Ra: {flowData?.windowStats.outflowPct ?? 50}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden flex border border-slate-800">
                    <div
                      style={{ width: `${flowData?.windowStats.inflowPct ?? 50}%` }}
                      className="bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                    />
                    <div
                      style={{ width: `${flowData?.windowStats.outflowPct ?? 50}%` }}
                      className="bg-gradient-to-r from-rose-500 to-red-600 transition-all duration-500"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-400 font-bold">
                      Tường Mua: {formatCompactUSD(flowData?.orderBook.bidDepthUSD ?? 0)} ({flowData?.orderBook.bidPct ?? 50}%)
                    </span>
                    <span className="text-rose-400 font-bold">
                      Tường Bán: {formatCompactUSD(flowData?.orderBook.askDepthUSD ?? 0)} ({flowData?.orderBook.askPct ?? 50}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden flex border border-slate-800">
                    <div
                      style={{ width: `${flowData?.orderBook.bidPct ?? 50}%` }}
                      className="bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-500"
                    />
                    <div
                      style={{ width: `${flowData?.orderBook.askPct ?? 50}%` }}
                      className="bg-gradient-to-r from-orange-500 to-rose-500 transition-all duration-500"
                    />
                  </div>
                </div>
              </div>

              {/* BIỂU ĐỒ DÒNG TIỀN VÀO / RA 12 PHÚT GẦN NHẤT */}
              {flowData?.minuteFlows && flowData.minuteFlows.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-950/85 border border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-cyan-400" />
                      Biểu đồ Dòng Tiền Vào / Ra từng phút (12 phút gần nhất)
                    </span>
                    <div className="flex items-center gap-3 text-[10.5px] font-mono flex-wrap">
                      {flowData.twelveMinStats && (
                        <>
                          <span className="text-emerald-400 font-bold">
                            12p Vào: +{formatCompactUSD(flowData.twelveMinStats.inflowUSD)} ({flowData.twelveMinStats.inflowPct}%)
                          </span>
                          <span className="text-rose-400 font-bold">
                            12p Ra: -{formatCompactUSD(flowData.twelveMinStats.outflowUSD)} ({flowData.twelveMinStats.outflowPct}%)
                          </span>
                        </>
                      )}
                      <span className="flex items-center gap-1 text-emerald-400">
                        <span className="w-2 h-2 rounded-sm bg-emerald-400" /> Vào
                      </span>
                      <span className="flex items-center gap-1 text-rose-400">
                        <span className="w-2 h-2 rounded-sm bg-rose-500" /> Ra
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-1.5 items-end h-28 pt-2">
                    {flowData.minuteFlows.map((m) => {
                      const inH = Math.max(8, Math.round((m.inflowUSD / maxMinuteBar) * 100));
                      const outH = Math.max(8, Math.round((m.outflowUSD / maxMinuteBar) * 100));
                      return (
                        <div
                          key={m.timestamp}
                          className="h-full flex flex-col justify-end items-center gap-1 group relative"
                          title={`${m.time} | Vào: +${formatCompactUSD(m.inflowUSD)} | Ra: -${formatCompactUSD(m.outflowUSD)} | Net: ${m.netFlowUSD >= 0 ? '+' : '-'}${formatCompactUSD(Math.abs(m.netFlowUSD))}`}
                        >
                          <div className="w-full flex-1 flex items-end justify-center gap-0.5">
                            <div
                              style={{ height: `${inH}%` }}
                              className="w-1/2 rounded-t bg-emerald-400/85 group-hover:bg-emerald-300 transition-all duration-300"
                            />
                            <div
                              style={{ height: `${outH}%` }}
                              className="w-1/2 rounded-t bg-rose-500/85 group-hover:bg-rose-400 transition-all duration-300"
                            />
                          </div>
                          <span className="text-[9px] font-mono text-slate-500 group-hover:text-cyan-300">
                            {m.time.slice(3)}p
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* NHẬT KÝ TỪNG DÒNG TIỀN VÀO / RA REALTIME (CẬP NHẬT MỖI 10S) */}
              <div className="rounded-xl bg-slate-950/90 border border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-extrabold text-white uppercase tracking-wide">
                      Chi Tiết Từng Dòng Tiền Ra Vào Realtime
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {filteredTape.length} lệnh
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-[10.5px] font-mono">
                    {([
                      { id: 'ALL', label: 'Tất cả' },
                      { id: 'IN', label: '🟢 Tiền Vào' },
                      { id: 'OUT', label: '🔴 Tiền Ra' },
                      { id: 'LARGE', label: '🐋 Lệnh Lớn' },
                    ] as const).map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setTapeFilter(f.id)}
                        className={`px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                          tapeFilter === f.id
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-bold'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/60 font-mono text-[11px]">
                  {flowLoading && !flowData ? (
                    <div className="py-8 text-center text-slate-400">
                      Đang tải luồng giao dịch trực tiếp từ sàn cho {token.symbol}...
                    </div>
                  ) : filteredTape.length === 0 ? (
                    <div className="py-8 text-center text-slate-500">
                      Chưa có lệnh khớp phù hợp bộ lọc trong phiên 10 giây này.
                    </div>
                  ) : (
                    filteredTape.map((ev) => {
                      const isIn = ev.side === 'IN';
                      return (
                        <div
                          key={ev.id}
                          className={`px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                            isIn ? 'hover:bg-emerald-950/20' : 'hover:bg-rose-950/20'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-slate-500 text-[10px] shrink-0">{ev.time}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                                isIn
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              }`}
                            >
                              {isIn ? '🟢 TIỀN VÀO' : '🔴 TIỀN RA'}
                            </span>
                            {ev.tier === 'WHALE' && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9.5px] font-extrabold shrink-0">
                                🐋 CÁ MẬP
                              </span>
                            )}
                            {ev.tier === 'SHARK' && (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[9.5px] font-bold shrink-0">
                                🦈 LỚN
                              </span>
                            )}
                            <span className="text-slate-200 truncate">
                              {formatQty(ev.quantity)} <span className="text-slate-400">{token.symbol}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-slate-400 hidden sm:inline">
                              @ {formatCryptoPrice(ev.price)}
                            </span>
                            <span
                              className={`font-extrabold min-w-[76px] text-right ${
                                isIn ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {isIn ? '+' : '-'}{formatCompactUSD(ev.usdValue)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 5-EXCHANGE CROSS-CHECK STRIP */}
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5" />
                    Đối Soát Giá 5 Sàn Lớn Nhất
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Spread: <strong className="text-cyan-300">{modalSpreadPct}%</strong>
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-xs">
                  {[
                    { name: 'Binance', price: modalBinancePrice, note: 'Thanh khoản #1' },
                    { name: 'OKX', price: modalOkxPrice, note: 'Spot Á-Âu' },
                    { name: 'Bybit', price: modalBybitPrice, note: 'Phái sinh' },
                    { name: 'Coinbase', price: modalCoinbasePrice, note: 'Tổ chức US' },
                    { name: 'Bình quân', price: modalGlobalPrice, note: 'VWAP' },
                  ].map((ex) => (
                    <div
                      key={ex.name}
                      className="bg-slate-950 p-2 rounded-lg border border-slate-800"
                    >
                      <span className="text-[10px] text-slate-500 block">{ex.name}</span>
                      <span className="font-bold text-white block">{formatCryptoPrice(ex.price)}</span>
                      <span className="text-[9px] text-slate-500">{ex.note}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 1.5: BIỂU ĐỒ DÒNG TIỀN THEO NGÀY (VÀO XANH / RA ĐỎ + CÁ VOI & CÁ MẬP) */}
          {/* ========================================================== */}
          {activeTab === 'DAILY_CHART' && (
            <CoinDailyFlowChart
              lockedSymbol={token.symbol}
              lockedPrice={livePrice}
              compact
            />
          )}

          {/* ========================================================== */}
          {/* TAB 2: DỰ BÁO DÀI HẠN — SAU NÀY SẼ TĂNG HAY GIẢM & NÊN MUA CÁI NÀO HƠN */}
          {/* ========================================================== */}
          {activeTab === 'LONG_TERM' && (
            <div className="space-y-4">
              {/* HERO VERDICT: SAU NÀY SẼ TĂNG HAY GIẢM */}
              <div
                className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
                  isFutureRise
                    ? 'bg-gradient-to-br from-emerald-950/35 via-[#091426] to-slate-950 border-emerald-500/40'
                    : 'bg-gradient-to-br from-rose-950/35 via-[#180A14] to-slate-950 border-rose-500/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black font-mono border inline-flex items-center gap-1.5 ${
                      isFutureRise
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    {isFutureRise ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    {pred.futureOutlookBadge}
                  </span>

                  <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700 text-cyan-300 font-bold">
                    {pred.priorityRankLabel}
                  </span>
                </div>

                <h4 className="text-base sm:text-lg font-black text-white leading-snug">
                  {pred.futureOutlookHeadline}
                </h4>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {pred.futureOutlookNotice}
                </p>

                {/* Key Long-Term Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 font-mono text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Dự phóng dài hạn</span>
                    <strong className={isFutureRise ? 'text-emerald-400' : 'text-rose-400'}>
                      {pred.longTermMultiplier}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Vùng giá kỳ vọng 6-12T</span>
                    <strong className="text-cyan-300 text-[11px]">{pred.longTermTargetPriceRange}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Cung lưu hành / Khóa ví</span>
                    <strong className="text-white">
                      {macro.circulatingRatio}% / {macro.flow.illiquidSupplyPct}%
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Tầm nhìn phù hợp</span>
                    <strong className="text-slate-200 text-[11px] font-sans">{pred.investmentHorizon}</strong>
                  </div>
                </div>
              </div>

              {/* HỘP SO SÁNH: NÊN MUA CÁI NÀO HƠN? */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/35 via-slate-900/90 to-indigo-950/35 border border-cyan-500/40 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-cyan-300 font-extrabold text-xs uppercase tracking-wider">
                    <Scale className="w-4 h-4" />
                    <span>Tư Vấn So Sánh: Nên Mua {token.symbol} Hay Đồng Khác Hơn?</span>
                  </div>
                  {onCompareCoin && (
                    <button
                      onClick={() => {
                        onCompareCoin(token.symbol);
                        onClose();
                      }}
                      className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer"
                    >
                      Mở Bảng So Sánh Đối Đầu →
                    </button>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {pred.shouldBuyComparison}
                </p>
              </div>

              {/* 2 COLUMNS: ĐỘNG LỰC TĂNG vs RỦI RO GIẢM */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-emerald-950/15 border border-emerald-500/30 space-y-2">
                  <h5 className="text-xs font-extrabold text-emerald-300 uppercase flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Động Lực Hỗ Trợ Tăng Giá
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {pred.longTermCatalysts.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-950/15 border border-rose-500/30 space-y-2">
                  <h5 className="text-xs font-extrabold text-rose-300 uppercase flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> Rủi Ro Khiến Giá Có Thể Giảm
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {pred.longTermRisks.map((r, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-rose-400 font-bold">•</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* TRADING PLAN */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl">
                  <span className="text-slate-400 text-[10px] block uppercase">Vùng Gom Khuyến Nghị</span>
                  <span className="font-bold text-cyan-300 text-sm">{pred.buyZone}</span>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl">
                  <span className="text-slate-400 text-[10px] block uppercase">Dừng Lỗ (Stop-Loss)</span>
                  <span className="font-bold text-rose-400 text-sm">{pred.stopLoss}</span>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl">
                  <span className="text-slate-400 text-[10px] block uppercase">Mục Tiêu Ngắn Hạn (7D)</span>
                  <span className="font-bold text-emerald-400 text-sm">{pred.targetPrice}</span>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* TAB 3: VỐN HÓA & ON-CHAIN WHALE AUDIT 24H */}
          {/* ========================================================== */}
          {activeTab === 'AUDIT_CAP' && (
            <div className="space-y-4">
              <CapTierModalSection audit={capAudit} tokenSymbol={token.symbol} />

              {/* 24H WHALE FLOW AUDIT */}
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-rose-400 flex items-center gap-1.5">
                    <ArrowDownRight className="w-4 h-4" /> NẠP SÀN 24H (XẢ): ${token.whaleInflowUSD}M
                  </span>
                  <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                    RÚT VÍ 24H (GOM): ${token.whaleOutflowUSD}M <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
                {(() => {
                  const total = token.whaleInflowUSD + token.whaleOutflowUSD;
                  const inPct = total > 0 ? Math.round((token.whaleInflowUSD / total) * 100) : 50;
                  const outPct = 100 - inPct;
                  return (
                    <div className="h-4 w-full bg-slate-950 rounded-full flex overflow-hidden border border-slate-700 p-0.5">
                      <div
                        style={{ width: `${inPct}%` }}
                        className="bg-gradient-to-r from-rose-600 to-rose-400 h-full rounded-l-full flex items-center pl-2 text-[10px] font-bold text-white"
                      >
                        {inPct}%
                      </div>
                      <div className="w-0.5 h-full bg-white" />
                      <div
                        style={{ width: `${outPct}%` }}
                        className="bg-gradient-to-r from-emerald-400 to-teal-500 h-full rounded-r-full flex items-center justify-end pr-2 text-[10px] font-bold text-slate-950"
                      >
                        {outPct}%
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-1.5 pt-1">
                  {token.reasons.map((reason, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-start gap-2 text-xs text-slate-200"
                    >
                      {isBuy ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* External Quick Links */}
              <div className="flex flex-wrap gap-2 text-xs font-mono">
                <a
                  href={`https://www.binance.com/en/trade/${token.symbol}_USDT`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold flex items-center gap-1.5"
                >
                  <span>Mở Binance Spot</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`https://www.tradingview.com/chart/?symbol=BINANCE:${token.symbol}USDT`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-bold flex items-center gap-1.5"
                >
                  <span>Biểu đồ TradingView</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`https://www.coingecko.com/en/coins/${token.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold flex items-center gap-1.5"
                >
                  <span>CoinGecko</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CoinDetailRealtimeModal;

