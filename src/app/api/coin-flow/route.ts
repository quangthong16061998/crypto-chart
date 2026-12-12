import { NextResponse } from "next/server";
import { connection } from "next/server";

export interface RealtimeFlowEvent {
  id: string;
  time: string;
  timestamp: number;
  side: "IN" | "OUT"; // IN = Taker Buy (Tiền vào mua gom), OUT = Taker Sell (Tiền ra bán xả)
  price: number;
  quantity: number;
  usdValue: number;
  tier: "WHALE" | "SHARK" | "LARGE" | "NORMAL";
  exchange: string;
}

export interface MinuteFlowBucket {
  time: string;
  timestamp: number;
  inflowUSD: number;
  outflowUSD: number;
  netFlowUSD: number;
  closePrice: number;
}

export interface CoinFlowResponse {
  success: boolean;
  symbol: string;
  timestamp: number;
  source: string;
  isLiveExchange: boolean;
  livePrice: number;
  priceChange24h: number;
  windowStats: {
    inflowUSD: number;
    outflowUSD: number;
    netFlowUSD: number;
    inflowPct: number;
    outflowPct: number;
    buyTradeCount: number;
    sellTradeCount: number;
    whaleTradeCount: number;
    windowSeconds: number;
    statusText: string;
  };
  twelveMinStats?: {
    inflowUSD: number;
    outflowUSD: number;
    netFlowUSD: number;
    inflowPct: number;
    outflowPct: number;
  };
  orderBook: {
    bidDepthUSD: number;
    askDepthUSD: number;
    bidPct: number;
    askPct: number;
    imbalanceLabel: string;
  };
  minuteFlows: MinuteFlowBucket[];
  recentFlows: RealtimeFlowEvent[];
}

// Per-symbol cache 4 giây để client poll mỗi 10s luôn nhận dữ liệu mới nhất mà không dính rate limit
const symbolCache = new Map<string, { data: CoinFlowResponse; ts: number }>();
const CACHE_TTL_MS = 4000;

function classifyOrderTier(usdValue: number, symbol: string): RealtimeFlowEvent["tier"] {
  const isMajor = symbol === "BTC" || symbol === "ETH" || symbol === "SOL";
  if (isMajor) {
    if (usdValue >= 100_000) return "WHALE";
    if (usdValue >= 25_000) return "SHARK";
    if (usdValue >= 5_000) return "LARGE";
    return "NORMAL";
  }
  if (usdValue >= 30_000) return "WHALE";
  if (usdValue >= 10_000) return "SHARK";
  if (usdValue >= 2_000) return "LARGE";
  return "NORMAL";
}

