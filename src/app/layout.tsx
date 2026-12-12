import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "WhalePulse Pro Radar | Nên Đánh Gì, Dòng Tiền ETF, Cá Voi & Cá Mập Top 300",
  description:
    "Nền tảng phân tích dòng tiền Crypto chuyên nghiệp: Trung tâm Nên Đánh Gì Hiện Tại Top 100, Dòng tiền ETF theo Ngày/Tuần/Tháng, Radar Cá Voi & Cá Mập Top 100/200/300 và Biểu đồ dòng tiền ngày.",
  keywords: [
    "Crypto Whale Alerts",
    "Bitcoin ETF Flows",
    "Smart Money Tracker",
    "Crypto Dashboard",
    "Whale Shark Onchain",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#07090e] text-slate-100 font-sans transition-colors duration-300"
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
