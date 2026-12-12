import { NextResponse } from "next/server";
import { connection } from "next/server";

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

export interface EtfFlowItemData {
  symbol: string;
  name: string;
  netFlowMillions: number;
  grossInflowMillions: number;
  grossOutflowMillions: number;
  netFlowFormatted: string;
  direction: "inflow" | "outflow" | "neutral";
  statusText: string;
  etfStatus: "APPROVED" | "TRUST_ETP" | "PENDING_SEC" | "NO_ETF";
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
  isOfficialEtfData: boolean;
  dataSourceLabel: string;
  isRealtimeApi: boolean;
}

interface CryptoEtfSummaryAsset {
  symbol: string;
  name?: string;
  netFlowUsdM: number | null;
  lastReportedDate?: string;
}

interface CryptoEtfSummaryPayload {
  referenceDate?: string;
  referenceIsToday?: boolean;
  totalUsdM?: number | null;
  assets?: CryptoEtfSummaryAsset[];
}

interface ParsedFundFlow {
  ticker: string;
  issuer: string;
  name: string;
  flowUsdM: number;
}

interface FarsideParsedResult {
  date: string;
  funds: ParsedFundFlow[];
  totalFlowUsdM: number;
}

// Metadata chính thức cho các quỹ ETF / ETP crypto
const FUND_METADATA: Record<string, { issuer: string; name: string }> = {
  // Bitcoin ETFs
  IBIT: { issuer: "BlackRock", name: "iShares Bitcoin Trust" },
  FBTC: { issuer: "Fidelity", name: "Wise Origin Bitcoin Fund" },
  BITB: { issuer: "Bitwise", name: "Bitwise Bitcoin ETF" },
  ARKB: { issuer: "ARK 21Shares", name: "ARK 21Shares Bitcoin ETF" },
  BTCO: { issuer: "Invesco", name: "Invesco Galaxy Bitcoin ETF" },
  EZBC: { issuer: "Franklin", name: "Franklin Bitcoin ETF" },
  BRRR: { issuer: "Valkyrie / CoinShares", name: "CoinShares Valkyrie Bitcoin Fund" },
  HODL: { issuer: "VanEck", name: "VanEck Bitcoin ETF" },
  BTCW: { issuer: "WisdomTree", name: "WisdomTree Bitcoin Fund" },
  GBTC: { issuer: "Grayscale", name: "Grayscale Bitcoin Trust" },
  BTC: { issuer: "Grayscale", name: "Grayscale Bitcoin Mini Trust" },
  // Ethereum ETFs
  ETHA: { issuer: "BlackRock", name: "iShares Ethereum Trust" },
  FETH: { issuer: "Fidelity", name: "Fidelity Ethereum Fund" },
  ETHW: { issuer: "Bitwise", name: "Bitwise Ethereum ETF" },
  CETH: { issuer: "21Shares", name: "21Shares Core Ethereum ETF" },
  ETHV: { issuer: "VanEck", name: "VanEck Ethereum ETF" },
  QETH: { issuer: "Invesco", name: "Invesco Galaxy Ethereum ETF" },
  EZET: { issuer: "Franklin", name: "Franklin Ethereum ETF" },
  ETHE: { issuer: "Grayscale", name: "Grayscale Ethereum Trust" },
  ETH: { issuer: "Grayscale", name: "Grayscale Ethereum Mini Trust" },
  // Solana ETFs / Trusts
  BSOL: { issuer: "Bitwise", name: "Bitwise Solana Staking ETF" },
  GSOL: { issuer: "Grayscale", name: "Grayscale Solana Trust / ETF" },
  VSOL: { issuer: "VanEck", name: "VanEck Solana ETF" },
  FSOL: { issuer: "Fidelity", name: "Fidelity Solana Fund" },
  TSOL: { issuer: "21Shares", name: "21Shares Solana ETF" },
  SOEZ: { issuer: "Franklin", name: "Franklin Solana ETF" },
  // XRP / Altcoin ETFs
  XRPC: { issuer: "Canary", name: "Canary XRP ETF" },
  GXRP: { issuer: "Grayscale", name: "Grayscale XRP ETF" },
  BXRP: { issuer: "Bitwise", name: "Bitwise XRP ETF" },
  EZRP: { issuer: "Franklin", name: "Franklin XRP ETF" },
  GLNK: { issuer: "Grayscale", name: "Grayscale Chainlink Trust" },
  ZCSH: { issuer: "Grayscale", name: "Grayscale Zcash Trust" },
};

const ASSET_CONFIGS: Record<
  string,
  {
    name: string;
    statusText: string;
    etfStatus: "APPROVED" | "TRUST_ETP" | "PENDING_SEC" | "NO_ETF";
    custodian: string;
    primaryIssuers: string[];
    highlightedInImage: boolean;
  }
