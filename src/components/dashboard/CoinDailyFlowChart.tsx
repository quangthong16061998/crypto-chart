"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  RefreshCw,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  TrendingUp,
  Activity,
  Sparkles,
  Check,
  Calendar,
} from 'lucide-react';
import { TokenIcon, type TokenItem } from '@/components/TokenIcon';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { CapBadge } from './CapBadge';
import { useTheme } from '@/components/ThemeProvider';
import type { CoinDailyFlowResponse, DailyFlowPoint } from '@/app/api/coin-daily-flow/route';

/**
 * Icon minh họa CÁ VOI (Whale) vector SVG sắc nét — dùng cả trong UI lẫn vẽ trực tiếp trên biểu đồ
 */
export function WhaleBadgeIcon({
  size = 22,
  tone = 'in',
  className = '',
}: {
  size?: number;
  tone?: 'in' | 'out' | 'neutral';
  className?: string;
}) {
  const ring = tone === 'in' ? '#10b981' : tone === 'out' ? '#f43f5e' : '#38bdf8';
  const fillBg = tone === 'in' ? '#052e22' : tone === 'out' ? '#3b0a18' : '#082f49';
  const body = tone === 'in' ? '#34d399' : tone === 'out' ? '#fb7185' : '#38bdf8';
  const spout = tone === 'in' ? '#a7f3d0' : tone === 'out' ? '#fecdd3' : '#bae6fd';

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className}>
      <circle cx="18" cy="18" r="16.5" fill={fillBg} stroke={ring} strokeWidth="2.2" />
      {/* Tia nước phun đặc trưng của Cá Voi */}
      <path d="M16 11.2 C15.2 8.2 13 7.5 11.8 8.6" stroke={spout} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M17.2 11.2 C18 8.2 20.2 7.5 21.4 8.6" stroke={spout} strokeWidth="1.5" strokeLinecap="round" />
      {/* Thân Cá Voi uốn lượn + Đuôi chữ V */}
      <path
        d="M8.5 20.2 C8.5 14.8 13.5 12.2 18.8 12.8 C22.5 13.2 24.4 16 25.5 18.3 C26.6 17.5 28 15.8 29.5 15.4 C29.2 17.4 28.4 18.8 27.2 19.6 C28.6 20.1 29.6 21.1 30 22.4 C28 22.5 26.2 21.9 24.8 20.8 C22.6 23.2 19 24.6 14.5 24.6 C10.8 24.6 8.5 22.8 8.5 20.2 Z"
        fill={body}
      />
      {/* Bụng sáng + Mắt */}
      <path d="M9.6 21.4 C11.4 23 14.2 23.6 17.4 23.4 C15.8 22 13.5 21.5 9.6 21.4 Z" fill={spout} fillOpacity="0.65" />
      <circle cx="13.2" cy="18.3" r="1.25" fill="#0f172a" />
      <circle cx="13.5" cy="18.0" r="0.4" fill="#ffffff" />
    </svg>
  );
}

/**
 * Icon minh họa CÁ MẬP (Shark) vector SVG sắc nét — dùng cả trong UI lẫn vẽ trực tiếp trên biểu đồ
 */
export function SharkBadgeIcon({
  size = 22,
  tone = 'in',
  className = '',
}: {
  size?: number;
  tone?: 'in' | 'out' | 'neutral';
  className?: string;
}) {
  const ring = tone === 'in' ? '#06b6d4' : tone === 'out' ? '#fb7185' : '#f59e0b';
  const fillBg = tone === 'in' ? '#083344' : tone === 'out' ? '#3b0a18' : '#3b1d06';
  const body = tone === 'in' ? '#22d3ee' : tone === 'out' ? '#fda4af' : '#fbbf24';
  const fin = tone === 'in' ? '#a5f3fc' : tone === 'out' ? '#ffe4e6' : '#fef3c7';

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className}>
      <circle cx="18" cy="18" r="16.5" fill={fillBg} stroke={ring} strokeWidth="2.2" />
      {/* Vây lưng tam giác sắc nhọn + Thân Cá Mập lướt sóng */}
      <path
        d="M7.5 20.8 C10.4 17.2 14.2 15.6 17.5 15.5 L19.2 9.4 C21 11.4 22.1 13.5 22.4 15.6 C24.6 16.2 26.5 17.4 28.4 15.4 L27.4 19.6 L29.4 23.2 C27 22.5 25.4 21.6 24.4 20.6 C21.8 22.6 18.2 23.6 13.6 23.2 L10.2 24.4 L11.4 22.2 C9.6 21.9 8.2 21.4 7.5 20.8 Z"
        fill={body}
      />
      {/* Mang cá mập & Mắt sắc */}
      <path d="M16.2 18.4 L15.7 20.6 M17.7 18.3 L17.3 20.6 M19.2 18.4 L18.9 20.5" stroke={fillBg} strokeWidth="1.05" strokeLinecap="round" />
      <circle cx="12.2" cy="18.6" r="1.15" fill="#0f172a" />
      <path d="M9.4 21.2 L13.8 21.6" stroke={fin} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Vẽ trực tiếp hình Cá Voi (Whale) SVG bên trong coordinate space của Recharts
 */
