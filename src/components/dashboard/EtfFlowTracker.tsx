"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Check,
  Copy,
  Building2,
  Clock,
  Info,
  ArrowUpRight,
  ArrowDownRight,
  Scale,
  AlertTriangle,
  ExternalLink,
  Calendar,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import { getTokenLogoUrl } from '@/config/tokenLogos';
import { formatCryptoPrice } from '@/lib/priceFormatter';

export interface EtfFundBreakdown {
  ticker: string;
  issuer: string;
  name: string;
  flowUsdMillions: number;
  livePrice?: number;
  changePct?: number;
  volumeShares?: number;
  turnoverUsd?: number;
}

export interface EtfFlowItem {
  symbol: string;
  name: string;
  netFlowMillions: number;
  grossInflowMillions: number;
  grossOutflowMillions: number;
  netFlowFormatted: string;
  direction: 'inflow' | 'outflow' | 'neutral';
  statusText: string;
  etfStatus: 'APPROVED' | 'TRUST_ETP' | 'PENDING_SEC' | 'NO_ETF';
  custodian: string;
  primaryIssuers: string[];
  fundBreakdown?: EtfFundBreakdown[];
  binancePrice?: number;
  coinbasePrice?: number;
  okxPrice?: number;
  spreadPct?: number;
  priceChange24h?: number;
  volume24hUsd?: number;
  highlightedInImage: boolean;
  liveTurnoverUsd?: number;
  lastReportedDate?: string;
  isOfficialEtfData?: boolean;
  dataSourceLabel?: string;
  isRealtimeApi?: boolean;
}

export interface EtfFlowApiResponse {
  success: boolean;
  timestamp: number;
  dataQuality?: 'OFFICIAL_API' | 'FARSIDE_SCRAPE' | 'UNAVAILABLE';
  referenceDate?: string;
  referenceIsToday?: boolean;
  sessionStatus?: string;
  dateStr: string;
  summary: {
    totalNetInflowUSD: number;
    totalNetInflowMillions: number;
    reportedTotalUsdM?: number;
    totalNetInflowVNDBillions: number;
    totalInflowMillions: number;
    totalOutflowMillions: number;
    totalInflowVNDBillions?: number;
    totalOutflowVNDBillions?: number;
    fundGrossInflowMillions?: number;
    fundGrossOutflowMillions?: number;
    inflowCount: number;
    outflowCount: number;
    neutralCount: number;
    totalTrackedAssets?: number;
    sentiment: 'BULLISH_INFLOW' | 'MODERATE_INFLOW' | 'OUTFLOW_PRESSURE' | 'NEUTRAL';
  };
  items: EtfFlowItem[];
  disclaimer?: string;
  sources: string[];
}

interface EtfFlowTrackerProps {
  onSelectToken?: (symbol: string) => void;
  className?: string;
  defaultExpanded?: boolean;
  externalData?: EtfFlowApiResponse | null;
  onDataLoaded?: (data: EtfFlowApiResponse) => void;
}

function UsFlagIcon({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 480" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} fill="none">
      <path fill="#bd3d44" d="M0 0h640v480H0z" />
      <path stroke="#fff" strokeWidth="37" d="M0 55.5h640M0 129.5h640M0 203.5h640M0 277.5h640M0 351.5h640M0 425.5h640" />
      <path fill="#192f5d" d="M0 0h256v258.5H0z" />
      <g fill="#fff">
        <circle cx="32" cy="36" r="6" />
        <circle cx="96" cy="36" r="6" />
        <circle cx="160" cy="36" r="6" />
        <circle cx="224" cy="36" r="6" />
        <circle cx="64" cy="78" r="6" />
        <circle cx="128" cy="78" r="6" />
        <circle cx="192" cy="78" r="6" />
        <circle cx="32" cy="120" r="6" />
        <circle cx="96" cy="120" r="6" />
        <circle cx="160" cy="120" r="6" />
        <circle cx="224" cy="120" r="6" />
        <circle cx="64" cy="162" r="6" />
        <circle cx="128" cy="162" r="6" />
        <circle cx="192" cy="162" r="6" />
        <circle cx="32" cy="204" r="6" />
        <circle cx="96" cy="204" r="6" />
        <circle cx="160" cy="204" r="6" />
        <circle cx="224" cy="204" r="6" />
      </g>
    </svg>
  );
}

function TargetNegativeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none">
      <circle cx="12" cy="12" r="10" stroke="#f43f5e" strokeWidth="1.6" strokeOpacity="0.45" />
      <circle cx="12" cy="12" r="7.5" stroke="#fb7185" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.5" fill="#f43f5e" />
    </svg>
  );
}

function InflowGreenIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none">
      <circle cx="12" cy="12" r="10" fill="#10b981" fillOpacity="0.2" />
      <circle cx="12" cy="12" r="7" stroke="#34d399" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="4.2" fill="#10b981" />
    </svg>
  );
}

function NeutralGrayIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none">
      <circle cx="12" cy="12" r="9" stroke="#64748b" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="3.5" fill="#94a3b8" />
    </svg>
  );
}

function formatFlowNum(val: number): string {
  if (val === 0) return '0.0';
  const rounded = Math.round(val * 100) / 100;
  return rounded.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}

function EtfFlowTrackerComponent({
  onSelectToken,
  className = '',
  defaultExpanded = true,
  externalData = null,
  onDataLoaded,
}: EtfFlowTrackerProps) {
  const [data, setData] = useState<EtfFlowApiResponse | null>(externalData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [viewMode, setViewMode] = useState<'BOT_FEED' | 'DETAILED_CARDS'>('BOT_FEED');
  const [filterScope, setFilterScope] = useState<'ALL' | 'SPOT_ETF' | 'INFLOW' | 'OUTFLOW'>('ALL');
  const [copied, setCopied] = useState(false);
  const [selectedItemDetail, setSelectedItemDetail] = useState<EtfFlowItem | null>(null);

  useEffect(() => {
    if (externalData) {
      setData(externalData);
    }
  }, [externalData]);

  const fetchData = useCallback(
    async (isManual = false) => {
      if (isManual) setLoading(true);
      try {
        const url = isManual ? '/api/etf-flows?refresh=true' : '/api/etf-flows';
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error('Không thể tải dữ liệu ETF');
        const json: EtfFlowApiResponse = await res.json();
        if (json.success) {
          setData(json);
          onDataLoaded?.(json);
          setError(null);
        }
      } catch (err: any) {
        console.error('Lỗi nạp ETF flows:', err);
        setError(err?.message || 'Lỗi kết nối API ETF');
      } finally {
        if (isManual) setLoading(false);
      }
    },
    [onDataLoaded]
  );

  useEffect(() => {
    if (!externalData) {
      fetchData(false);
    }
    const timer = setInterval(() => fetchData(false), 30000);
    return () => clearInterval(timer);
  }, [fetchData, externalData]);

  // Lọc danh sách items theo bộ lọc đang chọn
  const displayedItems = useMemo(() => {
    if (!data?.items) return [];
    let list = [...data.items];

    if (filterScope === 'SPOT_ETF') {
      list = list.filter((item) => item.etfStatus === 'APPROVED' || item.highlightedInImage);
    } else if (filterScope === 'INFLOW') {
      list = list.filter((item) => item.netFlowMillions > 0);
    } else if (filterScope === 'OUTFLOW') {
      list = list.filter((item) => item.netFlowMillions < 0);
    }

    return list;
  }, [data, filterScope]);

  // Tính toán CHÍNH XÁC 100% Tổng Vào, Tổng Ra, Tổng Ròng trên chính danh sách đang hiển thị
  // Ưu tiên tính theo tổng từng quỹ con (Gross Fund Inflow - Gross Fund Outflow = Net) để phản ánh đúng cả quỹ mua vào lẫn quỹ bán ra trong cùng ngày!
  const activeTotals = useMemo(() => {
    const items = displayedItems;
    const assetIn = Number(
      items
        .filter((i) => i.netFlowMillions > 0)
        .reduce((acc, i) => acc + i.netFlowMillions, 0)
        .toFixed(2)
    );
    const assetOut = Number(
      items
        .filter((i) => i.netFlowMillions < 0)
        .reduce((acc, i) => acc + Math.abs(i.netFlowMillions), 0)
        .toFixed(2)
    );
    const net = Number((assetIn - assetOut).toFixed(2));
    const fundGrossIn = Number(
      items
        .reduce((acc, i) => acc + (i.grossInflowMillions ?? (i.netFlowMillions > 0 ? i.netFlowMillions : 0)), 0)
        .toFixed(2)
    );
    const fundGrossOut = Number(
      items
        .reduce((acc, i) => acc + (i.grossOutflowMillions ?? (i.netFlowMillions < 0 ? Math.abs(i.netFlowMillions) : 0)), 0)
        .toFixed(2)
    );
    const useFundGross = fundGrossIn > assetIn || fundGrossOut > assetOut;
    const totalIn = useFundGross ? fundGrossIn : assetIn;
    const totalOut = useFundGross ? fundGrossOut : assetOut;
    const totalVol = totalIn + totalOut || 1;
    const inflowPct = totalIn === 0 && totalOut === 0 ? 0 : Math.round((totalIn / totalVol) * 100);
    const outflowPct = totalIn === 0 && totalOut === 0 ? 0 : 100 - inflowPct;
    const VND_RATE = 25_500;
    return {
      totalIn,
      totalOut,
      net,
      assetIn,
      assetOut,
      fundGrossIn,
      fundGrossOut,
      useFundGross,
      inflowPct,
      outflowPct,
      inVndBillions: Math.round((totalIn * 1_000_000 * VND_RATE) / 1_000_000_000),
      outVndBillions: Math.round((totalOut * 1_000_000 * VND_RATE) / 1_000_000_000),
      netVndBillions: Math.round((net * 1_000_000 * VND_RATE) / 1_000_000_000),
      inCount: items.filter((i) => (i.grossInflowMillions ?? 0) > 0 || i.netFlowMillions > 0).length,
      outCount: items.filter((i) => (i.grossOutflowMillions ?? 0) > 0 || i.netFlowMillions < 0).length,
      neutralCount: items.filter((i) => i.netFlowMillions === 0).length,
    };
  }, [displayedItems]);

  // Copy text chuẩn Telegram/X có đầy đủ Tổng Vào / Tổng Ra / Tổng Ròng
  const handleCopyText = useCallback(() => {
    if (!data?.items) return;
    const textLines = [
      `🇺🇸 Dòng tiền ETF Crypto phiên ${data.referenceDate || 'hôm nay'}:`,
      `🟢 Tổng tiền vào: +${formatFlowNum(activeTotals.totalIn)} triệu USD`,
      `🔴 Tổng tiền ra: -${formatFlowNum(activeTotals.totalOut)} triệu USD`,
      `⚖️ Tổng ròng (Net): ${activeTotals.net >= 0 ? '+' : ''}${formatFlowNum(activeTotals.net)} triệu USD (~${activeTotals.netVndBillions.toLocaleString('vi-VN')} Tỷ VNĐ)`,
      '',
      ...displayedItems.map((item) => {
        const icon = item.netFlowMillions < 0 ? '🔴' : item.netFlowMillions > 0 ? '🟢' : '⚪';
        const sign = item.netFlowMillions > 0 ? '+' : '';
        return `${icon} ${sign}${formatFlowNum(item.netFlowMillions)} triệu đô la cho $${item.symbol}`;
      }),
      '',
      '📊 Nguồn: SEC Filings / CryptoETF.today & Farside Investors',
      '‼️ Thông tin mang tính tham khảo, không phải lời khuyên đầu tư.',
    ];

    navigator.clipboard.writeText(textLines.join('\n')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [data, displayedItems, activeTotals]);

  const formattedSyncTime = useMemo(() => {
    if (!data?.timestamp) return 'Đang đồng bộ...';
    return new Date(data.timestamp).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [data?.timestamp]);

  const isUnavailable = data?.dataQuality === 'UNAVAILABLE';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-gradient-to-b from-[#0B1020]/95 via-[#080D1A]/95 to-[#050813]/95 p-4 sm:p-5 shadow-2xl backdrop-blur-xl transition-all duration-300 ${className}`}
    >
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

      {/* TOP HEADER */}
      <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3.5 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <UsFlagIcon className="w-5 h-3.5 shadow-md" />
            <h3 className="text-base sm:text-lg font-black tracking-wide text-white flex items-center gap-2">
              Dòng Tiền Vào / Ra ETF Hôm Nay
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
              isUnavailable
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  isUnavailable ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isUnavailable ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
              />
            </span>
            {data?.dataQuality === 'OFFICIAL_API'
              ? 'SEC / CRYPTOETF CHÍNH THỨC'
              : data?.dataQuality === 'FARSIDE_SCRAPE'
              ? 'FARSIDE INVESTORS CHÍNH THỨC'
              : 'CHỜ KẾT NỐI NGUỒN ETF'}
          </span>

          {data?.referenceDate && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700/80 text-slate-300 text-[11px] font-mono">
              <Calendar className="w-3 h-3 text-cyan-400" />
              Phiên: <strong className="text-white">{data.referenceDate}</strong>
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-mono text-slate-400">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-cyan-300 font-semibold">{formattedSyncTime}</span>
          </div>

          <button
            onClick={() => fetchData(true)}
            disabled={loading}
            title="Tải lại trực tiếp số liệu ETF mới nhất từ SEC / Farside (bỏ cache)"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-300 text-xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
            <span className="hidden md:inline">Làm mới</span>
          </button>

          <button
            onClick={handleCopyText}
            title="Sao chép báo cáo ETF chuẩn xác"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-500/30 text-cyan-300 text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Đã chép!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sao chép</span>
              </>
            )}
          </button>

          <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px]">
            <button
              onClick={() => setViewMode('BOT_FEED')}
              className={`px-2 py-0.5 rounded-md font-medium transition-all cursor-pointer ${
                viewMode === 'BOT_FEED'
                  ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Danh Sách
            </button>
            <button
              onClick={() => setViewMode('DETAILED_CARDS')}
              className={`px-2 py-0.5 rounded-md font-medium transition-all cursor-pointer ${
                viewMode === 'DETAILED_CARDS'
                  ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Thẻ Quỹ
            </button>
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title={isExpanded ? 'Thu gọn' : 'Mở rộng'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 3-CARD KPI SUMMARY: TỔNG VÀO • TỔNG RA • TỔNG RÒNG (CHUẨN TOÁN HỌC 100%) */}
      {isExpanded && (
        <div className="relative z-10 mt-4 space-y-3">
          {isUnavailable && (
            <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-amber-300">
                  Không kết nối được nguồn báo cáo ETF chính thức (CryptoETF.today / Farside)
                </strong>
                <span className="text-amber-200/80">
                  Hệ thống đã tắt hoàn toàn cơ chế gán cứng số giả. Hãy bấm &quot;Làm mới&quot; khi kết nối mạng ổn định để tải số liệu chính xác theo phiên SEC.
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* CARD 1: TỔNG TIỀN VÀO */}
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-950/35 via-slate-950/90 to-slate-950 border border-emerald-500/30 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-300/90 flex items-center gap-1.5">
                  <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                  TỔNG TIỀN VÀO HÔM NAY (INFLOW)
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {activeTotals.inCount} đồng
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black font-mono text-emerald-400 tracking-tight">
                +${formatFlowNum(activeTotals.totalIn)}M
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>≈ +{activeTotals.inVndBillions.toLocaleString('vi-VN')} Tỷ VNĐ</span>
                <span className="text-emerald-400/80">
                  {activeTotals.useFundGross ? 'Gộp từng quỹ ETF' : 'Gộp theo đồng coin'}
                </span>
              </div>
            </div>

            {/* CARD 2: TỔNG TIỀN RA */}
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-rose-950/35 via-slate-950/90 to-slate-950 border border-rose-500/30 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-rose-300/90 flex items-center gap-1.5">
                  <ArrowDownRight className="w-4 h-4 text-rose-400" />
                  TỔNG TIỀN RA HÔM NAY (OUTFLOW)
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                  {activeTotals.outCount} đồng
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black font-mono text-rose-400 tracking-tight">
                -${formatFlowNum(activeTotals.totalOut)}M
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>≈ -{activeTotals.outVndBillions.toLocaleString('vi-VN')} Tỷ VNĐ</span>
                <span className="text-rose-400/80">
                  {activeTotals.useFundGross ? 'Gộp từng quỹ ETF' : 'Gộp theo đồng coin'}
                </span>
              </div>
            </div>

            {/* CARD 3: TỔNG RÒNG (NET = VÀO - RA) */}
            <div
              className={`p-3.5 rounded-xl border space-y-1 ${
                activeTotals.net >= 0
                  ? 'bg-gradient-to-br from-cyan-950/40 via-slate-950/90 to-slate-950 border-cyan-500/40'
                  : 'bg-gradient-to-br from-rose-950/45 via-slate-950/90 to-slate-950 border-rose-500/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-cyan-400" />
                  TỔNG RÒNG (NET = VÀO - RA)
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Khớp 100%
                </span>
              </div>
              <div
                className={`text-xl sm:text-2xl font-black font-mono tracking-tight ${
                  activeTotals.net > 0
                    ? 'text-cyan-300'
                    : activeTotals.net < 0
                    ? 'text-rose-400'
                    : 'text-slate-300'
                }`}
              >
                {activeTotals.net > 0 ? '+' : activeTotals.net < 0 ? '-' : ''}
                ${formatFlowNum(Math.abs(activeTotals.net))}M
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>
                  ≈ {activeTotals.net >= 0 ? '+' : ''}
                  {activeTotals.netVndBillions.toLocaleString('vi-VN')} Tỷ VNĐ
                </span>
                <span className="text-[10px] text-slate-500">
                  {activeTotals.totalIn} - {activeTotals.totalOut} = {activeTotals.net}
                </span>
              </div>
            </div>
          </div>

          {/* Tỷ lệ Vào vs Ra Gauge Bar */}
          {(activeTotals.totalIn > 0 || activeTotals.totalOut > 0) && (
            <div className="space-y-1 px-0.5">
              <div className="flex items-center justify-between text-[10.5px] font-mono">
                <span className="text-emerald-400 font-bold">
                  Tiền Vào ETF: {activeTotals.inflowPct}% (+${formatFlowNum(activeTotals.totalIn)}M)
                </span>
                <span className="text-rose-400 font-bold">
                  Tiền Ra ETF: {activeTotals.outflowPct}% (-${formatFlowNum(activeTotals.totalOut)}M)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden flex">
                <div
                  style={{ width: `${activeTotals.inflowPct}%` }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                />
                <div
                  style={{ width: `${activeTotals.outflowPct}%` }}
                  className="h-full bg-gradient-to-r from-rose-500 to-red-600 transition-all duration-500"
                />
              </div>
            </div>
          )}

          {/* FILTER TABS */}
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-400 text-[11px] font-medium mr-1">Hiển thị:</span>
              <button
                onClick={() => setFilterScope('ALL')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterScope === 'ALL'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                Tất cả ETF ({data?.items?.length || 0})
              </button>
              <button
                onClick={() => setFilterScope('SPOT_ETF')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterScope === 'SPOT_ETF'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                Spot ETF Chính ({data?.items?.filter((i) => i.etfStatus === 'APPROVED' || i.highlightedInImage).length || 0})
              </button>
              <button
                onClick={() => setFilterScope('INFLOW')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterScope === 'INFLOW'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                🟢 Tiền vào ({data?.summary?.inflowCount || 0})
              </button>
              <button
                onClick={() => setFilterScope('OUTFLOW')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterScope === 'OUTFLOW'
                    ? 'bg-rose-500 text-white font-bold'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                🔴 Tiền ra ({data?.summary?.outflowCount || 0})
              </button>
            </div>

            <div className="text-[11px] text-slate-400 font-mono hidden lg:flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Bấm vào từng đồng coin để xem chi tiết từng quỹ BlackRock, Fidelity, Grayscale...</span>
            </div>
          </div>
        </div>
      )}

      {/* ERROR NOTICE */}
      {error && (
        <div className="mt-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <Info className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      {isExpanded && (
        <div className="relative z-10 mt-3.5">
          {viewMode === 'BOT_FEED' && (
            <div className="rounded-xl border border-slate-800/90 bg-[#090E1D]/90 p-4 sm:p-5 backdrop-blur-md">
              <div className="mb-3 flex items-center justify-between border-b border-slate-800/60 pb-2.5">
                <div className="text-xs sm:text-sm font-bold text-slate-200 flex items-center gap-2 font-mono">
                  <UsFlagIcon className="w-4 h-3" />
                  <span>Chi tiết dòng tiền theo từng đồng Coin ETF:</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
                  Đơn vị: Triệu USD (M)
                </span>
              </div>

              {displayedItems.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs font-mono">
                  Không có đồng ETF nào thỏa bộ lọc hiện tại.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 font-sans">
                  {displayedItems.map((item) => {
                    const isNegative = item.netFlowMillions < 0;
                    const isPositive = item.netFlowMillions > 0;
                    const isSelected = selectedItemDetail?.symbol === item.symbol;

                    return (
                      <div
                        key={item.symbol}
                        onClick={() => setSelectedItemDetail(isSelected ? null : item)}
                        className={`group flex items-center justify-between py-2 px-3 rounded-xl transition-all cursor-pointer border ${
                          isSelected
                            ? 'bg-cyan-950/40 border-cyan-500/50'
                            : 'bg-slate-900/40 hover:bg-slate-800/60 border-slate-800/60 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isNegative ? (
                            <TargetNegativeIcon className="w-4 h-4" />
                          ) : isPositive ? (
                            <InflowGreenIcon className="w-4 h-4" />
                          ) : (
                            <NeutralGrayIcon className="w-4 h-4" />
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs sm:text-sm">
                              <span
                                className={`font-mono font-extrabold tracking-tight ${
                                  isNegative
                                    ? 'text-rose-400'
                                    : isPositive
                                    ? 'text-emerald-400'
                                    : 'text-slate-400'
                                }`}
                              >
                                {isPositive ? '+' : ''}
                                {formatFlowNum(item.netFlowMillions)}M USD
                              </span>
                              <span className="text-slate-500 text-xs">cho</span>
                              <span className="font-extrabold text-sky-400 group-hover:text-cyan-300 font-mono">
                                ${item.symbol}
                              </span>
                            </div>
                            {(item.grossInflowMillions > 0 && item.grossOutflowMillions > 0) && (
                              <div className="text-[10px] font-mono text-slate-400 flex items-center gap-2 mt-0.5">
                                <span className="text-emerald-400/90">Vào +${formatFlowNum(item.grossInflowMillions)}M</span>
                                <span>•</span>
                                <span className="text-rose-400/90">Ra -${formatFlowNum(item.grossOutflowMillions)}M</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {item.binancePrice ? (
                            <span className="hidden sm:inline-block text-[11px] font-mono text-slate-300">
                              {formatCryptoPrice(item.binancePrice)}
                            </span>
                          ) : null}

                          {item.priceChange24h !== undefined && (
                            <span
                              className={`hidden sm:inline-block text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                item.priceChange24h >= 0
                                  ? 'bg-emerald-500/10 text-emerald-400'
                                  : 'bg-rose-500/10 text-rose-400'
                              }`}
                            >
                              {item.priceChange24h >= 0 ? '+' : ''}
                              {item.priceChange24h.toFixed(2)}%
                            </span>
                          )}

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectToken?.(item.symbol);
                            }}
                            title={`Mở chi tiết dòng tiền realtime 10s của ${item.symbol}`}
                            className="px-2 py-0.5 rounded-md bg-cyan-500/10 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/30 text-[10px] font-mono font-bold transition-colors cursor-pointer"
                          >
                            Live 10s
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Footer source & disclaimer */}
              <div className="mt-4 pt-3 border-t border-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{data?.disclaimer || 'Dữ liệu tổng hợp từ nguồn SEC Filings & Farside Investors chính thức.'}</span>
                </span>
                <span className="text-slate-500 font-mono shrink-0">
                  {data?.sources?.[0] || 'US Spot ETF Feed'}
                </span>
              </div>
            </div>
          )}

          {viewMode === 'DETAILED_CARDS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {displayedItems.map((item) => {
                const isNegative = item.netFlowMillions < 0;
                const isPositive = item.netFlowMillions > 0;
                const logoUrl = getTokenLogoUrl(item.symbol);

                return (
                  <div
                    key={item.symbol}
                    onClick={() => setSelectedItemDetail(item)}
                    className="group relative rounded-xl border border-slate-800 bg-[#090E1F]/90 p-3.5 hover:border-cyan-500/40 hover:bg-slate-900/90 transition-all duration-200 cursor-pointer shadow-lg space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img
                          src={logoUrl}
                          alt={item.symbol}
                          className="w-7 h-7 rounded-full bg-slate-950 p-0.5 border border-slate-700/60 object-contain shrink-0"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        <div>
                          <div className="font-extrabold text-white text-sm group-hover:text-cyan-300 transition-colors">
                            ${item.symbol}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[110px]">
                            {item.name}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`text-sm font-black font-mono flex items-center justify-end gap-1 ${
                            isNegative
                              ? 'text-rose-400'
                              : isPositive
                              ? 'text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {isPositive ? '+' : ''}
                          {formatFlowNum(item.netFlowMillions)}M
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">Net Flow ETF</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 text-[10.5px] font-mono">
                      <div>
                        <div className="text-[9.5px] text-slate-500">Vào (Inflow)</div>
                        <div className="text-emerald-400 font-bold">
                          +${formatFlowNum(item.grossInflowMillions)}M
                        </div>
                      </div>
                      <div>
                        <div className="text-[9.5px] text-slate-500">Ra (Outflow)</div>
                        <div className="text-rose-400 font-bold">
                          -${formatFlowNum(item.grossOutflowMillions)}M
                        </div>
                      </div>
                    </div>

                    <div className="pt-1 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="truncate max-w-[140px]">
                        {item.binancePrice ? formatCryptoPrice(item.binancePrice) : item.statusText}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectToken?.(item.symbol);
                        }}
                        className="text-cyan-400 font-bold hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <Activity className="w-3 h-3" />
                        Live 10s
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* CHI TIẾT TỪNG QUỸ PHÁT HÀNH KHI CHỌN 1 ĐỒNG ETF */}
          {selectedItemDetail && (
            <div className="mt-3.5 p-4 rounded-xl border border-cyan-500/40 bg-gradient-to-r from-slate-950 via-[#0C1428] to-slate-950 text-xs shadow-2xl relative">
              <button
                onClick={() => setSelectedItemDetail(null)}
                className="absolute right-3 top-3 text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                ✕ Đóng
              </button>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-800 pr-16">
                <div className="flex items-center gap-3">
                  <img
                    src={getTokenLogoUrl(selectedItemDetail.symbol)}
                    alt={selectedItemDetail.symbol}
                    className="w-10 h-10 rounded-full bg-slate-900 p-0.5 border border-cyan-500/40 object-contain"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-extrabold text-white">
                        {selectedItemDetail.name} (${selectedItemDetail.symbol})
                      </h4>
                      <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono font-bold">
                        {selectedItemDetail.statusText}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Lưu ký: <strong className="text-slate-200">{selectedItemDetail.custodian}</strong>
                      {selectedItemDetail.lastReportedDate && (
                        <> • Phiên: <strong className="text-cyan-300">{selectedItemDetail.lastReportedDate}</strong></>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="px-3 py-1.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30 font-mono">
                    <span className="text-[10px] text-slate-400 block">Tổng Vào</span>
                    <strong className="text-emerald-400">+${formatFlowNum(selectedItemDetail.grossInflowMillions)}M</strong>
                  </div>
                  <div className="px-3 py-1.5 rounded-lg bg-rose-950/30 border border-rose-500/30 font-mono">
                    <span className="text-[10px] text-slate-400 block">Tổng Ra</span>
                    <strong className="text-rose-400">-${formatFlowNum(selectedItemDetail.grossOutflowMillions)}M</strong>
                  </div>
                  <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 font-mono">
                    <span className="text-[10px] text-slate-400 block">Dòng Ròng (Net)</span>
                    <strong className={selectedItemDetail.netFlowMillions >= 0 ? 'text-cyan-300' : 'text-rose-400'}>
                      {selectedItemDetail.netFlowMillions > 0 ? '+' : ''}
                      ${formatFlowNum(selectedItemDetail.netFlowMillions)}M
                    </strong>
                  </div>
                  {onSelectToken && (
                    <button
                      onClick={() => onSelectToken(selectedItemDetail.symbol)}
                      className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>Soi Live 10s</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {selectedItemDetail.fundBreakdown && selectedItemDetail.fundBreakdown.length > 0 ? (
                <div className="mt-3">
                  <div className="text-[11px] font-bold text-slate-300 mb-2 font-mono flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                    Chi tiết từng quỹ phát hành ({selectedItemDetail.fundBreakdown.length} quỹ):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {selectedItemDetail.fundBreakdown.map((f) => (
                      <div
                        key={f.ticker}
                        className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800/80 font-mono text-[11px] space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-extrabold text-cyan-300 mr-1.5 text-xs">{f.ticker}</span>
                            <span className="text-slate-400">{f.issuer}</span>
                          </div>
                          <span
                            className={`font-black ${
                              f.flowUsdMillions < 0
                                ? 'text-rose-400'
                                : f.flowUsdMillions > 0
                                ? 'text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {f.flowUsdMillions > 0 ? '+' : ''}
                            {formatFlowNum(f.flowUsdMillions)}M USD
                          </span>
                        </div>
                        {(f.livePrice !== undefined || f.turnoverUsd !== undefined) && (
                          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/60">
                            <span>
                              Giá cổ phiếu ETF: <strong className="text-white">${f.livePrice?.toFixed(2)}</strong>
                              {f.changePct !== undefined && (
                                <span className={f.changePct >= 0 ? ' text-emerald-400 ml-1' : ' text-rose-400 ml-1'}>
                                  ({f.changePct >= 0 ? '+' : ''}{f.changePct.toFixed(2)}%)
                                </span>
                              )}
                            </span>
                            {f.turnoverUsd ? <span>Vol: ${(f.turnoverUsd / 1e6).toFixed(0)}M</span> : null}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-3 text-[11px] text-slate-400 font-mono">
                  Các quỹ phát hành chính: {selectedItemDetail.primaryIssuers.join(' • ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export const EtfFlowTracker = React.memo(EtfFlowTrackerComponent);
export default EtfFlowTracker;
