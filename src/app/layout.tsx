import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "재무 데이터 분석",
  description: "기업 재무 데이터를 한눈에 확인하고 AI 분석을 받아보세요.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