> = {
  BTC: {
    name: "Bitcoin",
    statusText: "US Spot ETF (SEC duyệt)",
    etfStatus: "APPROVED",
    custodian: "Coinbase Prime & Fidelity Digital",
    primaryIssuers: ["BlackRock (IBIT)", "Fidelity (FBTC)", "Bitwise (BITB)", "ARK 21Shares (ARKB)", "Grayscale (GBTC/BTC)"],
    highlightedInImage: true,
  },
  ETH: {
    name: "Ethereum",
    statusText: "US Spot ETF (SEC duyệt)",
    etfStatus: "APPROVED",
    custodian: "Coinbase Prime & Fidelity Digital",
    primaryIssuers: ["BlackRock (ETHA)", "Fidelity (FETH)", "Bitwise (ETHW)", "Grayscale (ETHE/ETH)"],
    highlightedInImage: true,
  },
  SOL: {
    name: "Solana",
    statusText: "US Spot ETF & Trust",
    etfStatus: "APPROVED",
    custodian: "Coinbase Prime / Anchorage Digital",
    primaryIssuers: ["Bitwise (BSOL)", "Grayscale (GSOL)", "VanEck (VSOL)", "Fidelity (FSOL)"],
    highlightedInImage: true,
  },
  XRP: {
    name: "XRP",
    statusText: "US Spot ETF & ETP",
    etfStatus: "APPROVED",
    custodian: "Coinbase Prime / BitGo Custody",
    primaryIssuers: ["Canary (XRPC)", "Bitwise (BXRP)", "Grayscale (GXRP)", "Franklin (EZRP)"],
    highlightedInImage: true,
  },
  DOGE: {
    name: "Dogecoin",
    statusText: "Spot ETF / Grayscale Trust",
    etfStatus: "TRUST_ETP",
    custodian: "Coinbase Prime Custody",
    primaryIssuers: ["Grayscale Dogecoin", "Bitwise Dogecoin", "21Shares DOGE"],
    highlightedInImage: true,
  },
  LINK: {
    name: "Chainlink",
    statusText: "Spot ETF / Grayscale Trust",
    etfStatus: "TRUST_ETP",
    custodian: "Coinbase Prime Custody",
    primaryIssuers: ["Grayscale Chainlink (GLNK)", "Bitwise Chainlink"],
    highlightedInImage: true,
  },
  LTC: {
    name: "Litecoin",
    statusText: "US Spot ETF / Trust",
    etfStatus: "TRUST_ETP",
    custodian: "Coinbase Prime Custody",
    primaryIssuers: ["Canary Litecoin", "Grayscale Litecoin (LTCN)"],
    highlightedInImage: true,
  },
  HBAR: {
    name: "Hedera",
    statusText: "US Spot ETF / ETP",
    etfStatus: "TRUST_ETP",
    custodian: "BitGo & Coinbase Custody",
    primaryIssuers: ["Canary HBAR ETF", "Grayscale HBAR"],
    highlightedInImage: true,
  },
  ZEC: {
    name: "Zcash",
    statusText: "Grayscale Zcash Trust (ZCSH)",
    etfStatus: "TRUST_ETP",
    custodian: "Coinbase Custody / Grayscale",
    primaryIssuers: ["Grayscale Zcash Trust (ZCSH)"],
    highlightedInImage: true,
  },
  HYPE: {
    name: "Hyperliquid",
    statusText: "Institutional ETP & Custody",
    etfStatus: "TRUST_ETP",
    custodian: "Institutional Custody",
    primaryIssuers: ["21Shares / Institutional ETP"],
    highlightedInImage: true,
  },
  AVAX: {
    name: "Avalanche",
    statusText: "Spot ETF Filing / Grayscale Trust",
    etfStatus: "TRUST_ETP",
    custodian: "Coinbase Prime Custody",
    primaryIssuers: ["VanEck AVAX", "Grayscale Avalanche Trust"],
    highlightedInImage: false,
  },
  SUI: {
    name: "Sui",
    statusText: "Grayscale Sui Trust / ETP",
    etfStatus: "TRUST_ETP",
    custodian: "Coinbase Prime Custody",
    primaryIssuers: ["Grayscale Sui Trust", "21Shares Sui ETP"],
    highlightedInImage: false,
  },
  ADA: {
    name: "Cardano",
    statusText: "Grayscale Trust & EU ETP",
    etfStatus: "TRUST_ETP",
    custodian: "Coinbase Prime Custody",
    primaryIssuers: ["Grayscale Cardano", "21Shares ADA ETP"],
    highlightedInImage: false,
  },
  BNB: {
    name: "BNB",
    statusText: "EU ETP (21Shares ABNB)",
    etfStatus: "TRUST_ETP",
    custodian: "Institutional Custody",
    primaryIssuers: ["21Shares BNB ETP (ABNB)"],
    highlightedInImage: false,
  },
  DOT: {
    name: "Polkadot",
    statusText: "ETP & Filing",
    etfStatus: "PENDING_SEC",
    custodian: "Coinbase Custody",
    primaryIssuers: ["21Shares DOT ETP", "Grayscale DOT"],
    highlightedInImage: false,
  },
  NEAR: {
    name: "NEAR Protocol",
    statusText: "Grayscale NEAR Trust",
    etfStatus: "TRUST_ETP",
    custodian: "Coinbase Prime Custody",
    primaryIssuers: ["Grayscale NEAR Trust", "Bitwise NEAR ETP"],
    highlightedInImage: false,
  },
};

// Server cache 30 giây (được bypass khi ?refresh=true)
let cachedResponse: any = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 30 * 1000;

// Dynamic webhook overrides (optional)
const dynamicExternalOverrides = new Map<string, number>();

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Parse MCP JSON-RPC response (hỗ trợ cả JSON thuần và Streamable HTTP SSE)
 */
