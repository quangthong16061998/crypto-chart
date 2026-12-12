import { NextResponse } from "next/server";
import { connection } from "next/server";

export interface FearGreedDay {
  value: number;
  classification: string;
  classificationVi: string;
  timestamp: number;
  dateStr: string;
}

let cachedSentiment: any = null;
let lastSentimentFetch = 0;
const SENTIMENT_TTL_MS = 5 * 60 * 1000; // 5 phút

function translateClassification(cls: string): string {
  const lower = cls.toLowerCase();
  if (lower.includes("extreme fear")) return "Sợ Hãi Tột Độ";
  if (lower.includes("fear")) return "Sợ Hãi";
  if (lower.includes("extreme greed")) return "Tham Lam Tột Độ";
  if (lower.includes("greed")) return "Tham Lam";
  return "Trung Lập";
}

function getSentimentAdvice(score: number): string {
  if (score <= 25) {
    return "Thị trường đang Sợ Hãi Tột Độ — Lịch sử cho thấy đây thường là vùng tích lũy DCA dài hạn rất tốt cho BTC & Top Layer 1.";
  }
  if (score <= 45) {
    return "Tâm lý thận trọng / Sợ hãi nhẹ — Phù hợp chia vốn gom dần các đồng coin có dòng tiền cá mập rút ví dương.";
  }
  if (score <= 55) {
    return "Tâm lý thị trường cân bằng — Ưu tiên chọn lọc đồng coin có dòng tiền ETF và thanh khoản dẫn dắt.";
  }
  if (score <= 75) {
    return "Thị trường đang hưng phấn (Tham Lam) — Hạn chế mua đuổi coin đã tăng nóng RSI > 70, ưu tiên chốt lời từng phần.";
  }
  return "Cảnh báo Tham Lam Tột Độ — Rủi ro điều chỉnh ngắn hạn cao, siết chặt Stop-Loss và giữ tỷ trọng tiền mặt an toàn.";
}

export async function GET() {
  await connection();
  const now = Date.now();

  if (cachedSentiment && now - lastSentimentFetch < SENTIMENT_TTL_MS) {
    return NextResponse.json(cachedSentiment, {
      headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" },
    });
  }

  try {
    const res = await fetch("https://api.alternative.me/fng/?limit=7", {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data) && json.data.length > 0) {
        const history: FearGreedDay[] = json.data.map((d: any) => {
          const val = parseInt(d.value, 10) || 50;
          const ts = (parseInt(d.timestamp, 10) || Math.floor(now / 1000)) * 1000;
          return {
            value: val,
            classification: d.value_classification || "Neutral",
            classificationVi: translateClassification(d.value_classification || "Neutral"),
            timestamp: ts,
            dateStr: new Date(ts).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
          };
        });

        const current = history[0];
        const yesterday = history[1] || current;
        const weekAgo = history[history.length - 1] || current;

        const payload = {
          success: true,
          timestamp: now,
          source: "Alternative.me Live API",
          current: {
            ...current,
            deltaYesterday: current.value - yesterday.value,
            delta7d: current.value - weekAgo.value,
            advice: getSentimentAdvice(current.value),
          },
          history: history.reverse(),
        };

        cachedSentiment = payload;
        lastSentimentFetch = now;

        return NextResponse.json(payload, {
          headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" },
        });
      }
    }
  } catch (err) {
    console.warn("Fear & Greed API warning:", err);
  }

  if (cachedSentiment) {
    return NextResponse.json(cachedSentiment);
  }

  return NextResponse.json({
    success: true,
    timestamp: now,
    source: "Fallback Neutral",
    current: {
      value: 52,
      classification: "Neutral",
      classificationVi: "Trung Lập",
      timestamp: now,
      dateStr: new Date(now).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
      deltaYesterday: 0,
      delta7d: 0,
      advice: getSentimentAdvice(52),
    },
    history: [],
  });
}