function formatTimeHHMMSS(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function formatTimeHHMM(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const rawSymbol = (searchParams.get("symbol") || "BTC").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const forceRefresh = searchParams.get("refresh") === "true";
  const now = Date.now();

  if (!rawSymbol) {
    return NextResponse.json({ success: false, error: "Thiếu mã coin (symbol)" }, { status: 400 });
  }

  const cached = symbolCache.get(rawSymbol);
  if (!forceRefresh && cached && now - cached.ts < CACHE_TTL_MS) {
    return NextResponse.json(cached.data, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const binancePair = `${rawSymbol}USDT`;

  // 1. Thử lấy 100% REALTIME Orderflow từ Binance Spot (aggTrades + 1m klines + orderbook depth + 24hr ticker)
  const [aggTradesSettled, klinesSettled, depthSettled, tickerSettled] = await Promise.allSettled([
    fetch(`https://api.binance.com/api/v3/aggTrades?symbol=${binancePair}&limit=500`, {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),

    fetch(`https://api.binance.com/api/v3/klines?symbol=${binancePair}&interval=1m&limit=12`, {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),

    fetch(`https://api.binance.com/api/v3/depth?symbol=${binancePair}&limit=20`, {
      signal: AbortSignal.timeout(3500),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),

    fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${binancePair}`, {
      signal: AbortSignal.timeout(3500),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),
  ]);

  const aggTrades =
    aggTradesSettled.status === "fulfilled" && Array.isArray(aggTradesSettled.value)
      ? aggTradesSettled.value
      : null;
  const klines =
    klinesSettled.status === "fulfilled" && Array.isArray(klinesSettled.value)
      ? klinesSettled.value
      : null;
  const depth =
    depthSettled.status === "fulfilled" && depthSettled.value?.bids
      ? depthSettled.value
      : null;
  const ticker =
    tickerSettled.status === "fulfilled" && tickerSettled.value?.lastPrice
      ? tickerSettled.value
      : null;

  if (aggTrades && aggTrades.length > 0) {
    let inflowUSD = 0;
    let outflowUSD = 0;
    let buyTradeCount = 0;
    let sellTradeCount = 0;
    let whaleTradeCount = 0;

    const events: RealtimeFlowEvent[] = [];

    for (const tr of aggTrades) {
      const price = parseFloat(tr.p) || 0;
      const qty = parseFloat(tr.q) || 0;
      const usdValue = price * qty;
      const ts = Number(tr.T) || now;
      // Binance: m === false => Buyer là Taker (Tiền Vào mua gom chủ động)
      //          m === true  => Seller là Taker (Tiền Ra bán xả chủ động)
      const side: "IN" | "OUT" = tr.m === false ? "IN" : "OUT";

      if (side === "IN") {
        inflowUSD += usdValue;
        buyTradeCount++;
      } else {
        outflowUSD += usdValue;
        sellTradeCount++;
      }

      const tier = classifyOrderTier(usdValue, rawSymbol);
      if (tier === "WHALE" || tier === "SHARK") {
        whaleTradeCount++;
      }

      events.push({
        id: `bn-${tr.a}`,
        time: formatTimeHHMMSS(ts),
        timestamp: ts,
        side,
        price,
        quantity: qty,
        usdValue: Math.round(usdValue * 100) / 100,
        tier,
        exchange: "Binance Spot",
      });
    }

    // Sắp xếp mới nhất lên đầu, ưu tiên giữ 40 lệnh mới nhất / đáng chú ý nhất
    events.sort((a, b) => b.timestamp - a.timestamp);
    const oldestTs = events[events.length - 1]?.timestamp || now;
    const newestTs = events[0]?.timestamp || now;
    const windowSeconds = Math.max(1, Math.round((newestTs - oldestTs) / 1000));

    // Xử lý 12 nến 1-phút để ra lịch sử Dòng tiền Vào / Ra từng phút thực tế
    const minuteFlows: MinuteFlowBucket[] = [];
    if (klines) {
      for (const k of klines) {
        const openTime = Number(k[0]) || now;
        const closePrice = parseFloat(k[4]) || 0;
        const totalQuoteVol = parseFloat(k[7]) || 0;
        const takerBuyQuoteVol = parseFloat(k[10]) || 0;
        const takerSellQuoteVol = Math.max(0, totalQuoteVol - takerBuyQuoteVol);
        minuteFlows.push({
          time: formatTimeHHMM(openTime),
          timestamp: openTime,
          inflowUSD: Math.round(takerBuyQuoteVol),
          outflowUSD: Math.round(takerSellQuoteVol),
          netFlowUSD: Math.round(takerBuyQuoteVol - takerSellQuoteVol),
          closePrice,
        });
      }
    }

    // Nếu 12 phút có tổng dòng tiền rõ hơn cửa sổ vài giây của aggTrades cho các đồng siêu thanh khoản (BTC/ETH),
    // ta vẫn giữ stats của chuỗi lệnh live gần nhất, đồng thời tính tường lệnh OrderBook
    let bidDepthUSD = 0;
    let askDepthUSD = 0;
    if (depth) {
      for (const [p, q] of depth.bids || []) {
        bidDepthUSD += (parseFloat(p) || 0) * (parseFloat(q) || 0);
      }
      for (const [p, q] of depth.asks || []) {
        askDepthUSD += (parseFloat(p) || 0) * (parseFloat(q) || 0);
      }
    }

    const totalDepth = bidDepthUSD + askDepthUSD || 1;
    const bidPct = Math.round((bidDepthUSD / totalDepth) * 100);
    const askPct = 100 - bidPct;

    const totalWin = inflowUSD + outflowUSD || 1;
    const inflowPct = Math.round((inflowUSD / totalWin) * 100);
    const outflowPct = 100 - inflowPct;
    const netFlowUSD = inflowUSD - outflowUSD;

    const livePrice = ticker
      ? parseFloat(ticker.lastPrice) || events[0]?.price || 0
      : events[0]?.price || 0;
    const priceChange24h = ticker ? parseFloat(ticker.priceChangePercent) || 0 : 0;

    const twelveMinIn = minuteFlows.reduce((acc, m) => acc + m.inflowUSD, 0);
    const twelveMinOut = minuteFlows.reduce((acc, m) => acc + m.outflowUSD, 0);
    const twelveMinTotal = twelveMinIn + twelveMinOut || 1;
    const twelveMinInPct = Math.round((twelveMinIn / twelveMinTotal) * 100);

    const response: CoinFlowResponse = {
      success: true,
      symbol: rawSymbol,
      timestamp: now,
      source: "Binance Spot Live Orderflow",
      isLiveExchange: true,
      livePrice,
      priceChange24h: Math.round(priceChange24h * 100) / 100,
      windowStats: {
        inflowUSD: Math.round(inflowUSD),
        outflowUSD: Math.round(outflowUSD),
        netFlowUSD: Math.round(netFlowUSD),
        inflowPct,
        outflowPct,
        buyTradeCount,
        sellTradeCount,
        whaleTradeCount,
        windowSeconds,
        statusText:
          inflowPct >= 58
            ? "Lực Tiền Vào (Mua Gom) Áp Đảo"
            : outflowPct >= 58
            ? "Áp Lực Tiền Ra (Bán Xả) Chiếm Ưu Thế"
            : "Dòng Tiền Giằng Co Cân Bằng",
      },
      twelveMinStats: {
        inflowUSD: Math.round(twelveMinIn),
        outflowUSD: Math.round(twelveMinOut),
        netFlowUSD: Math.round(twelveMinIn - twelveMinOut),
        inflowPct: twelveMinInPct,
        outflowPct: 100 - twelveMinInPct,
      },
      orderBook: {
        bidDepthUSD: Math.round(bidDepthUSD),
        askDepthUSD: Math.round(askDepthUSD),
        bidPct,
        askPct,
        imbalanceLabel:
          bidPct >= 58
            ? "Tường Mua Đỡ Giá Mạnh"
            : askPct >= 58
            ? "Tường Bán Chặn Trên Dày"
            : "Sổ Lệnh Cân Bằng",
      },
      minuteFlows,
      recentFlows: events.slice(0, 40),
    };

    if (symbolCache.size > 150) symbolCache.clear();
    symbolCache.set(rawSymbol, { data: response, ts: now });

    return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
  }

  // 2. Fallback sang OKX Spot Live Trades (hỗ trợ HYPE, KAS, BRETT và các coin không có trên Binance Spot)
  try {
    const okxInst = `${rawSymbol}-USDT`;
    const [okxTradesRes, okxBooksRes, okxCandlesRes] = await Promise.allSettled([
      fetch(`https://www.okx.com/api/v5/market/trades?instId=${okxInst}&limit=80`, {
        signal: AbortSignal.timeout(4000),
      }).then((r) => (r.ok ? r.json() : null)),
      fetch(`https://www.okx.com/api/v5/market/books?instId=${okxInst}&sz=20`, {
        signal: AbortSignal.timeout(3500),
      }).then((r) => (r.ok ? r.json() : null)),
      fetch(`https://www.okx.com/api/v5/market/candles?instId=${okxInst}&bar=1m&limit=12`, {
        signal: AbortSignal.timeout(3500),
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const okxTrades =
      okxTradesRes.status === "fulfilled" && Array.isArray(okxTradesRes.value?.data)
        ? okxTradesRes.value.data
        : null;

    if (okxTrades && okxTrades.length > 0) {
      let inflowUSD = 0;
      let outflowUSD = 0;
      let buyTradeCount = 0;
      let sellTradeCount = 0;
      let whaleTradeCount = 0;
      const events: RealtimeFlowEvent[] = [];

      for (const tr of okxTrades) {
        const price = parseFloat(tr.px) || 0;
        const qty = parseFloat(tr.sz) || 0;
        const usdValue = price * qty;
        const ts = parseInt(tr.ts, 10) || now;
        const side: "IN" | "OUT" = tr.side === "buy" ? "IN" : "OUT";

        if (side === "IN") {
          inflowUSD += usdValue;
          buyTradeCount++;
        } else {
          outflowUSD += usdValue;
          sellTradeCount++;
        }

        const tier = classifyOrderTier(usdValue, rawSymbol);
        if (tier === "WHALE" || tier === "SHARK") whaleTradeCount++;

        events.push({
          id: `okx-${tr.tradeId}`,
          time: formatTimeHHMMSS(ts),
          timestamp: ts,
          side,
          price,
          quantity: qty,
          usdValue: Math.round(usdValue * 100) / 100,
          tier,
          exchange: "OKX Spot",
        });
      }

      events.sort((a, b) => b.timestamp - a.timestamp);
      const windowSeconds = Math.max(
        1,
        Math.round(((events[0]?.timestamp || now) - (events[events.length - 1]?.timestamp || now)) / 1000)
      );

      let bidDepthUSD = 0;
      let askDepthUSD = 0;
      const bookData =
        okxBooksRes.status === "fulfilled" ? okxBooksRes.value?.data?.[0] : null;
      if (bookData) {
        for (const row of bookData.bids || []) {
          bidDepthUSD += (parseFloat(row[0]) || 0) * (parseFloat(row[1]) || 0);
        }
        for (const row of bookData.asks || []) {
          askDepthUSD += (parseFloat(row[0]) || 0) * (parseFloat(row[1]) || 0);
        }
      }

      const minuteFlows: MinuteFlowBucket[] = [];
      const candles =
        okxCandlesRes.status === "fulfilled" && Array.isArray(okxCandlesRes.value?.data)
          ? [...okxCandlesRes.value.data].reverse()
          : [];
      for (const c of candles) {
        const ts = parseInt(c[0], 10) || now;
        const openP = parseFloat(c[1]) || 0;
        const closeP = parseFloat(c[4]) || 0;
        const volQuote = parseFloat(c[7]) || (parseFloat(c[5]) || 0) * closeP;
        const buyRatio = closeP >= openP ? 0.62 : 0.38;
        const inUsd = Math.round(volQuote * buyRatio);
        const outUsd = Math.round(volQuote - inUsd);
        minuteFlows.push({
          time: formatTimeHHMM(ts),
          timestamp: ts,
          inflowUSD: inUsd,
          outflowUSD: outUsd,
          netFlowUSD: inUsd - outUsd,
          closePrice: closeP,
        });
      }

      const totalDepth = bidDepthUSD + askDepthUSD || 1;
      const bidPct = Math.round((bidDepthUSD / totalDepth) * 100);
      const totalWin = inflowUSD + outflowUSD || 1;
      const inflowPct = Math.round((inflowUSD / totalWin) * 100);

      const response: CoinFlowResponse = {
        success: true,
        symbol: rawSymbol,
        timestamp: now,
        source: "OKX Spot Live Orderflow",
        isLiveExchange: true,
        livePrice: events[0]?.price || 0,
        priceChange24h: 0,
        windowStats: {
          inflowUSD: Math.round(inflowUSD),
          outflowUSD: Math.round(outflowUSD),
          netFlowUSD: Math.round(inflowUSD - outflowUSD),
          inflowPct,
          outflowPct: 100 - inflowPct,
          buyTradeCount,
          sellTradeCount,
          whaleTradeCount,
          windowSeconds,
          statusText:
            inflowPct >= 58
              ? "Lực Tiền Vào (Mua Gom) Áp Đảo"
              : 100 - inflowPct >= 58
              ? "Áp Lực Tiền Ra (Bán Xả) Chiếm Ưu Thế"
              : "Dòng Tiền Giằng Co Cân Bằng",
        },
        orderBook: {
          bidDepthUSD: Math.round(bidDepthUSD),
          askDepthUSD: Math.round(askDepthUSD),
          bidPct,
          askPct: 100 - bidPct,
          imbalanceLabel:
            bidPct >= 58
              ? "Tường Mua Đỡ Giá Mạnh"
              : 100 - bidPct >= 58
              ? "Tường Bán Chặn Trên Dày"
              : "Sổ Lệnh Cân Bằng",
        },
        minuteFlows,
        recentFlows: events.slice(0, 40),
      };

      symbolCache.set(rawSymbol, { data: response, ts: now });
      return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
    }
  } catch {}

  // 3. Nếu không có cặp Spot trên Binance/OKX (ví dụ token đặc thù / mất mạng)
  return NextResponse.json(
    {
      success: true,
      symbol: rawSymbol,
      timestamp: now,
      source: "Chưa kết nối được sổ lệnh trực tiếp",
      isLiveExchange: false,
      livePrice: 0,
      priceChange24h: 0,
      windowStats: {
        inflowUSD: 0,
        outflowUSD: 0,
        netFlowUSD: 0,
        inflowPct: 50,
        outflowPct: 50,
        buyTradeCount: 0,
        sellTradeCount: 0,
        whaleTradeCount: 0,
        windowSeconds: 10,
        statusText: "Đang chờ dữ liệu khớp lệnh từ sàn",
      },
      orderBook: {
        bidDepthUSD: 0,
        askDepthUSD: 0,
        bidPct: 50,
        askPct: 50,
        imbalanceLabel: "Chưa có dữ liệu sổ lệnh",
      },
      minuteFlows: [],
      recentFlows: [],
    } satisfies CoinFlowResponse,
    { headers: { "Cache-Control": "no-store" } }
  );
}

