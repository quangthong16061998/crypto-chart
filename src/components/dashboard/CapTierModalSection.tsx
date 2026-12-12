"use client";

import React from 'react';
import {
  Coins,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Lock,
  Flame,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { CapTierAudit, CAP_TIER_LIST } from '@/lib/capTierEngine';

interface CapTierModalSectionProps {
  audit: CapTierAudit;
  tokenSymbol: string;
}

export function CapTierModalSection({ audit, tokenSymbol }: CapTierModalSectionProps) {
  const orderedTiers = [...CAP_TIER_LIST].reverse(); // Super Low -> Micro -> Small -> Mid -> Large -> Mega

  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#0D1326] via-[#090E1C] to-[#070A14] border border-slate-800 p-3.5 sm:p-5 shadow-2xl space-y-3.5 sm:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 text-cyan-400 border border-cyan-500/30 shrink-0">
            <Coins className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white whitespace-nowrap">
                PHÂN KHÚC VỐN HÓA — {tokenSymbol.toUpperCase()} (CAP AUDIT)
              </h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono border border-cyan-500/40 whitespace-nowrap shrink-0">
                {audit.badgeLabel}
              </span>
              {audit.isLiveCapComputed && (
                <span className="text-[9.5px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-mono border border-emerald-500/30 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-2.5 h-2.5" /> Đã đối soát giá Live
                </span>
              )}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 truncate mt-0.5">
              Công thức chuẩn: <strong className="text-slate-300">Market Cap = Giá Live × Cung Lưu Hành</strong> • 6 phân khúc Quốc tế
            </p>
          </div>
        </div>

        {/* Risk Badge */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
          <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium hidden xs:inline">Rủi ro:</span>
          <span
            className={`text-[10px] sm:text-xs px-2.5 py-1 rounded-lg font-extrabold border flex items-center gap-1 font-mono whitespace-nowrap shrink-0 ${
              audit.tier === 'MEGA_CAP'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : audit.tier === 'LARGE_CAP'
                ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                : audit.tier === 'MID_CAP'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : audit.tier === 'SMALL_CAP'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : audit.tier === 'MICRO_CAP'
                ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-sm shadow-rose-500/20'
            }`}
          >
            {audit.tier === 'SUPER_LOW_CAP' ? (
              <Flame className="w-3.5 h-3.5 text-rose-400 animate-bounce" />
            ) : audit.tier === 'MEGA_CAP' || audit.tier === 'LARGE_CAP' ? (
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            {audit.riskLevel}
          </span>
        </div>
      </div>

      {/* 6-TIER SPECTRUM VISUAL */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
          <span className="truncate">Thước đo 6 Phân Khúc Vốn Hóa (Super Low → Mega Cap):</span>
          <span className="text-cyan-300 font-bold whitespace-nowrap shrink-0">Cap: {audit.marketCapFormatted}</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-mono">
          {orderedTiers.map((t) => {
            const isCurrent = audit.tier === t.id;
            const activeClass =
              t.color === 'rose'
                ? 'bg-rose-950/80 text-rose-200 border-2 border-rose-500 shadow-lg shadow-rose-950/50 font-bold scale-[1.02] z-10'
                : t.color === 'orange'
                ? 'bg-orange-950/80 text-orange-200 border-2 border-orange-500 shadow-lg shadow-orange-950/50 font-bold scale-[1.02] z-10'
                : t.color === 'amber'
                ? 'bg-amber-950/80 text-amber-200 border-2 border-amber-500 shadow-lg shadow-amber-950/50 font-bold scale-[1.02] z-10'
                : t.color === 'emerald'
                ? 'bg-emerald-950/80 text-emerald-200 border-2 border-emerald-500 shadow-lg shadow-emerald-950/50 font-bold scale-[1.02] z-10'
                : t.color === 'sky'
                ? 'bg-sky-950/80 text-sky-200 border-2 border-sky-400 shadow-lg shadow-sky-950/50 font-bold scale-[1.02] z-10'
                : 'bg-cyan-950/80 text-cyan-200 border-2 border-cyan-400 shadow-lg shadow-cyan-950/50 font-bold scale-[1.02] z-10';

            return (
              <div
                key={t.id}
                className={`relative p-1.5 sm:p-2 rounded-lg text-center transition-all duration-300 flex flex-col justify-between ${
                  isCurrent
                    ? activeClass
                    : 'bg-slate-900/40 text-slate-500 border border-transparent hover:text-slate-400'
                }`}
              >
                {isCurrent && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 py-0.2 rounded-full bg-white text-slate-950 text-[7px] sm:text-[8px] font-extrabold shadow uppercase whitespace-nowrap">
                    Ở ĐÂY
                  </span>
                )}
                <div>
                  <span className="block truncate text-[9px] sm:text-[10.5px] font-extrabold whitespace-nowrap">
                    <span className="hidden sm:inline">{t.label}</span>
                    <span className="inline sm:hidden">{t.shortLabel}</span>
                  </span>
                  <span className="block text-[8px] sm:text-[9px] opacity-80 whitespace-nowrap truncate">
                    {t.shortRange}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4-METRIC GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
        <div className="bg-slate-950/90 p-3 rounded-xl border border-slate-800 space-y-1">
          <span className="text-[10px] text-slate-500 block uppercase font-sans font-medium">Vốn Hóa (Market Cap)</span>
          <span className="text-base font-extrabold text-white block">{audit.marketCapFormatted}</span>
          <span className="text-[10px] text-cyan-400 block truncate">{audit.tierLabel} ({audit.capRange})</span>
        </div>

        <div className="bg-slate-950/90 p-3 rounded-xl border border-slate-800 space-y-1">
          <span className="text-[10px] text-slate-500 block uppercase font-sans font-medium">Vốn Hóa Pha Loãng (FDV)</span>
          <span className="text-base font-extrabold text-slate-200 block">{audit.fdvFormatted}</span>
          <span className="text-[10px] text-emerald-400 block truncate">{audit.circulatingRatio}% Đã lưu hành</span>
        </div>

        <div className="bg-slate-950/90 p-3 rounded-xl border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-500 uppercase font-sans font-medium">Bể Thanh Khoản</span>
            <span
              className={`text-[9px] px-1 py-0.2 rounded font-sans font-bold ${
                audit.liquidityHealth === 'EXCELLENT' || audit.liquidityHealth === 'SAFE'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {audit.liquidityRatio}% Cap
            </span>
          </div>
          <span className="text-base font-extrabold text-slate-200 block">{audit.liquidityPoolFormatted}</span>
          <span className="text-[10px] text-slate-400 block">
            {audit.liquidityHealth === 'EXCELLENT' || audit.liquidityHealth === 'SAFE'
              ? '✓ Độ sâu thanh khoản tốt'
              : '⚠️ Thanh khoản mỏng'}
          </span>
        </div>

        <div className="bg-slate-950/90 p-3 rounded-xl border border-slate-800 space-y-1">
          <span className="text-[10px] text-slate-500 block uppercase font-sans font-medium">Lưu Hành / Tổng Cung</span>
          <span className="text-xs sm:text-sm font-extrabold text-slate-200 block truncate">{audit.circulatingSupply}</span>
          <span className="text-[10px] text-slate-400 block truncate">Max: {audit.totalSupply}</span>
        </div>
      </div>

      {/* DEEP DIVE AUDIT */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1.5">
          <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-[11px] uppercase">
            <TrendingUp className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Tiềm Năng Đòn Bẩy Vốn</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">{audit.upsidePotential}</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1.5">
          <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[11px] uppercase">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Độ Sâu & Trượt Giá (Slippage)</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">{audit.slippageRisk}</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1.5">
          <div className="flex items-center gap-1.5 text-rose-400 font-bold text-[11px] uppercase">
            <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>Rủi Ro Thanh Khoản & Unlock</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">{audit.scamRugPullRisk}</p>
        </div>
      </div>

      {/* PRO TRADER ADVICE */}
      <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/30 flex items-start gap-2.5 text-xs">
        <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-extrabold text-cyan-300 text-[11px] uppercase tracking-wider block">
            Chiến Lược Quản Trị Vốn Đề Xuất:
          </span>
          <p className="text-[11px] text-slate-300 leading-relaxed">{audit.traderAdvice}</p>
        </div>
      </div>
    </div>
  );
}
