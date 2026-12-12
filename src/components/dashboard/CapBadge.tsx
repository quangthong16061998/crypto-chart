"use client";

import React from 'react';
import { CapTier, getCapTierAudit } from '@/lib/capTierEngine';

interface CapBadgeProps {
  symbol: string;
  className?: string;
  showDetails?: boolean;
  marketCapUSD?: number;
  basePrice?: number;
}

const COLOR_STYLES: Record<CapTier, string> = {
  MEGA_CAP: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35 hover:border-cyan-400/70 shadow-sm shadow-cyan-500/10',
  LARGE_CAP: 'bg-sky-500/15 text-sky-300 border-sky-500/35 hover:border-sky-400/70 shadow-sm shadow-sky-500/10',
  MID_CAP: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:border-emerald-400/70 shadow-sm shadow-emerald-500/10',
  SMALL_CAP: 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:border-amber-400/70 shadow-sm shadow-amber-500/10',
  MICRO_CAP: 'bg-orange-500/15 text-orange-300 border-orange-500/35 hover:border-orange-400/70 shadow-sm shadow-orange-500/10',
  SUPER_LOW_CAP: 'bg-rose-500/20 text-rose-300 border-rose-500/45 hover:border-rose-400/75 shadow-sm shadow-rose-500/15',
};

const LABEL_MAP: Record<CapTier, string> = {
  MEGA_CAP: 'Mega Cap',
  LARGE_CAP: 'Large Cap',
  MID_CAP: 'Mid Cap',
  SMALL_CAP: 'Small Cap',
  MICRO_CAP: 'Micro Cap',
  SUPER_LOW_CAP: 'Super Low',
};

export const CapBadge = React.memo(function CapBadge({
  symbol,
  className = '',
  showDetails = false,
  marketCapUSD,
  basePrice,
}: CapBadgeProps) {
  const audit = getCapTierAudit({ symbol, marketCapUSD, basePrice });
  const colorStyles = COLOR_STYLES[audit.tier];

  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-colors whitespace-nowrap shrink-0 ${colorStyles} ${className}`}
      title={`Vốn Hóa: ${audit.marketCapFormatted} (${audit.capRange}) • Nhóm: ${audit.tierLabel} • Rủi ro: ${audit.riskLevel}`}
    >
      <span className="whitespace-nowrap">{LABEL_MAP[audit.tier]}</span>
      {showDetails && (
        <span className="opacity-85 whitespace-nowrap">({audit.marketCapFormatted})</span>
      )}
    </span>
  );
});
