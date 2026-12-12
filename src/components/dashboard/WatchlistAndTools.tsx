"use client";

import React, { useState, useMemo } from 'react';
import {
  Star,
  Calculator,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  Gauge,
  Coins,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { TokenItem, TokenIcon } from '@/components/TokenIcon';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import { analyzeMacroCoin } from '@/lib/macroFlowEngine';

export interface SentimentPayload {
  success: boolean;
  source: string;
  current: {
    value: number;
    classification: string;
    classificationVi: string;
    dateStr: string;
    deltaYesterday: number;
    delta7d: number;
    advice: string;
  };
  history: Array<{
    value: number;
    classificationVi: string;
    dateStr: string;
  }>;
}

interface WatchlistAndToolsProps {
  tokens: TokenItem[];
  watchlist: string[];
  onToggleWatch: (symbol: string) => void;
  onSelectToken: (token: TokenItem) => void;
  etfFlowMap?: Record<string, number>;
  sentiment?: SentimentPayload | null;
}

const VND_PER_USD = 25_500;

export function WatchlistAndTools({
  tokens,
  watchlist,
  onToggleWatch,
  onSelectToken,
  etfFlowMap,
  sentiment,
}: WatchlistAndToolsProps) {
  const [calcSymbol, setCalcSymbol] = useState<string>('BTC');
  const [capitalInput, setCapitalInput] = useState<string>('1000');
  const [currency, setCurrency] = useState<'USD' | 'VND'>('USD');
  const [horizon, setHorizon] = useState<'SHORT' | 'LONG'>('LONG');

  const watchedTokens = useMemo(() => {
    const set = new Set(watchlist.map((s) => s.toUpperCase()));
    return tokens.filter((t) => set.has(t.symbol.toUpperCase()));
  }, [tokens, watchlist]);

  const selectedCalcToken = useMemo(() => {
    return tokens.find((t) => t.symbol.toUpperCase() === calcSymbol.toUpperCase()) || tokens[0];
  }, [tokens, calcSymbol]);

  const calcMacro = useMemo(() => {
    if (!selectedCalcToken) return null;
    return analyzeMacroCoin(selectedCalcToken, etfFlowMap);
  }, [selectedCalcToken, etfFlowMap]);

  const calcMetrics = useMemo(() => {
    if (!selectedCalcToken || !calcMacro) return null;
    const rawNum = Math.max(0, parseFloat(capitalInput.replace(/,/g, '')) || 0);
    const capitalUSD = currency === 'USD' ? rawNum : rawNum / VND_PER_USD;
    const price = selectedCalcToken.globalAvgPrice || selectedCalcToken.basePrice || 1;
    const estTokens = capitalUSD / price;

    // 3 mức giải ngân DCA chuẩn Spot: 40% giá hiện tại, 35% chiết khấu -4%, 25% chiết khấu -8%
    const tranche1USD = capitalUSD * 0.4;
    const tranche2USD = capitalUSD * 0.35;
    const tranche3USD = capitalUSD * 0.25;
    const avgEntryPrice = price * (0.4 * 1 + 0.35 * 0.96 + 0.25 * 0.92);

    const isBuy = calcMacro.prediction.verdict === 'BUY';
    const expectedPct =
      horizon === 'SHORT'
        ? calcMacro.prediction.shortTermTargetPct
        : isBuy
        ? selectedCalcToken.symbol === 'BTC'
          ? 95
          : calcMacro.prediction.longTermTrend === 'MACRO_ALPHA_BUY'
          ? 145
          : 75
        : -25;

    const projectedValueUSD = capitalUSD * (1 + expectedPct / 100);
    const profitUSD = projectedValueUSD - capitalUSD;
    const stopLossRiskUSD = capitalUSD * 0.075;

    return {
      capitalUSD,
      capitalVND: capitalUSD * VND_PER_USD,
      price,
      estTokens,
      avgEntryPrice,
      tranche1USD,
      tranche2USD,
      tranche3USD,
      expectedPct,
      projectedValueUSD,
      profitUSD,
      profitVND: profitUSD * VND_PER_USD,
      stopLossRiskUSD,
    };
  }, [selectedCalcToken, calcMacro, capitalInput, currency, horizon]);

  const fgVal = sentiment?.current?.value ?? 52;
  const fgColor =
    fgVal <= 25
      ? 'text-rose-400'
      : fgVal <= 45
      ? 'text-amber-400'
      : fgVal <= 55
      ? 'text-slate-200'
      : fgVal <= 75
      ? 'text-emerald-400'
      : 'text-cyan-300';

  return (
    <div className="space-y-5">
      {/* 1. FEAR & GREED INDEX + TÂM LÝ THỊ TRƯỜNG 7 NGÀY */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0A1122] via-[#090F1E] to-[#0B1224] border border-cyan-500/30 p-4 sm:p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-slate-950 border border-cyan-500/40 flex flex-col items-center justify-center shrink-0 font-mono">
              <span className={`text-xl font-black leading-none ${fgColor}`}>{fgVal}</span>
              <span className="text-[9px] text-slate-500 mt-0.5">/100</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-cyan-400" />
                  CHỈ SỐ TÂM LÝ THỊ TRƯỜNG (FEAR & GREED INDEX)
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35">
                  {sentiment?.current?.classificationVi || 'Trung Lập'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                {sentiment?.current?.advice ||
                  'Đang đồng bộ chỉ số tâm lý thị trường Crypto từ Alternative.me API.'}
              </p>
            </div>
          </div>

          {/* 7-day mini spark bars */}
          {sentiment?.history && sentiment.history.length > 0 && (
            <div className="flex items-end gap-1.5 bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 shrink-0">
              {sentiment.history.map((d, i) => (
                <div key={i} className="flex flex-col items-center gap-1 w-8">
                  <span className="text-[9px] font-mono text-slate-300 font-bold">{d.value}</span>
                  <div className="w-4 h-12 bg-slate-900 rounded-sm flex items-end overflow-hidden">
                    <div
                      style={{ height: `${Math.max(12, d.value)}%` }}
                      className={`w-full rounded-t-sm ${
                        d.value <= 30
                          ? 'bg-rose-500'
                          : d.value <= 50
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                  </div>
                  <span className="text-[8.5px] font-mono text-slate-500">{d.dateStr}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. GRID 2 CỘT: WATCHLIST CÁ NHÂN & MÁY TÍNH DCA SPOT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* CỘT TRÁI: ⭐ DANH SÁCH THEO DÕI (WATCHLIST) */}
        <div className="rounded-2xl bg-[#090E1C]/95 border border-amber-500/30 p-4 sm:p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400">
                <Star className="w-4 h-4 fill-amber-400" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-black text-white">
                  DANH SÁCH THEO DÕI CỦA BẠN ({watchedTokens.length})
                </h3>
                <p className="text-[11px] text-slate-400">
                  Tự động lưu trên trình duyệt • Bấm vào bất kỳ coin nào để xem dòng tiền Live 10s
                </p>
              </div>
            </div>
          </div>

          {watchedTokens.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <Star className="w-7 h-7 text-slate-600 mx-auto" />
              <p className="text-xs font-bold text-slate-300">Chưa có đồng coin nào trong Watchlist</p>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                Hãy bấm biểu tượng ngôi sao ⭐ ở bất kỳ đồng coin nào để ghim vào đây theo dõi nhanh giá & dòng tiền cá mập.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {watchedTokens.map((coin) => {
                const isBuy = coin.status === 'BUY_SPOT';
                return (
                  <div
                    key={coin.id}
                    onClick={() => onSelectToken(coin)}
                    className="p-3 rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/50 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TokenIcon symbol={coin.symbol} className="w-8 h-8" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white text-sm group-hover:text-cyan-300 truncate">
                            {coin.name}
                          </span>
                          <span className="text-xs font-mono text-slate-400">({coin.symbol})</span>
                          <span
                            className={`text-[9.5px] px-1.5 py-0.5 rounded font-bold border ${
                              isBuy
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {isBuy ? 'MUA' : 'NÉ'}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          Net Flow:{' '}
                          <strong className={coin.netWhaleFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {coin.netWhaleFlow >= 0 ? `+$${coin.netWhaleFlow}M` : `-$${Math.abs(coin.netWhaleFlow)}M`}
                          </strong>{' '}
                          • Score: <strong className="text-cyan-300">{coin.spotScore}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right font-mono">
                        <div className="font-bold text-white text-sm">
                          {formatCryptoPrice(coin.globalAvgPrice || coin.basePrice)}
                        </div>
                        <div
                          className={`text-[11px] font-bold ${
                            coin.priceChange24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {coin.priceChange24h >= 0 ? `+${coin.priceChange24h}%` : `${coin.priceChange24h}%`}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatch(coin.symbol);
                        }}
                        title="Xóa khỏi Watchlist"
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 border border-slate-800 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CỘT PHẢI: 🧮 MÁY TÍNH VỐN DCA & LỢI NHUẬN DỰ KIẾN */}
        <div className="rounded-2xl bg-[#090E1C]/95 border border-cyan-500/30 p-4 sm:p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-400">
                <Calculator className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-black text-white">
                  MÁY TÍNH DCA SPOT & LỢI NHUẬN DỰ PHÓNG
                </h3>
                <p className="text-[11px] text-slate-400">
                  Tính số lượng coin mua được, chia 3 đợt DCA & ước tính lãi/lỗ theo USD / VNĐ
                </p>
              </div>
            </div>
          </div>

          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="text-slate-400 font-semibold block">Chọn đồng Coin:</label>
              <select
                value={calcSymbol}
                onChange={(e) => setCalcSymbol(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                {tokens.slice(0, 50).map((t) => (
                  <option key={t.id} value={t.symbol}>
                    {t.symbol} — {t.name} ({formatCryptoPrice(t.globalAvgPrice || t.basePrice)})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-slate-400 font-semibold">Số vốn đầu tư:</label>
                <div className="flex items-center bg-slate-950 rounded-lg border border-slate-800 p-0.5 text-[10px] font-mono">
                  <button
                    onClick={() => {
                      setCurrency('USD');
                      setCapitalInput('1000');
                    }}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      currency === 'USD' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                    }`}
                  >
                    USD
                  </button>
                  <button
                    onClick={() => {
                      setCurrency('VND');
                      setCapitalInput('25000000');
                    }}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      currency === 'VND' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                    }`}
                  >
                    VNĐ
                  </button>
                </div>
              </div>
              <input
                type="number"
                min="0"
                value={capitalInput}
                onChange={(e) => setCapitalInput(e.target.value)}
                placeholder={currency === 'USD' ? 'VD: 1000' : 'VD: 25000000'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono font-bold focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Horizon Selector */}
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setHorizon('SHORT')}
              className={`flex-1 py-2 rounded-xl border font-bold transition-all cursor-pointer ${
                horizon === 'SHORT'
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              ⚡ Kế hoạch Ngắn Hạn (1–7 ngày)
            </button>
            <button
              onClick={() => setHorizon('LONG')}
              className={`flex-1 py-2 rounded-xl border font-bold transition-all cursor-pointer ${
                horizon === 'LONG'
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              💎 Kế hoạch Dài Hạn (6–12 tháng)
            </button>
          </div>

          {/* Calculation Results */}
          {calcMetrics && selectedCalcToken && calcMacro && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-sans">Số lượng sở hữu ước tính</span>
                  <strong className="text-white text-sm block mt-0.5">
                    {calcMetrics.estTokens.toLocaleString('en-US', { maximumFractionDigits: 4 })} {selectedCalcToken.symbol}
                  </strong>
                  <span className="text-[10px] text-slate-500">
                    Vốn: ${calcMetrics.capitalUSD.toLocaleString('en-US', { maximumFractionDigits: 0 })} (≈ {(calcMetrics.capitalVND / 1_000_000).toFixed(1)} Tr VNĐ)
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-sans">
                    Dự phóng {horizon === 'SHORT' ? 'Ngắn hạn' : 'Dài hạn'} ({calcMetrics.expectedPct >= 0 ? '+' : ''}
                    {calcMetrics.expectedPct}%)
                  </span>
                  <strong
                    className={`text-sm block mt-0.5 ${
                      calcMetrics.profitUSD >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {calcMetrics.profitUSD >= 0 ? '+' : '-'}$
                    {Math.abs(calcMetrics.profitUSD).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </strong>
                  <span className="text-[10px] text-slate-400">
                    ≈ {calcMetrics.profitVND >= 0 ? '+' : '-'}
                    {(Math.abs(calcMetrics.profitVND) / 1_000_000).toFixed(1)} Triệu VNĐ
                  </span>
                </div>
              </div>

              {/* 3-Tranche DCA Split Plan */}
              <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/30 space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold text-cyan-300">
                  <span>Gợi ý chia 3 lệnh DCA chuẩn an toàn (40% / 35% / 25%):</span>
                  <span className="font-mono text-[10.5px] text-slate-300">
                    Giá TB: {formatCryptoPrice(calcMetrics.avgEntryPrice)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[10.5px]">
                  <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                    <span className="text-slate-400 block">Đợt 1 (40%)</span>
                    <strong className="text-white">${calcMetrics.tranche1USD.toFixed(0)}</strong>
                    <span className="text-emerald-400 block text-[9.5px]">@ {formatCryptoPrice(calcMetrics.price)}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                    <span className="text-slate-400 block">Đợt 2 (35%)</span>
                    <strong className="text-white">${calcMetrics.tranche2USD.toFixed(0)}</strong>
                    <span className="text-cyan-400 block text-[9.5px]">@ {formatCryptoPrice(calcMetrics.price * 0.96)}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                    <span className="text-slate-400 block">Đợt 3 (25%)</span>
                    <strong className="text-white">${calcMetrics.tranche3USD.toFixed(0)}</strong>
                    <span className="text-amber-400 block text-[9.5px]">@ {formatCryptoPrice(calcMetrics.price * 0.92)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-slate-400 pt-1">
                  <span>
                    Rủi ro Stop-Loss (-7.5%): <strong className="text-rose-400">-${calcMetrics.stopLossRiskUSD.toFixed(0)}</strong>
                  </span>
                  <button
                    onClick={() => onSelectToken(selectedCalcToken)}
                    className="text-cyan-400 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                  >
                    Xem Live 10s {selectedCalcToken.symbol} <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default WatchlistAndTools;

