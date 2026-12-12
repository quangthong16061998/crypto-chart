"use client";

import React, { useMemo } from 'react';
import {
  Scale,
  Trophy,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Sparkles,
  PieChart,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { TokenIcon } from '@/components/TokenIcon';
import { formatCryptoPrice } from '@/lib/priceFormatter';
import {
  MacroCoinAnalysis,
  compareLongTermCoins,
} from '@/lib/macroFlowEngine';

interface LongTermComparatorProps {
  allCoins: MacroCoinAnalysis[];
  selectedSymbols: string[];
  onChangeSymbols: (symbols: string[]) => void;
  onSelectSymbol: (symbol: string) => void;
}

const PRESET_BATTLES = [
  { label: 'BTC vs ETH vs SOL', symbols: ['BTC', 'ETH', 'SOL'] },
  { label: 'SOL vs SUI vs NEAR', symbols: ['SOL', 'SUI', 'NEAR'] },
  { label: 'BTC vs LINK vs ARB', symbols: ['BTC', 'LINK', 'ARB'] },
  { label: 'ETH vs BNB vs XRP', symbols: ['ETH', 'BNB', 'XRP'] },
];

export function LongTermComparator({
  allCoins,
  selectedSymbols,
  onChangeSymbols,
  onSelectSymbol,
}: LongTermComparatorProps) {
  const coinOptions = useMemo(() => {
    return [...allCoins]
      .filter((c) => c.isSpot)
      .sort((a, b) => b.prediction.macroScore - a.prediction.macroScore);
  }, [allCoins]);

  const selectedAnalyses = useMemo(() => {
    const result: MacroCoinAnalysis[] = [];
    for (const sym of selectedSymbols) {
      const found = allCoins.find((c) => c.symbol.toUpperCase() === sym.toUpperCase());
      if (found) result.push(found);
    }
    return result;
  }, [allCoins, selectedSymbols]);

  const comparison = useMemo(() => {
    return compareLongTermCoins(selectedAnalyses);
  }, [selectedAnalyses]);

  const handleSlotChange = (slotIdx: number, newSymbol: string) => {
    const next = [...selectedSymbols];
    next[slotIdx] = newSymbol;
    // Đảm bảo không trùng nhau nếu chọn lại
    const unique = Array.from(new Set(next.filter(Boolean)));
    if (unique.length >= 2) {
      onChangeSymbols(unique);
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#0A1324]/95 via-[#070E1B]/95 to-slate-950 border border-cyan-500/35 p-4 sm:p-5 shadow-2xl space-y-4">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400">
              <Scale className="w-4 h-4" />
            </span>
            <h3 className="text-sm sm:text-base font-black text-white tracking-wide">
              SO SÁNH DÀI HẠN: NÊN MUA ĐỒNG NÀO HƠN?
            </h3>
            <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
              PHÂN TÍCH TĂNG / GIẢM & CHIA VỐN
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Chọn 2–3 đồng coin bất kỳ để hệ thống chấm điểm dòng tiền cá mập, độ an toàn cung lưu hành & kết luận dứt khoát nên ưu tiên mua đồng nào hơn.
          </p>
        </div>

        {/* Preset Quick Battles */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {PRESET_BATTLES.map((p) => {
            const isActive = p.symbols.join(',') === selectedSymbols.join(',');
            return (
              <button
                key={p.label}
                onClick={() => onChangeSymbols(p.symbols)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 COIN SELECTOR SLOTS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 p-2 rounded-xl bg-slate-950/90 border border-slate-800"
          >
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase px-1.5 shrink-0">
              Coin {idx + 1}:
            </span>
            <select
              value={selectedSymbols[idx] || ''}
              onChange={(e) => handleSlotChange(idx, e.target.value)}
              className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              {coinOptions.map((c) => (
                <option key={c.symbol} value={c.symbol}>
                  {c.symbol} — {c.name} ({c.prediction.verdict === 'BUY' ? 'Mua' : 'Né'} • {c.prediction.macroScore}đ)
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {/* AUTO VERDICT BOX */}
      {comparison && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/35 via-cyan-950/30 to-slate-950 border border-emerald-500/40 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300 font-black text-sm sm:text-base">
                <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                <span>{comparison.verdictHeadline}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  🛡️ An toàn nhất: <strong>{comparison.safestWinner.symbol}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  🚀 Biên tăng mạnh nhất: <strong>{comparison.highestUpsideWinner.symbol}</strong>
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {comparison.verdictDetails}
            </p>

            {/* Gợi ý phân bổ vốn */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold flex items-center gap-1">
                <PieChart className="w-3.5 h-3.5 text-cyan-400" />
                Gợi ý tỷ trọng vốn:
              </span>
              {comparison.allocationSuggestion.map((a) => (
                <span
                  key={a.symbol}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border ${
                    a.pct > 0
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                  }`}
                >
                  {a.symbol}: {a.pct}% <span className="font-sans font-normal text-slate-300">({a.role})</span>
                </span>
              ))}
            </div>
          </div>

          {/* SIDE-BY-SIDE COMPARISON CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {comparison.rankings.map((entry, idx) => {
              const { coin } = entry;
              const p = coin.prediction;
              const isWinner = idx === 0 && p.verdict === 'BUY';
              const isRise =
                p.futureOutlookDirection === 'WILL_RISE_STRONG' ||
                p.futureOutlookDirection === 'WILL_RISE_STEADY';

              return (
                <div
                  key={coin.symbol}
                  onClick={() => onSelectSymbol(coin.symbol)}
                  className={`rounded-xl p-3.5 border transition-all cursor-pointer space-y-3 ${
                    isWinner
                      ? 'bg-emerald-950/20 border-emerald-400/60 shadow-lg shadow-emerald-950/30'
                      : p.verdict === 'AVOID'
                      ? 'bg-rose-950/15 border-rose-500/35'
                      : 'bg-slate-900/70 border-slate-800 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TokenIcon symbol={coin.symbol} className="w-8 h-8" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-white text-sm">{coin.symbol}</span>
                          {isWinner && (
                            <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
                              👑 ƯU TIÊN #1
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">{formatCryptoPrice(coin.currentPrice)}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-base font-black text-cyan-300">{entry.compositeScore}/100</div>
                      <div className="text-[9.5px] text-slate-500">Điểm So Sánh</div>
                    </div>
                  </div>

                  {/* Future Rise/Drop Banner */}
                  <div
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 ${
                      isRise
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    }`}
                  >
                    {isRise ? <TrendingUp className="w-3.5 h-3.5 shrink-0" /> : <TrendingDown className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{isRise ? `Sẽ Tăng: ${p.longTermMultiplier}` : `Nguy Cơ Giảm: ${p.longTermMultiplier}`}</span>
                  </div>

                  {/* 4 Metric Progress Bars */}
                  <div className="space-y-1.5 text-[10.5px] font-mono">
                    {[
                      { label: 'An toàn dài hạn', score: entry.safetyScore, color: 'bg-cyan-400' },
                      { label: 'Dòng tiền cá mập', score: entry.flowScore, color: 'bg-emerald-400' },
                      { label: 'Tokenomics / Cung', score: entry.tokenomicsScore, color: 'bg-indigo-400' },
                      { label: 'Tiềm năng lợi nhuận', score: entry.upsideScore, color: 'bg-amber-400' },
                    ].map((bar) => (
                      <div key={bar.label} className="space-y-0.5">
                        <div className="flex justify-between text-slate-400">
                          <span>{bar.label}</span>
                          <strong className="text-slate-200">{bar.score}</strong>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                          <div style={{ width: `${bar.score}%` }} className={`h-full ${bar.color}`} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Quick Summary Note */}
                  <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-3">
                    {p.futureOutlookHeadline}
                  </p>

                  <div className="pt-2 border-t border-slate-800/70 flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Cung lưu hành: <strong className="text-white">{coin.circulatingRatio}%</strong></span>
                    <span className="text-cyan-400 font-bold flex items-center gap-0.5">
                      Live 10s <ExternalLink className="w-3 h-3" />
                    </span>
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

export default LongTermComparator;