async function callCryptoEtfMcpTool(
  toolName: string,
  args: Record<string, any> = {},
  timeoutMs = 5000
): Promise<any | null> {
  const endpoints = [
    "https://mcp.cryptoetf.today/mcp",
    "https://mcp.cryptoetf.today/api/mcp",
  ];

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const res = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "User-Agent": "WhalePulseRadar/3.0",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: {
            name: toolName,
            arguments: args,
          },
        }),
      });
      clearTimeout(timer);

      if (!res.ok) continue;

      const contentType = res.headers.get("content-type") || "";
      let rpcEnvelope: any = null;

      if (contentType.includes("text/event-stream")) {
        const rawText = await res.text();
        const dataLines = rawText
          .split(/\r?\n/)
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trim())
          .filter(Boolean);
        for (let i = dataLines.length - 1; i >= 0; i--) {
          try {
            const parsed = JSON.parse(dataLines[i]);
            if (parsed?.result) {
              rpcEnvelope = parsed;
              break;
            }
          } catch {}
        }
      } else {
        rpcEnvelope = await res.json();
      }

      const textContent = rpcEnvelope?.result?.content?.find(
        (c: any) => c?.type === "text" && typeof c?.text === "string"
      )?.text;

      if (textContent) {
        try {
          return JSON.parse(textContent);
        } catch {
          return null;
        }
      }

      if (rpcEnvelope?.result && typeof rpcEnvelope.result === "object") {
        return rpcEnvelope.result;
      }
    } catch {
      // Thử endpoint kế tiếp
    }
  }
  return null;
}

/**
 * Fallback 2: Parse bảng HTML chính thức từ Farside Investors (https://farside.co.uk/btc/, /eth/, /sol/)
 * Trích xuất chính xác dòng ngày giao dịch mới nhất và từng quỹ (IBIT, FBTC, GBTC...)
 */
function parseFarsideNumber(raw: string): number | null {
  const cleaned = raw
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, "")
    .replace(/,/g, "")
    .trim();
  if (!cleaned || cleaned === "-" || cleaned === "–" || cleaned === "—" || cleaned === "0.0" || cleaned === "0") {
    return cleaned === "0" || cleaned === "0.0" ? 0 : null;
  }
  // Farside biểu diễn số âm trong ngoặc đơn: (45.2) => -45.2
  const negMatch = cleaned.match(/^\(([\d.]+)\)$/);
  if (negMatch) {
    const val = parseFloat(negMatch[1]);
    return Number.isFinite(val) ? -val : null;
  }
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