function renderChartWhaleMarker(cx: number, cy: number, side: 'IN' | 'OUT', stemTargetY: number) {
  const isIn = side === 'IN';
  const ring = isIn ? '#10b981' : '#f43f5e';
  const bg = isIn ? '#052e22' : '#450a1a';
  const body = isIn ? '#34d399' : '#fb7185';
  const accent = isIn ? '#a7f3d0' : '#fecdd3';

  return (
    <g key={`whale-${cx}-${cy}`} className="pointer-events-none">
      {/* Đường nối mảnh từ ghim xuống đỉnh cột */}
      <line
        x1={cx}
        y1={isIn ? cy + 12 : cy - 12}
        x2={cx}
        y2={stemTargetY}
        stroke={ring}
        strokeWidth={1.4}
        strokeDasharray="2 2"
        strokeOpacity={0.85}
      />
      {/* Vòng hào quang */}
      <circle cx={cx} cy={cy} r={14.5} fill={ring} fillOpacity={0.18} />
      <circle cx={cx} cy={cy} r={11.5} fill={bg} stroke={ring} strokeWidth={2} />
      {/* Artwork Cá Voi căn giữa (scale ~0.68 từ hệ 36x36) */}
      <g transform={`translate(${cx - 12.2}, ${cy - 12.2}) scale(0.68)`}>
        <path d="M16 11.2 C15.2 8.2 13 7.5 11.8 8.6" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M17.2 11.2 C18 8.2 20.2 7.5 21.4 8.6" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M8.5 20.2 C8.5 14.8 13.5 12.2 18.8 12.8 C22.5 13.2 24.4 16 25.5 18.3 C26.6 17.5 28 15.8 29.5 15.4 C29.2 17.4 28.4 18.8 27.2 19.6 C28.6 20.1 29.6 21.1 30 22.4 C28 22.5 26.2 21.9 24.8 20.8 C22.6 23.2 19 24.6 14.5 24.6 C10.8 24.6 8.5 22.8 8.5 20.2 Z"
          fill={body}
        />
        <circle cx="13.2" cy="18.3" r="1.4" fill="#0f172a" />
      </g>
    </g>
  );
}

/**
 * Vẽ trực tiếp hình Cá Mập (Shark) SVG bên trong coordinate space của Recharts
 */
function renderChartSharkMarker(cx: number, cy: number, side: 'IN' | 'OUT', stemTargetY: number) {
  const isIn = side === 'IN';
  const ring = isIn ? '#06b6d4' : '#fb7185';
  const bg = isIn ? '#083344' : '#450a1a';
  const body = isIn ? '#22d3ee' : '#fda4af';

  return (
    <g key={`shark-${cx}-${cy}`} className="pointer-events-none">
      <line
        x1={cx}
        y1={isIn ? cy + 11 : cy - 11}
        x2={cx}
        y2={stemTargetY}
        stroke={ring}
        strokeWidth={1.3}
        strokeDasharray="2 2"
        strokeOpacity={0.85}
      />
      <circle cx={cx} cy={cy} r={13} fill={ring} fillOpacity={0.16} />
      <circle cx={cx} cy={cy} r={10.5} fill={bg} stroke={ring} strokeWidth={1.85} />
      {/* Artwork Cá Mập căn giữa */}
      <g transform={`translate(${cx - 11.4}, ${cy - 11.4}) scale(0.63)`}>
        <path
          d="M7.5 20.8 C10.4 17.2 14.2 15.6 17.5 15.5 L19.2 9.4 C21 11.4 22.1 13.5 22.4 15.6 C24.6 16.2 26.5 17.4 28.4 15.4 L27.4 19.6 L29.4 23.2 C27 22.5 25.4 21.6 24.4 20.6 C21.8 22.6 18.2 23.6 13.6 23.2 L10.2 24.4 L11.4 22.2 C9.6 21.9 8.2 21.4 7.5 20.8 Z"
          fill={body}
        />
        <circle cx="12.2" cy="18.6" r="1.4" fill="#0f172a" />
      </g>
    </g>
  );
}

