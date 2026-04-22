"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Corp } from "@/lib/corp";
import {
  FinancialResponse,
  REPRT_CODES,
  extractChartData,
  getAvailableFsDivs,
} from "@/lib/financial";
import FinancialCharts from "@/components/FinancialCharts";
import AIAnalysis from "@/components/AIAnalysis";

const YEARS = Array.from({ length: new Date().getFullYear() - 2014 }, (_, i) =>
  String(new Date().getFullYear() - i - 1)
);

export default function CompanyClient({
  corp_code,
  corp,
}: {
  corp_code: string;
  corp: Corp | null;
}) {
  const [year, setYear] = useState(String(new Date().getFullYear() - 1));
  const [reprtCode, setReprtCode] = useState("11011");
  const [fsDivPref, setFsDivPref] = useState<"CFS" | "OFS">("CFS");
  const [data, setData] = useState<FinancialResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAI, setShowAI] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setData(null);
    setShowAI(false);

    try {
      const res = await fetch(
        `/api/financial?corp_code=${corp_code}&bsns_year=${year}&reprt_code=${reprtCode}`
      );
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "데이터를 불러오지 못했습니다.");
        return;
      }

      setData(json);

      // 응답에 CFS가 있으면 CFS 우선, 없으면 OFS로 초기화
      const divs = getAvailableFsDivs(json.list ?? []);
      setFsDivPref(divs.includes("CFS") ? "CFS" : "OFS");
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [corp_code, year, reprtCode]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const availableFsDivs = data ? getAvailableFsDivs(data.list) : [];
  const chartData = data?.list ? extractChartData(data.list, fsDivPref, reprtCode) : null;
  const companyName = corp?.corp_name ?? corp_code;
  const reprtLabel = REPRT_CODES.find((r) => r.code === reprtCode)?.label ?? "";
  const rcept_no = data?.list?.[0]?.rcept_no;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* Back link */}
        <div className="flex items-center gap-3 mb-8">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-blue-600 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            검색으로 돌아가기
          </Link>
        </div>

        {/* Company info + controls */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{companyName}</h1>
              {corp?.corp_eng_name && (
                <p className="text-gray-400 text-sm mt-0.5">{corp.corp_eng_name}</p>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                {corp?.stock_code && (
                  <span className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full font-mono">
                    종목코드 {corp.stock_code}
                  </span>
                )}
                <span className="text-xs bg-gray-100 text-gray-500 px-2.5 py-1 rounded-full font-mono">
                  {corp_code}
                </span>
                {rcept_no && (
                  <a
                    href={`https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${rcept_no}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs bg-emerald-50 text-emerald-600
                      px-2.5 py-1 rounded-full hover:bg-emerald-100 transition font-medium"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    DART 원문
                  </a>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap gap-3 items-center">
              {/* CFS / OFS toggle — 두 종류 모두 있을 때만 표시 */}
              {availableFsDivs.length > 1 && (
                <div className="flex rounded-xl border border-gray-200 overflow-hidden text-sm">
                  {(["CFS", "OFS"] as const).map((div) => (
                    <button
                      key={div}
                      onClick={() => setFsDivPref(div)}
                      className={`px-3 py-2 transition ${
                        fsDivPref === div
                          ? "bg-blue-600 text-white font-medium"
                          : "bg-white text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      {div === "CFS" ? "연결" : "개별"}
                    </button>
                  ))}
                </div>
              )}

              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl border border-gray-200 bg-white
                  focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}년</option>
                ))}
              </select>

              <select
                value={reprtCode}
                onChange={(e) => setReprtCode(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl border border-gray-200 bg-white
                  focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {REPRT_CODES.map((r) => (
                  <option key={r.code} value={r.code}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-8 h-8 border-[3px] border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm">재무 데이터를 불러오는 중...</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center">
            <svg className="w-10 h-10 text-red-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <p className="text-red-600 font-medium">{error}</p>
          </div>
        )}

        {/* Chart area */}
        {chartData && !loading && (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-500">
                {year}년 {reprtLabel}
                {chartData.fsNm && (
                  <span className="ml-2 text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                    {chartData.fsNm}
                  </span>
                )}
                {reprtCode !== "11011" && (
                  <span className="ml-2 text-xs bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full">
                    손익 = 연초 누적
                  </span>
                )}
                <span className="ml-2 text-xs text-gray-400">· 단위: 원</span>
              </p>
            </div>

            <FinancialCharts
              assetData={chartData.assetData}
              liabilityData={chartData.liabilityData}
              isDetailData={chartData.isDetailData}
              equityData={chartData.equityData}
              ratios={chartData.ratios}
              periods={chartData.periods}
            />

            {/* AI Analysis */}
            {!showAI ? (
              <div className="mt-6 text-center">
                <button
                  onClick={() => setShowAI(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r
                    from-violet-600 to-blue-600 text-white rounded-xl font-medium
                    hover:from-violet-700 hover:to-blue-700 transition shadow-md"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  AI로 재무 분석 받기
                </button>
              </div>
            ) : (
              <AIAnalysis
                financialData={data!.list}
                companyName={companyName}
                year={year}
                reprtLabel={reprtLabel}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