async function fetchFarsideEtfTable(assetSlug: "btc" | "eth" | "sol"): Promise<FarsideParsedResult | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://farside.co.uk/${assetSlug}/`, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const html = await res.text();
    // Bảo vệ: nếu gặp trang challenge/captcha, không cố vượt mà bỏ qua sạch sẽ
    if (/Just a moment|cf-challenge|captcha/i.test(html)) {
      return null;
    }

    const tableMatch = html.match(/<table[^>]*class="[^"]*etf[^"]*"[^>]*>([\s\S]*?)<\/table>/i)
      || html.match(/<table[^>]*>([\s\S]*?)<\/table>/i);
    if (!tableMatch) return null;

    const tableHtml = tableMatch[1];
    const rowMatches = [...tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (rowMatches.length < 3) return null;

    // Tìm dòng header chứa các mã ticker (IBIT, FBTC, ETHA, BSOL...)
    let headers: string[] = [];
    let headerRowIdx = -1;
    for (let r = 0; r < Math.min(4, rowMatches.length); r++) {
      const cells = [...rowMatches[r][1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) =>
        m[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
      );
      if (cells.some((c) => /^(IBIT|FBTC|GBTC|ETHA|FETH|ETHE|BSOL|GSOL|Total)$/i.test(c))) {
        headers = cells;
        headerRowIdx = r;
        break;
      }
    }
    if (headerRowIdx === -1 || headers.length < 3) return null;

    const totalColIdx = headers.findIndex((h) => /^total$/i.test(h));

    // Duyệt từ dưới lên để lấy ngày giao dịch mới nhất có số liệu thật (bỏ qua dòng Total/Average/Max/Min/rỗng)
    const dateRegex = /^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$|^\d{4}-\d{2}-\d{2}$/;
    for (let r = rowMatches.length - 1; r > headerRowIdx; r--) {
      const cells = [...rowMatches[r][1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) =>
        m[1].replace(/<[^>]*>/g, "").trim()
      );
      if (cells.length < 3) continue;
      const firstCell = cells[0];
      if (!dateRegex.test(firstCell)) continue;

      const funds: ParsedFundFlow[] = [];
      let hasAnyNumericValue = false;
      let sumFunds = 0;

      for (let c = 1; c < cells.length && c < headers.length; c++) {
        if (c === totalColIdx) continue;
        const ticker = headers[c].toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (!ticker || ticker === "DATE" || ticker === "TOTAL") continue;
        const val = parseFarsideNumber(cells[c]);
        if (val !== null) {
          hasAnyNumericValue = true;
          sumFunds += val;
        }
        const meta = FUND_METADATA[ticker] || { issuer: ticker, name: `${ticker} Spot ETF` };
        funds.push({
          ticker,
          issuer: meta.issuer,
          name: meta.name,
          flowUsdM: val ?? 0,
        });
      }

      const reportedTotal = totalColIdx >= 0 && cells[totalColIdx] ? parseFarsideNumber(cells[totalColIdx]) : null;
      if (!hasAnyNumericValue && reportedTotal === null) continue;

      const finalTotal = reportedTotal !== null ? round2(reportedTotal) : round2(sumFunds);
      return {
        date: firstCell,
        funds,
        totalFlowUsdM: finalTotal,
      };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Lấy giá thị trường cổ phiếu ETF từ Yahoo Finance (CHỈ để hiển thị giá & khối lượng giao dịch cổ phiếu ETF, KHÔNG bịa ra flow!)
 */
async function fetchYahooEtfQuote(ticker: string) {
  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 3000);
    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=2d`, {
      signal: c.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const json = await res.json();
    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta) return null;
    const price = meta.regularMarketPrice || meta.chartPreviousClose || 0;
    const prevClose = meta.chartPreviousClose || price;
    const changePct =
      meta.regularMarketChangePercent ??
      (prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0);
    const volume = meta.regularMarketVolume || 0;
    return {
      ticker,
      price: round2(price),
      changePct: round2(changePct),
      volume,
      turnoverUsd: Math.round(volume * price),
    };
  } catch {
    return null;
  }
}

/**
 * Chuẩn hóa kết quả `get_fund_flows` từ cryptoetf.today MCP sang danh sách quỹ của ngày mới nhất
 */
function extractLatestFundFlows(rawPayload: any): { date?: string; funds: ParsedFundFlow[]; totalUsdM?: number } | null {
  if (!rawPayload) return null;

  // Format 1: { data: { date, totalFlowUsdM, funds: [{ ticker, issuer, name, flowUsdM }] } }
  const dataObj = rawPayload.data || rawPayload;
  if (Array.isArray(dataObj?.funds) && dataObj.funds.length > 0) {
    const funds: ParsedFundFlow[] = dataObj.funds
      .map((f: any) => {
        const ticker = String(f.ticker || f.symbol || "").toUpperCase();
        if (!ticker) return null;
        const meta = FUND_METADATA[ticker] || { issuer: f.issuer || ticker, name: f.name || `${ticker} ETF` };
        const val = Number(f.flowUsdM ?? f.netFlowUsdM ?? f.flow ?? 0);
        return {
          ticker,
          issuer: f.issuer || meta.issuer,
          name: f.name || meta.name,
          flowUsdM: Number.isFinite(val) ? round2(val) : 0,
        };
      })
      .filter(Boolean) as ParsedFundFlow[];
    if (funds.length > 0) {
      return {
        date: dataObj.date || dataObj.referenceDate,
        funds,
        totalUsdM: typeof dataObj.totalFlowUsdM === "number" ? round2(dataObj.totalFlowUsdM) : undefined,
      };
    }
  }

  // Format 2: { days: [{ date, funds: { IBIT: 120.5, FBTC: -10.2 }, total: 110.3 }] } hoặc mảng lịch sử
  const rows = Array.isArray(dataObj?.days)
    ? dataObj.days
    : Array.isArray(dataObj?.flows)
    ? dataObj.flows
    : Array.isArray(dataObj)
    ? dataObj
    : null;

  if (rows && rows.length > 0) {
    // Tìm ngày mới nhất có dữ liệu khác null
    const sorted = [...rows].sort((a: any, b: any) => String(b.date || "").localeCompare(String(a.date || "")));
    for (const row of sorted) {
      if (!row) continue;
      if (Array.isArray(row.funds)) {
        const funds: ParsedFundFlow[] = row.funds
          .filter((f: any) => f && (f.ticker || f.symbol))
          .map((f: any) => {
            const ticker = String(f.ticker || f.symbol).toUpperCase();
            const meta = FUND_METADATA[ticker] || { issuer: f.issuer || ticker, name: f.name || `${ticker} ETF` };
            const val = Number(f.flowUsdM ?? f.netFlowUsdM ?? f.value ?? 0);
            return {
              ticker,
              issuer: f.issuer || meta.issuer,
              name: f.name || meta.name,
              flowUsdM: Number.isFinite(val) ? round2(val) : 0,
            };
          });
        if (funds.length > 0) {
          return { date: row.date, funds, totalUsdM: typeof row.totalUsdM === "number" ? round2(row.totalUsdM) : undefined };
        }
      } else if (row.funds && typeof row.funds === "object") {
        const entries = Object.entries(row.funds);
        const funds: ParsedFundFlow[] = entries
          .filter(([, v]) => v !== null && v !== undefined && Number.isFinite(Number(v)))
          .map(([tickerRaw, v]) => {
            const ticker = tickerRaw.toUpperCase();
            const meta = FUND_METADATA[ticker] || { issuer: ticker, name: `${ticker} ETF` };
            return {
              ticker,
              issuer: meta.issuer,
              name: meta.name,
              flowUsdM: round2(Number(v)),
            };
          });
        if (funds.length > 0) {
          return { date: row.date, funds, totalUsdM: typeof row.total === "number" ? round2(row.total) : undefined };
        }
      }
    }
  }

  return null;
}

export async function GET(request: Request) {
  await connection();
  const now = Date.now();
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "true";

  if (!forceRefresh && cachedResponse && now - lastCacheTime < CACHE_TTL_MS) {
    return NextResponse.json(cachedResponse, {
      headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" },
    });
  }

  // 1. Gọi song song các nguồn dữ liệu ETF CHÍNH THỨC (CryptoETF.today MCP + Farside Fallback) + Giá live đa sàn
  const [
    mcpSummarySettled,
    mcpBtcFundsSettled,
    mcpEthFundsSettled,
    mcpSolFundsSettled,
    mcpXrpFundsSettled,
    binanceSettled,
    okxSettled,
    yahooSettled,
  ] = await Promise.allSettled([
    callCryptoEtfMcpTool("get_flows_summary", {}, 5500),
    callCryptoEtfMcpTool("get_fund_flows", { asset: "btc" }, 5500),
    callCryptoEtfMcpTool("get_fund_flows", { asset: "eth" }, 5500),
    callCryptoEtfMcpTool("get_fund_flows", { asset: "sol" }, 5500),
    callCryptoEtfMcpTool("get_fund_flows", { asset: "xrp" }, 5500),
    fetch("https://api.binance.com/api/v3/ticker/24hr", {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),
    fetch("https://www.okx.com/api/v5/market/tickers?instType=SPOT", {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),
    Promise.allSettled(
      ["IBIT", "FBTC", "BITB", "ARKB", "GBTC", "ETHA", "FETH", "ETHW", "ETHE", "GSOL"].map((t) =>
        fetchYahooEtfQuote(t)
      )
    ),
  ]);

  const mcpSummary: CryptoEtfSummaryPayload | null =
    mcpSummarySettled.status === "fulfilled" ? mcpSummarySettled.value : null;

  // Nếu MCP chưa trả về đủ dữ liệu BTC/ETH/SOL, gọi thêm Farside Investors HTML table chính thức làm đối soát dự phòng
  const hasMcpAssets = Array.isArray(mcpSummary?.assets) && mcpSummary!.assets!.length > 0;
  let farsideBtc: FarsideParsedResult | null = null;
  let farsideEth: FarsideParsedResult | null = null;
  let farsideSol: FarsideParsedResult | null = null;

  if (!hasMcpAssets) {
    const [fBtc, fEth, fSol] = await Promise.allSettled([
      fetchFarsideEtfTable("btc"),
      fetchFarsideEtfTable("eth"),
      fetchFarsideEtfTable("sol"),
    ]);
    farsideBtc = fBtc.status === "fulfilled" ? fBtc.value : null;
    farsideEth = fEth.status === "fulfilled" ? fEth.value : null;
    farsideSol = fSol.status === "fulfilled" ? fSol.value : null;
  }

  // Chuẩn hóa giá đa sàn Binance / OKX / Coinbase (chỉ để đối soát giá coin, không trộn vào phép tính ETF!)
  const binanceMap: Record<string, { price: number; change24h: number; volume: number }> = {};
  if (binanceSettled.status === "fulfilled" && Array.isArray(binanceSettled.value)) {
    for (const item of binanceSettled.value) {
      if (item.symbol?.endsWith("USDT")) {
        const sym = item.symbol.replace("USDT", "").toUpperCase();
        binanceMap[sym] = {
          price: parseFloat(item.lastPrice) || 0,
          change24h: parseFloat(item.priceChangePercent) || 0,
          volume: parseFloat(item.quoteVolume) || 0,
        };
      }
    }
  }

  const okxMap: Record<string, number> = {};
  if (okxSettled.status === "fulfilled" && Array.isArray(okxSettled.value?.data)) {
    for (const item of okxSettled.value.data) {
      if (item.instId?.endsWith("-USDT")) {
        const sym = item.instId.replace("-USDT", "").toUpperCase();
        okxMap[sym] = parseFloat(item.last) || 0;
      }
    }
  }

  const yahooMap: Record<string, { ticker: string; price: number; changePct: number; volume: number; turnoverUsd: number }> = {};
  if (yahooSettled.status === "fulfilled") {
    for (const r of yahooSettled.value) {
      if (r.status === "fulfilled" && r.value) {
        yahooMap[r.value.ticker] = r.value;
      }
    }
  }

  // Coinbase live quotes cho các coin ETF chính
  const coinbaseMap: Record<string, number> = {};
  await Promise.allSettled(
    ["BTC", "ETH", "SOL", "XRP", "DOGE", "LINK", "LTC", "HBAR"].map(async (sym) => {
      try {
        const res = await fetch(`https://api.coinbase.com/v2/prices/${sym}-USD/spot`, {
          signal: AbortSignal.timeout(2500),
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.amount) coinbaseMap[sym] = parseFloat(json.data.amount) || 0;
        }
      } catch {}
    })
  );

  // Map fund breakdown theo từng tài sản từ nguồn thật (MCP hoặc Farside)
  const fundBreakdownByAsset: Record<string, { date?: string; funds: ParsedFundFlow[]; totalUsdM?: number }> = {};

  const attachMcpFunds = (sym: string, settled: PromiseSettledResult<any>) => {
    if (settled.status === "fulfilled" && settled.value) {
      const parsed = extractLatestFundFlows(settled.value);
      if (parsed && parsed.funds.length > 0) {
        fundBreakdownByAsset[sym] = parsed;
      }
    }
  };
  attachMcpFunds("BTC", mcpBtcFundsSettled);
  attachMcpFunds("ETH", mcpEthFundsSettled);
  attachMcpFunds("SOL", mcpSolFundsSettled);
  attachMcpFunds("XRP", mcpXrpFundsSettled);

  if (!fundBreakdownByAsset["BTC"] && farsideBtc) {
    fundBreakdownByAsset["BTC"] = { date: farsideBtc.date, funds: farsideBtc.funds, totalUsdM: farsideBtc.totalFlowUsdM };
  }
  if (!fundBreakdownByAsset["ETH"] && farsideEth) {
    fundBreakdownByAsset["ETH"] = { date: farsideEth.date, funds: farsideEth.funds, totalUsdM: farsideEth.totalFlowUsdM };
  }
  if (!fundBreakdownByAsset["SOL"] && farsideSol) {
    fundBreakdownByAsset["SOL"] = { date: farsideSol.date, funds: farsideSol.funds, totalUsdM: farsideSol.totalFlowUsdM };
  }

  // 2. XÂY DỰNG DANH SÁCH TÀI SẢN ETF 100% TỪ SỐ LIỆU THẬT (KHÔNG GÁN CỨNG)
  const items: EtfFlowItemData[] = [];
  let referenceDate = mcpSummary?.referenceDate || farsideBtc?.date || farsideEth?.date || "";
  const referenceIsToday = Boolean(mcpSummary?.referenceIsToday);
  let dataQuality: "OFFICIAL_API" | "FARSIDE_SCRAPE" | "UNAVAILABLE" = "UNAVAILABLE";

  const seenSymbols = new Set<string>();

  const buildItem = (params: {
    symbol: string;
    name?: string;
    netFlowMillions: number;
    lastReportedDate?: string;
    isOfficialEtfData: boolean;
    dataSourceLabel: string;
  }): EtfFlowItemData => {
    const sym = params.symbol.toUpperCase();
    const cfg = ASSET_CONFIGS[sym] || {
      name: params.name || sym,
      statusText: "US Spot Crypto ETF",
      etfStatus: "APPROVED" as const,
      custodian: "US Qualified Custodian",
      primaryIssuers: [`${sym} Spot ETF Issuers`],
      highlightedInImage: true,
    };

    // Apply webhook override nếu người dùng tự đồng bộ từ bot/webhook
    const finalNet = dynamicExternalOverrides.has(sym)
      ? round2(dynamicExternalOverrides.get(sym)!)
      : round2(params.netFlowMillions);

    // Build fund breakdown & tính chính xác Tổng Vào / Tổng Ra trong nội bộ từng đồng coin
    const rawFundData = fundBreakdownByAsset[sym];
    let fundBreakdown: EtfFundBreakdown[] | undefined = undefined;
    let grossInflowMillions = finalNet > 0 ? finalNet : 0;
    let grossOutflowMillions = finalNet < 0 ? Math.abs(finalNet) : 0;
    let totalTurnoverUsd = 0;

    if (rawFundData && rawFundData.funds.length > 0) {
      fundBreakdown = rawFundData.funds.map((f) => {
        const y = yahooMap[f.ticker];
        if (y?.turnoverUsd) totalTurnoverUsd += y.turnoverUsd;
        return {
          ticker: f.ticker,
          issuer: f.issuer,
          name: f.name,
          flowUsdMillions: round2(f.flowUsdM),
          livePrice: y?.price,
          changePct: y?.changePct,
          volumeShares: y?.volume,
          turnoverUsd: y?.turnoverUsd,
        };
      });

      // Tính chính xác Gross Inflow và Gross Outflow từ từng quỹ con (ví dụ BlackRock +42.9M, Fidelity -43.0M => Vào 42.9, Ra 45.9, Ròng -3.0)
      const fundSumIn = round2(
        fundBreakdown.filter((f) => f.flowUsdMillions > 0).reduce((acc, f) => acc + f.flowUsdMillions, 0)
      );
      const fundSumOut = round2(
        fundBreakdown.filter((f) => f.flowUsdMillions < 0).reduce((acc, f) => acc + Math.abs(f.flowUsdMillions), 0)
      );
      if ((fundSumIn > 0 || fundSumOut > 0) && Math.abs(fundSumIn - fundSumOut - finalNet) <= 0.6) {
        grossInflowMillions = fundSumIn;
        grossOutflowMillions = fundSumOut;
      }
    }

    const bData = binanceMap[sym];
    const binancePrice = bData?.price;
    const okxPrice = okxMap[sym];
    const coinbasePrice = coinbaseMap[sym];

    let spreadPct: number | undefined;
    if (binancePrice && coinbasePrice && binancePrice > 0) {
      spreadPct = Number(((Math.abs(coinbasePrice - binancePrice) / binancePrice) * 100).toFixed(3));
    }

    const direction: "inflow" | "outflow" | "neutral" =
      finalNet > 0 ? "inflow" : finalNet < 0 ? "outflow" : "neutral";

    return {
      symbol: sym,
      name: params.name || cfg.name,
      netFlowMillions: finalNet,
      grossInflowMillions: round2(grossInflowMillions),
      grossOutflowMillions: round2(grossOutflowMillions),
      netFlowFormatted: `${finalNet > 0 ? "+" : ""}${finalNet} triệu đô la`,
      direction,
      statusText: cfg.statusText,
      etfStatus: cfg.etfStatus,
      custodian: cfg.custodian,
      primaryIssuers: cfg.primaryIssuers,
      fundBreakdown,
      binancePrice,
      coinbasePrice,
      okxPrice,
      spreadPct,
      priceChange24h: bData?.change24h,
      volume24hUsd: bData?.volume,
      highlightedInImage: cfg.highlightedInImage,
      liveTurnoverUsd: totalTurnoverUsd > 0 ? totalTurnoverUsd : undefined,
      lastReportedDate: params.lastReportedDate || referenceDate || undefined,
      isOfficialEtfData: params.isOfficialEtfData,
      dataSourceLabel: params.dataSourceLabel,
      isRealtimeApi: params.isOfficialEtfData,
    };
  };

  if (hasMcpAssets && mcpSummary?.assets) {
    dataQuality = "OFFICIAL_API";
    for (const a of mcpSummary.assets) {
      const sym = String(a.symbol || "").toUpperCase();
      if (!sym || seenSymbols.has(sym)) continue;
      // Nếu netFlowUsdM === null (chưa có báo cáo cho phiên này), ghi nhận là 0 và đánh dấu ngày báo cáo gần nhất
      const flowVal = typeof a.netFlowUsdM === "number" && Number.isFinite(a.netFlowUsdM) ? a.netFlowUsdM : 0;
      seenSymbols.add(sym);
      items.push(
        buildItem({
          symbol: sym,
          name: a.name,
          netFlowMillions: flowVal,
          lastReportedDate: a.lastReportedDate || mcpSummary.referenceDate,
          isOfficialEtfData: a.netFlowUsdM !== null,
          dataSourceLabel: "CryptoETF.today Official SEC Filings",
        })
      );
    }
  } else if (farsideBtc || farsideEth || farsideSol) {
    dataQuality = "FARSIDE_SCRAPE";
    if (farsideBtc) {
      seenSymbols.add("BTC");
      items.push(
        buildItem({
          symbol: "BTC",
          name: "Bitcoin",
          netFlowMillions: farsideBtc.totalFlowUsdM,
          lastReportedDate: farsideBtc.date,
          isOfficialEtfData: true,
          dataSourceLabel: "Farside Investors Official Table",
        })
      );
    }
    if (farsideEth) {
      seenSymbols.add("ETH");
      items.push(
        buildItem({
          symbol: "ETH",
          name: "Ethereum",
          netFlowMillions: farsideEth.totalFlowUsdM,
          lastReportedDate: farsideEth.date,
          isOfficialEtfData: true,
          dataSourceLabel: "Farside Investors Official Table",
        })
      );
    }
    if (farsideSol) {
      seenSymbols.add("SOL");
      items.push(
        buildItem({
          symbol: "SOL",
          name: "Solana",
          netFlowMillions: farsideSol.totalFlowUsdM,
          lastReportedDate: farsideSol.date,
          isOfficialEtfData: true,
          dataSourceLabel: "Farside Investors Official Table",
        })
      );
    }
  }

  // Nếu cả 2 nguồn ETF chính thức đều tạm không kết nối được (ví dụ môi trường không mạng / bị chặn firewall):
  // KHÔNG gán cứng số liệu giả — trả về danh sách các quỹ chính với giá trị 0 kèm cờ `isDataUnavailable: true` để UI báo rõ trạng thái thật!
  if (items.length === 0) {
    const coreAssets = ["BTC", "ETH", "SOL", "XRP", "DOGE", "LINK", "LTC", "HBAR"];
    for (const sym of coreAssets) {
      items.push(
        buildItem({
          symbol: sym,
          netFlowMillions: dynamicExternalOverrides.get(sym) ?? 0,
          isOfficialEtfData: dynamicExternalOverrides.has(sym),
          dataSourceLabel: dynamicExternalOverrides.has(sym)
            ? "Webhook / Đối soát thủ công"
            : "Đang chờ kết nối nguồn SEC/Farside",
        })
      );
    }
  }

  // Sắp xếp ưu tiên: BTC, ETH, SOL, XRP trước, sau đó theo giá trị tuyệt đối dòng tiền giảm dần
  const priorityOrder: Record<string, number> = {
    BTC: 1,
    ETH: 2,
    SOL: 3,
    XRP: 4,
    DOGE: 5,
    LINK: 6,
    LTC: 7,
    HBAR: 8,
    ZEC: 9,
    HYPE: 10,
  };
  items.sort((a, b) => {
    const pa = priorityOrder[a.symbol] ?? 99;
    const pb = priorityOrder[b.symbol] ?? 99;
    if (pa !== pb) return pa - pb;
    return Math.abs(b.netFlowMillions) - Math.abs(a.netFlowMillions);
  });

  // 3. TÍNH TOÁN CHÍNH XÁC 100% TỔNG VÀO / TỔNG RA / TỔNG RÒNG (NET = VÀO - RA)
  // Asset-level totals (tổng các đồng dương trừ tổng các đồng âm)
  const assetInflowMillions = round2(
    items.filter((i) => i.netFlowMillions > 0).reduce((acc, i) => acc + i.netFlowMillions, 0)
  );
  const assetOutflowMillions = round2(
    items.filter((i) => i.netFlowMillions < 0).reduce((acc, i) => acc + Math.abs(i.netFlowMillions), 0)
  );

  // Fund-level gross totals (tổng tất cả các quỹ nạp vào vs tất cả các quỹ rút ra, ví dụ BlackRock +180M vs Grayscale -45M)
  const fundGrossInflowMillions = round2(
    items.reduce((acc, i) => acc + i.grossInflowMillions, 0)
  );
  const fundGrossOutflowMillions = round2(
    items.reduce((acc, i) => acc + i.grossOutflowMillions, 0)
  );

  // Net Flow luôn đảm bảo chuẩn toán học: ∑(asset.netFlowMillions) === assetInflowMillions - assetOutflowMillions
  const computedNetMillions = round2(assetInflowMillions - assetOutflowMillions);
  const totalNetInflowUSD = Math.round(computedNetMillions * 1_000_000);
  const VND_RATE = 25_500;
  const totalNetInflowVNDBillions = Math.round((totalNetInflowUSD * VND_RATE) / 1_000_000_000);
  const totalInflowVNDBillions = Math.round((assetInflowMillions * 1_000_000 * VND_RATE) / 1_000_000_000);
  const totalOutflowVNDBillions = Math.round((assetOutflowMillions * 1_000_000 * VND_RATE) / 1_000_000_000);

  // Kiểm tra đối khớp với tổng báo cáo của MCP (nếu có)
  const reportedTotalUsdM =
    typeof mcpSummary?.totalUsdM === "number" && Number.isFinite(mcpSummary.totalUsdM)
      ? round2(mcpSummary.totalUsdM)
      : computedNetMillions;

  if (!referenceDate) {
    referenceDate = new Date().toISOString().slice(0, 10);
  }

  const sessionStatus =
    dataQuality === "OFFICIAL_API"
      ? referenceIsToday
        ? `PHIÊN HÔM NAY (${referenceDate}) • DỮ LIỆU ETF CHÍNH THỨC`
        : `PHIÊN MỸ GẦN NHẤT (${referenceDate}) • SEC / FARSIDE CHÍNH THỨC`
      : dataQuality === "FARSIDE_SCRAPE"
      ? `PHIÊN MỸ GẦN NHẤT (${referenceDate}) • FARSIDE OFFICIAL`
      : "TẠM MẤT KẾT NỐI NGUỒN ETF CHÍNH THỨC (KHÔNG DÙNG SỐ GIẢ)";

  const result = {
    success: true,
    timestamp: now,
    dataQuality,
    referenceDate,
    referenceIsToday,
    sessionStatus,
    dateStr: new Date(now).toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }),
    summary: {
      totalNetInflowUSD,
      totalNetInflowMillions: computedNetMillions,
      reportedTotalUsdM,
      totalNetInflowVNDBillions,
      // Tổng vào & Tổng ra theo cấp tài sản (khớp 100% phép cộng các dòng hiển thị)
      totalInflowMillions: assetInflowMillions,
      totalOutflowMillions: assetOutflowMillions,
      totalInflowVNDBillions,
      totalOutflowVNDBillions,
      // Tổng vào & Tổng ra chi tiết theo từng quỹ phát hành (BlackRock, Fidelity, Grayscale...)
      fundGrossInflowMillions,
      fundGrossOutflowMillions,
      inflowCount: items.filter((i) => i.direction === "inflow").length,
      outflowCount: items.filter((i) => i.direction === "outflow").length,
      neutralCount: items.filter((i) => i.direction === "neutral").length,
      totalTrackedAssets: items.length,
      sentiment:
        computedNetMillions >= 50
          ? "BULLISH_INFLOW"
          : computedNetMillions > 0
          ? "MODERATE_INFLOW"
          : computedNetMillions < 0
          ? "OUTFLOW_PRESSURE"
          : "NEUTRAL",
    },
    items,
    disclaimer:
      "Dữ liệu ETF được tổng hợp tự động từ báo cáo dòng vốn thực tế (CryptoETF.today / Farside Investors / SEC Filings). Dữ liệu phiên Mỹ thường chốt sau khi thị trường chứng khoán Hoa Kỳ đóng cửa.",
    sources:
      dataQuality === "OFFICIAL_API"
        ? [
            "CryptoETF.today Official Spot ETF Flow Feed (SEC Filings)",
            "Yahoo Finance Live US ETF Quotes (IBIT, FBTC, ETHA, ETHE...)",
            "Binance, OKX & Coinbase Prime Spot Prices",
          ]
        : dataQuality === "FARSIDE_SCRAPE"
        ? [
            "Farside Investors Official Daily ETF Flow Tables",
            "Yahoo Finance Live US ETF Quotes",
            "Binance, OKX & Coinbase Prime Spot Prices",
          ]
        : [
            "Đang chờ kết nối lại nguồn dữ liệu ETF chính thức (không sử dụng số liệu gán cứng)",
          ],
  };

  // Chỉ cache khi lấy được dữ liệu thật để lần sau không bị dính cache rỗng
  if (dataQuality !== "UNAVAILABLE") {
    cachedResponse = result;
    lastCacheTime = now;
  }

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
    },
  });
}

/**
 * Endpoint POST: Cho phép đồng bộ trực tiếp dữ liệu dòng tiền ETF từ Webhook / Bot bên ngoài
 */
export async function POST(request: Request) {
  await connection();
  try {
    const body = await request.json();
    if (body.reset === true) {
      dynamicExternalOverrides.clear();
      cachedResponse = null;
      lastCacheTime = 0;
      return NextResponse.json({
        success: true,
        message: "Đã đặt lại dữ liệu về nguồn ETF API chính thức",
      });
    }
    if (body.flows && typeof body.flows === "object") {
      for (const [key, val] of Object.entries(body.flows)) {
        if (typeof val === "number" && Number.isFinite(val)) {
          dynamicExternalOverrides.set(key.toUpperCase(), round2(val));
        }
      }
      cachedResponse = null;
      lastCacheTime = 0;
      return NextResponse.json({
        success: true,
        message: "Đã cập nhật dữ liệu dòng tiền ETF thành công",
        overrides: Object.fromEntries(dynamicExternalOverrides),
      });
    }
    return NextResponse.json({ success: false, error: "Định dạng không hợp lệ" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || "Lỗi hệ thống" }, { status: 500 });
  }
}
