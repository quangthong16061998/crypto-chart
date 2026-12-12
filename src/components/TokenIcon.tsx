"use client";

import React, { useState, useEffect } from 'react';
import { getTokenLogoUrl } from '@/config/tokenLogos';

export type RankTier = 'TOP_100' | 'TOP_200' | 'TOP_300';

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
  marketCapRank?: number;
  rankTier?: RankTier;
  marketCapUSD?: number;
  megaWhaleInflowUSD?: number;
  megaWhaleOutflowUSD?: number;
  megaWhaleNetUSD?: number;
  sharkInflowUSD?: number;
  sharkOutflowUSD?: number;
  sharkNetUSD?: number;
  whaleSharkConsensus?: 'BOTH_BUY' | 'WHALE_BUY_SHARK_SELL' | 'SHARK_BUY_WHALE_SELL' | 'BOTH_SELL';
}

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
          className={`${className} rounded-full bg-gradient-to-br ${style} flex items-center justify-center font-black text-[9px] sm:text-[10px] tracking-tight font-mono shadow-md border shrink-0 select-none keep-white`}
          title={symbol}
        >
          {symbol.slice(0, 3).toUpperCase()}
        </div>
      );
    }
  }
});