function formatCompactUSD(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) return `$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(abs / 1_000).toFixed(0)}K`;
  return `$${abs.toFixed(0)}`;
}

interface CoinDailyFlowChartProps {
  tokens?: TokenItem[];
  initialSymbol?: string;
  lockedSymbol?: string;
  lockedPrice?: number;
  compact?: boolean;
  onSelectToken?: (symbol: string) => void;
}

const QUICK_POPULAR_SYMBOLS = ['BTC', 'ETH', 'SOL', 'BNB', 'SUI', 'NEAR', 'LINK', 'XRP', 'HYPE', 'PEPE', 'RENDER', 'XPL'];

export function CoinDailyFlowChart({
  tokens = [],
  initialSymbol = 'BTC',
  lockedSymbol,
  lockedPrice,
  compact = false,
  onSelectToken,
}: CoinDailyFlowChartProps) {
  const { isLight } = useTheme();
  const [symbol, setSymbol] = useState<string>((lockedSymbol || initialSymbol).toUpperCase());
  const [days, setDays] = useState<14 | 30 | 60 | 90>(30);
  const [chartMode, setChartMode] = useState<'NET' | 'SPLIT'>('NET');
  const [showWhales, setShowWhales] = useState(true);
  const [showSharks, setShowSharks] = useState(true);
  const [showPriceLine, setShowPriceLine] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const [data, setData] = useState<CoinDailyFlowResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lockedSymbol) {
      setSymbol(lockedSymbol.toUpperCase());
    } else if (initialSymbol) {
      setSymbol(initialSymbol.toUpperCase());
    }
  }, [lockedSymbol, initialSymbol]);

  const activeTokenObj = useMemo(() => {
    return tokens.find((t) => t.symbol.toUpperCase() === symbol.toUpperCase());
  }, [tokens, symbol]);

  const priceHint = lockedPrice || activeTokenObj?.globalAvgPrice || activeTokenObj?.basePrice || 0;

  const fetchChartData = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          symbol,
          days: String(days),
        });
        if (priceHint > 0) params.set('price', String(priceHint));
        if (forceRefresh) params.set('refresh', 'true');

        const res = await fetch(`/api/coin-daily-flow?${params.toString()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error('Không thể tải biểu đồ dòng tiền theo ngày');
        const json: CoinDailyFlowResponse = await res.json();
        if (json.success) {
          setData(json);
          setError(null);
        }
      } catch (err: any) {
        setError(err?.message || 'Lỗi tải dữ liệu biểu đồ');
      } finally {
        setLoading(false);
      }
    },
    [symbol, days, priceHint]
  );

  useEffect(() => {
    fetchChartData(false);
  }, [fetchChartData]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tokens.slice(0, 12);
    return tokens
      .filter(
        (t) =>
          t.symbol.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [tokens, searchQuery]);

  // Chuẩn bị dữ liệu chart (giữ số triệu USD cho trục Y gọn gàng)
  const chartData = useMemo(() => {
    return (data?.days || []).map((d) => ({
      ...d,
      inflowM: +(d.inflowUSD / 1_000_000).toFixed(2),
      outflowNegM: -+(d.outflowUSD / 1_000_000).toFixed(2),
      outflowPosM: +(d.outflowUSD / 1_000_000).toFixed(2),
      netFlowM: +(d.netFlowUSD / 1_000_000).toFixed(2),
    }));
  }, [data]);

  const notableEvents = useMemo(() => {
    return [...(data?.days || [])]
      .filter((d) => d.whaleEvent || d.sharkEvent)
      .reverse()
      .slice(0, 10);
  }, [data]);

  const axisColor = isLight ? '#475569' : '#94a3b8';
  const gridColor = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.12)';

  // Custom Bar Shape cho chế độ NET (Vào Xanh / Ra Đỏ + gắn ảnh Cá Voi / Cá Mập trực tiếp trên cột)
  const renderNetFlowBar = useCallback(
    (props: any) => {
      const { x, y, width, height, payload } = props;
      if (typeof x !== 'number' || typeof y !== 'number' || typeof width !== 'number' || typeof height !== 'number') {
        return <g />;
      }
      const isPositive = (payload?.netFlowM ?? 0) >= 0;
      const topY = height >= 0 ? y : y + height;
      const bottomY = height >= 0 ? y + height : y;
      const absH = Math.max(2, Math.abs(height));
      const cx = x + width / 2;

      const hasWhale = showWhales && Boolean(payload?.whaleEvent);
      const hasShark = showSharks && Boolean(payload?.sharkEvent);

      // Vị trí vẽ ảnh Cá Voi / Cá Mập tránh đè nhau
      const firstPinY = isPositive ? topY - 19 : bottomY + 19;
      const secondPinY = isPositive ? topY - 43 : bottomY + 43;
      const stemY = isPositive ? topY : bottomY;

      return (
        <g>
          <rect
            x={x}
            y={topY}
            width={Math.max(3, width)}
            height={absH}
            rx={3}
            ry={3}
            fill={isPositive ? 'url(#netGreenBarGrad)' : 'url(#netRedBarGrad)'}
            stroke={isPositive ? '#34d399' : '#fb7185'}
            strokeWidth={hasWhale || hasShark ? 1.2 : 0.4}
            fillOpacity={hasWhale || hasShark ? 1 : 0.82}
          />
          {hasWhale &&
            renderChartWhaleMarker(cx, firstPinY, payload.whaleEvent, stemY)}
          {hasShark &&
            renderChartSharkMarker(
              cx,
              hasWhale ? secondPinY : firstPinY,
              payload.sharkEvent,
              hasWhale ? (isPositive ? firstPinY - 12 : firstPinY + 12) : stemY
            )}
        </g>
      );
    },
    [showWhales, showSharks]
  );

  // Custom Bar Shape cho chế độ SPLIT (Cột Vào Xanh — gắn ảnh Cá Voi/Cá Mập khi có sự kiện IN)
  const renderSplitInflowBar = useCallback(
    (props: any) => {
      const { x, y, width, height, payload } = props;
      if (typeof x !== 'number' || typeof y !== 'number') return <g />;
      const absH = Math.max(2, Math.abs(height || 0));
      const topY = height >= 0 ? y : y + height;
      const cx = x + width / 2;
      const hasWhaleIn = showWhales && payload?.whaleEvent === 'IN';
      const hasSharkIn = showSharks && payload?.sharkEvent === 'IN';

      return (
        <g>
          <rect
            x={x}
            y={topY}
            width={Math.max(2, width)}
            height={absH}
            rx={2.5}
            fill="url(#netGreenBarGrad)"
            fillOpacity={0.9}
          />
          {hasWhaleIn && renderChartWhaleMarker(cx, topY - 18, 'IN', topY)}
          {hasSharkIn &&
            renderChartSharkMarker(
              cx,
              hasWhaleIn ? topY - 42 : topY - 18,
              'IN',
              hasWhaleIn ? topY - 30 : topY
            )}
        </g>
      );
    },
    [showWhales, showSharks]
  );

  const renderSplitOutflowBar = useCallback(
    (props: any) => {
      const { x, y, width, height, payload } = props;
      if (typeof x !== 'number' || typeof y !== 'number') return <g />;
      const absH = Math.max(2, Math.abs(height || 0));
      const topY = height >= 0 ? y : y + height;
      const cx = x + width / 2;
      const hasWhaleOut = showWhales && payload?.whaleEvent === 'OUT';
      const hasSharkOut = showSharks && payload?.sharkEvent === 'OUT';

      return (
        <g>
          <rect
            x={x}
            y={topY}
            width={Math.max(2, width)}
            height={absH}
            rx={2.5}
            fill="url(#netRedBarGrad)"
            fillOpacity={0.9}
          />
          {hasWhaleOut && renderChartWhaleMarker(cx, topY - 18, 'OUT', topY)}
          {hasSharkOut &&
            renderChartSharkMarker(
              cx,
              hasWhaleOut ? topY - 42 : topY - 18,
              'OUT',
              hasWhaleOut ? topY - 30 : topY
            )}
        </g>
      );
    },
    [showWhales, showSharks]
  );

  return (
    <div
      className={`rounded-2xl border border-cyan-500/30 bg-gradient-to-b from-[#0B1122]/95 via-[#090E1C]/95 to-[#060914]/95 ${
        compact ? 'p-3.5 sm:p-4' : 'p-4 sm:p-6'
      } shadow-2xl space-y-4`}
    >
      {/* 1. HEADER & COIN SWITCHER */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3.5 border-b border-slate-800/80">
        <div className="flex items-center gap-3 min-w-0">
          <TokenIcon symbol={symbol} className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                Biểu Đồ Dòng Tiền Ngày: <span className="text-cyan-300">{activeTokenObj?.name || symbol}</span>{' '}
                <span className="font-mono text-slate-400">({symbol})</span>
              </h2>
              <CapBadge symbol={symbol} basePrice={data?.summary.latestPrice || priceHint} />
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <Activity className="w-3 h-3" />
                {data?.source || 'Đang kết nối 1D...'}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-0.5 flex-wrap">
              <span className="text-white font-black text-sm">
                {formatCryptoPrice(data?.summary.latestPrice || priceHint)}
              </span>
              {data?.summary && (
                <span
                  className={`font-bold ${
                    data.summary.periodChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {data.summary.periodChangePct >= 0 ? '+' : ''}
                  {data.summary.periodChangePct}% ({days} ngày)
                </span>
              )}
              <span className="hidden sm:inline text-slate-500">•</span>
              <span className="hidden sm:inline text-slate-400">
                Xanh = Tiền Vào Gom • Đỏ = Tiền Ra Xả • Ảnh Cá Voi & Cá Mập hiển thị trực tiếp trên nến ngày
              </span>
            </div>
          </div>
        </div>

        {/* Controls: Timeframe & Refresh */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-mono">
            {([14, 30, 60, 90] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  days === d
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {d}D
              </button>
            ))}
          </div>

          <button
            onClick={() => fetchChartData(true)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-cyan-300 text-xs font-bold cursor-pointer disabled:opacity-50"
            title="Cập nhật dữ liệu biểu đồ ngay lập tức"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Cập nhật</span>
          </button>
        </div>
      </div>

      {/* 2. THANH CHỌN COIN NHANH (Chỉ hiện khi dùng chế độ toàn màn hình không bị khóa) */}
      {!lockedSymbol && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-950/85 border border-slate-800">
          {/* Search box across all 300 coins */}
          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bất kỳ coin nào (Top 300)..."
              className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-400 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            {searchOpen && searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[#0B1120] border border-cyan-500/40 shadow-2xl overflow-hidden z-40 max-h-64 overflow-y-auto divide-y divide-slate-800/70">
                {searchMatches.map((c) => (
                  <button
                    key={c.symbol}
                    onMouseDown={() => {
                      setSymbol(c.symbol.toUpperCase());
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="w-full px-3 py-2 flex items-center justify-between hover:bg-slate-800/80 text-left cursor-pointer text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <TokenIcon symbol={c.symbol} className="w-5 h-5" />
                      <span className="font-bold text-white truncate">{c.symbol}</span>
                      <span className="text-slate-400 truncate text-[11px]">{c.name}</span>
                    </div>
                    <span className="font-mono text-[10.5px] text-cyan-300 shrink-0">
                      #{c.marketCapRank || '—'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Popular Coin Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 lg:pb-0">
            <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-0.5">Nhanh:</span>
            {QUICK_POPULAR_SYMBOLS.map((sym) => {
              const active = symbol === sym;
              return (
                <button
                  key={sym}
                  onClick={() => setSymbol(sym)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <TokenIcon symbol={sym} className="w-3.5 h-3.5" />
                  <span>{sym}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. 4 THẺ CHỈ SỐ TỔNG HỢP DÒNG TIỀN & SỰ KIỆN CÁ VOI / CÁ MẬP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono text-xs">
        <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/30 space-y-0.5">
          <div className="text-[10.5px] font-sans font-bold text-emerald-300 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
              TIỀN VÀO ({days}D)
            </span>
            <span>{data?.summary.inflowPct ?? 50}%</span>
          </div>
          <div className="text-base sm:text-lg font-black text-emerald-400">
            +{formatCompactUSD(data?.summary.totalInflowUSD ?? 0)}
          </div>
          <div className="text-[10px] text-slate-400">
            {data?.summary.greenDays ?? 0} phiên dòng tiền ròng xanh
          </div>
        </div>

        <div className="p-3 rounded-xl bg-rose-950/25 border border-rose-500/30 space-y-0.5">
          <div className="text-[10.5px] font-sans font-bold text-rose-300 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
              TIỀN RA ({days}D)
            </span>
            <span>{data?.summary.outflowPct ?? 50}%</span>
          </div>
          <div className="text-base sm:text-lg font-black text-rose-400">
            -{formatCompactUSD(data?.summary.totalOutflowUSD ?? 0)}
          </div>
          <div className="text-[10px] text-slate-400">
            {data?.summary.redDays ?? 0} phiên dòng tiền ròng đỏ
          </div>
        </div>

        <div className="p-3 rounded-xl bg-cyan-950/25 border border-cyan-500/30 space-y-0.5">
          <div className="text-[10.5px] font-sans font-bold text-cyan-300 flex items-center gap-1.5">
            <WhaleBadgeIcon size={18} tone="in" />
            <span>CÁ VOI TRÊN CHART</span>
          </div>
          <div className="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <span className="text-emerald-400">{data?.summary.whaleInDays ?? 0} vào</span>
            <span className="text-slate-600 text-xs">/</span>
            <span className="text-rose-400">{data?.summary.whaleOutDays ?? 0} ra</span>
          </div>
          <div className="text-[10px] text-slate-400">Biểu tượng Cá Voi ≥ $1M đột biến</div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/25 border border-indigo-500/30 space-y-0.5">
          <div className="text-[10.5px] font-sans font-bold text-indigo-300 flex items-center gap-1.5">
            <SharkBadgeIcon size={18} tone="in" />
            <span>CÁ MẬP TRÊN CHART</span>
          </div>
          <div className="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <span className="text-cyan-300">{data?.summary.sharkInDays ?? 0} vào</span>
            <span className="text-slate-600 text-xs">/</span>
            <span className="text-rose-400">{data?.summary.sharkOutDays ?? 0} ra</span>
          </div>
          <div className="text-[10px] text-slate-400">Biểu tượng Cá Mập Smart Money</div>
        </div>
      </div>

      {/* 4. THANH CÔNG CỤ CHẾ ĐỘ BIỂU ĐỒ & CHÚ THÍCH ẢNH CÁ VOI / CÁ MẬP */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setChartMode('NET')}
            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
              chartMode === 'NET'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Ròng (Vào Xanh / Ra Đỏ)</span>
          </button>
          <button
            onClick={() => setChartMode('SPLIT')}
            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
              chartMode === 'SPLIT'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Song Song Vào vs Ra</span>
          </button>
        </div>

        {/* Toggle Icons Legend */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowWhales((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              showWhales
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            <WhaleBadgeIcon size={17} tone="in" />
            <span>Ảnh Cá Voi</span>
            {showWhales && <Check className="w-3 h-3" />}
          </button>

          <button
            onClick={() => setShowSharks((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              showSharks
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            <SharkBadgeIcon size={17} tone="in" />
            <span>Ảnh Cá Mập</span>
            {showSharks && <Check className="w-3 h-3" />}
          </button>

          <button
            onClick={() => setShowPriceLine((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              showPriceLine
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Đường Giá</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* 5. MAIN RECHARTS CANVAS WITH EMBEDDED WHALE & SHARK SVG ARTWORK */}
      <div className="rounded-2xl bg-slate-950/90 border border-slate-800/90 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px] font-mono text-slate-400">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              Dòng tiền Vào (Xanh)
            </span>
            <span className="flex items-center gap-1.5 text-rose-400 font-bold">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              Dòng tiền Ra (Đỏ)
            </span>
            <span className="flex items-center gap-1 text-emerald-300">
              <WhaleBadgeIcon size={16} tone="in" /> Cá Voi Vào
            </span>
            <span className="flex items-center gap-1 text-rose-300">
              <WhaleBadgeIcon size={16} tone="out" /> Cá Voi Ra
            </span>
            <span className="flex items-center gap-1 text-cyan-300">
              <SharkBadgeIcon size={16} tone="in" /> Cá Mập Vào
            </span>
            <span className="flex items-center gap-1 text-rose-300">
              <SharkBadgeIcon size={16} tone="out" /> Cá Mập Ra
            </span>
          </div>
          {showPriceLine && (
            <span className="flex items-center gap-1.5 text-amber-400 font-bold">
              <span className="w-3.5 h-0.5 bg-amber-400 rounded-full" />
              Giá đóng cửa (USD)
            </span>
          )}
        </div>

        <div className={compact ? 'h-[320px] w-full' : 'h-[400px] sm:h-[440px] w-full'}>
          {loading && chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-400 text-xs font-mono">
              Đang tải biểu đồ dòng tiền theo ngày cho {symbol}...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{ top: 52, right: 12, left: -4, bottom: 44 }}
              >
                <defs>
                  <linearGradient id="netGreenBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.85} />
                  </linearGradient>
                  <linearGradient id="netRedBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#be123c" stopOpacity={1} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />

                <XAxis
                  dataKey="shortDate"
                  tick={{ fill: axisColor, fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={10}
                />

                <YAxis
                  yAxisId="flow"
                  tick={{ fill: axisColor, fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v > 0 ? '+' : ''}${Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}B` : `${v}M`}`}
                />

                {showPriceLine && (
                  <YAxis
                    yAxisId="price"
                    orientation="right"
                    domain={['auto', 'auto']}
                    tick={{ fill: isLight ? '#b45309' : '#fbbf24', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={62}
                    tickFormatter={(v) => formatCryptoPrice(Number(v))}
                  />
                )}

                <ReferenceLine yAxisId="flow" y={0} stroke={isLight ? '#94a3b8' : '#475569'} strokeWidth={1.3} />

                <Tooltip
                  cursor={{ fill: isLight ? 'rgba(2,132,199,0.08)' : 'rgba(56,189,248,0.08)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as DailyFlowPoint & { netFlowM: number };
                    const isGreen = pt.netFlowUSD >= 0;
                    return (
                      <div
                        className={`rounded-2xl p-3 border shadow-2xl text-xs font-mono space-y-2 max-w-[290px] ${
                          isLight
                            ? 'bg-white/98 border-slate-300 text-slate-900'
                            : 'bg-[#080E1E]/95 border-cyan-500/45 text-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 border-b border-slate-700/30 pb-1.5">
                          <span className="font-extrabold flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                            {pt.date}
                          </span>
                          <span
                            className={`font-extrabold ${
                              pt.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatCryptoPrice(pt.close)} ({pt.changePct >= 0 ? '+' : ''}
                            {pt.changePct}%)
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                            <span className="text-[9.5px] text-slate-400 block">Tiền Vào (Xanh)</span>
                            <strong className="text-emerald-400">+{formatCompactUSD(pt.inflowUSD)}</strong>
                          </div>
                          <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25">
                            <span className="text-[9.5px] text-slate-400 block">Tiền Ra (Đỏ)</span>
                            <strong className="text-rose-400">-{formatCompactUSD(pt.outflowUSD)}</strong>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-0.5">
                          <span className="text-slate-400">Dòng Ròng Ngày:</span>
                          <strong className={isGreen ? 'text-emerald-400 text-sm' : 'text-rose-400 text-sm'}>
                            {isGreen ? '+' : '-'}
                            {formatCompactUSD(Math.abs(pt.netFlowUSD))}
                          </strong>
                        </div>

                        <div className="flex items-center justify-between text-[10.5px] text-slate-400">
                          <span>Tỷ lệ Mua: {pt.buyRatioPct}%</span>
                          <span>Vol: {pt.volRatio}x TB</span>
                        </div>

                        {(pt.whaleEvent || pt.sharkEvent) && (
                          <div className="pt-1.5 border-t border-slate-700/30 space-y-1.5 font-sans">
                            {pt.whaleEvent && (
                              <div className="flex items-center gap-2 text-[11px] font-bold">
                                <WhaleBadgeIcon size={20} tone={pt.whaleEvent === 'IN' ? 'in' : 'out'} />
                                <span className={pt.whaleEvent === 'IN' ? 'text-emerald-400' : 'text-rose-400'}>
                                  {pt.whaleEvent === 'IN'
                                    ? `Cá Voi GOM mạnh (+${formatCompactUSD(pt.whaleVolumeUSD)})`
                                    : `Cá Voi XẢ mạnh (-${formatCompactUSD(pt.whaleVolumeUSD)})`}
                                </span>
                              </div>
                            )}
                            {pt.sharkEvent && (
                              <div className="flex items-center gap-2 text-[11px] font-bold">
                                <SharkBadgeIcon size={20} tone={pt.sharkEvent === 'IN' ? 'in' : 'out'} />
                                <span className={pt.sharkEvent === 'IN' ? 'text-cyan-300' : 'text-rose-400'}>
                                  {pt.sharkEvent === 'IN'
                                    ? `Cá Mập Đẩy Tiền Vào (+${formatCompactUSD(pt.sharkVolumeUSD)})`
                                    : `Cá Mập Rút Tiền Ra (-${formatCompactUSD(pt.sharkVolumeUSD)})`}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  }}
                />

                {chartMode === 'NET' ? (
                  <Bar
                    yAxisId="flow"
                    dataKey="netFlowM"
                    maxBarSize={28}
                    shape={renderNetFlowBar}
                    isAnimationActive={false}
                  />
                ) : (
                  <>
                    <Bar
                      yAxisId="flow"
                      dataKey="inflowM"
                      maxBarSize={16}
                      shape={renderSplitInflowBar}
                      isAnimationActive={false}
                    />
                    <Bar
                      yAxisId="flow"
                      dataKey="outflowPosM"
                      maxBarSize={16}
                      shape={renderSplitOutflowBar}
                      isAnimationActive={false}
                    />
                  </>
                )}

                {showPriceLine && (
                  <Line
                    yAxisId="price"
                    type="monotone"
                    dataKey="close"
                    stroke={isLight ? '#d97706' : '#fbbf24'}
                    strokeWidth={2.2}
                    dot={false}
                    activeDot={{ r: 4.5, fill: '#fbbf24', stroke: '#ffffff', strokeWidth: 1.5 }}
                    isAnimationActive={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 6. NHẬT KÝ CÁC NGÀY CÁ VOI & CÁ MẬP VÀO / RA TRÊN BIỂU ĐỒ */}
      {notableEvents.length > 0 && (
        <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold text-white flex items-center gap-2">
              <WhaleBadgeIcon size={20} tone="in" />
              <SharkBadgeIcon size={20} tone="in" />
              <span>Dấu Chân Cá Voi & Cá Mập Gần Nhất Trên Biểu Đồ {symbol}</span>
            </span>
            {onSelectToken && !lockedSymbol && (
              <button
                onClick={() => onSelectToken(symbol)}
                className="text-cyan-400 hover:underline font-bold text-[11px] cursor-pointer"
              >
                Mở sổ lệnh Live 10s {symbol} →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {notableEvents.slice(0, compact ? 4 : 8).map((ev) => {
              const isGreen = ev.netFlowUSD >= 0;
              return (
                <div
                  key={ev.date}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 text-xs ${
                    isGreen
                      ? 'bg-emerald-950/20 border-emerald-500/25'
                      : 'bg-rose-950/20 border-rose-500/25'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      {ev.whaleEvent && (
                        <WhaleBadgeIcon size={24} tone={ev.whaleEvent === 'IN' ? 'in' : 'out'} />
                      )}
                      {ev.sharkEvent && (
                        <SharkBadgeIcon size={24} tone={ev.sharkEvent === 'IN' ? 'in' : 'out'} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <strong className="text-white">{ev.date}</strong>
                        <span className="text-slate-400">@ {formatCryptoPrice(ev.close)}</span>
                        <span className={ev.changePct >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          ({ev.changePct >= 0 ? '+' : ''}
                          {ev.changePct}%)
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 truncate">{ev.eventNote}</p>
                    </div>
                  </div>

                  <div className="text-right font-mono shrink-0">
                    <div className={`font-extrabold ${isGreen ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isGreen ? '+' : '-'}
                      {formatCompactUSD(Math.abs(ev.netFlowUSD))}
                    </div>
                    <div className="text-[10px] text-slate-500">Vol {ev.volRatio}x</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default CoinDailyFlowChart;
