"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { FinancialItem } from "@/lib/financial";

interface AIAnalysisProps {
  financialData: FinancialItem[];
  companyName: string;
  year: string;
  reprtLabel: string;
}

function renderMarkdown(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/^## (.+)$/gm, '<h2 class="text-base font-bold text-gray-800 mt-4 mb-1">$1</h2>')
    .replace(/^### (.+)$/gm, '<h3 class="text-sm font-semibold text-gray-700 mt-3 mb-1">$1</h3>')
    .replace(/^\d+\. (.+)$/gm, '<div class="flex gap-2 my-1"><span class="text-blue-500 font-bold shrink-0">•</span><span>$1</span></div>')
    .replace(/^- (.+)$/gm, '<div class="flex gap-2 my-1"><span class="text-gray-400 shrink-0">–</span><span>$1</span></div>')
    .replace(/\n\n/g, '<div class="my-2"></div>')
    .replace(/\n/g, "<br/>");
}

const RETRY_SECONDS = 65; // 분당 15회 제한 → 65초 대기
const MAX_AUTO_RETRIES = 2; // 자동 재시도 최대 횟수

type RateLimitType = "perMinute" | "daily" | null;

export default function AIAnalysis({
  financialData,
  companyName,
  year,
  reprtLabel,
}: AIAnalysisProps) {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rateLimitType, setRateLimitType] = useState<RateLimitType>(null);
  const [countdown, setCountdown] = useState(0);
  const autoRetryCount = useRef(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCountdown = useCallback((onDone: () => void) => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(RETRY_SECONDS);
    let remaining = RETRY_SECONDS;
    countdownRef.current = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(countdownRef.current!);
        countdownRef.current = null;
        onDone();
      }
    }, 1000);
  }, []);

  const analyze = useCallback(
    async (isAutoRetry = false) => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
      setCountdown(0);
      setLoading(true);
      setError(null);
      setAnalysis(null);
      setRateLimitType(null);

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ financialData, companyName, year, reprtLabel }),
        });
        const json = await res.json();

        if (!res.ok) {
          setError(json.error ?? "AI 분석 중 오류가 발생했습니다.");

          if (res.status === 429) {
            const type: RateLimitType = json.rateLimitType === "daily" ? "daily" : "perMinute";
            setRateLimitType(type);

            // 일일 한도 소진 → 자동 재시도 없음
            if (type === "daily") return;

            // 분당 한도: 자동 재시도 횟수 확인
            if (isAutoRetry) autoRetryCount.current += 1;

            if (autoRetryCount.current < MAX_AUTO_RETRIES) {
              startCountdown(() => analyze(true));
            }
            // MAX_AUTO_RETRIES 초과 시 카운트다운 없이 수동 버튼만 표시
          }
          return;
        }

        autoRetryCount.current = 0;
        setAnalysis(json.analysis);
      } catch {
        setError("네트워크 오류가 발생했습니다.");
      } finally {
        setLoading(false);
      }
    },
    [financialData, companyName, year, reprtLabel, startCountdown]
  );

  useEffect(() => {
    autoRetryCount.current = 0;
    analyze(false);
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [analyze]);

  const canAutoRetry = rateLimitType === "perMinute" && autoRetryCount.current < MAX_AUTO_RETRIES;

  return (
    <div className="mt-6 bg-gradient-to-br from-violet-50 to-blue-50 rounded-2xl border border-violet-100 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 flex items-center justify-center shadow">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <div>
          <h2 className="font-bold text-gray-800">AI 재무 분석</h2>
          <p className="text-xs text-gray-400">Powered by Gemini</p>
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center py-10 gap-3">
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2.5 h-2.5 rounded-full bg-violet-400 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
          <p className="text-sm text-gray-400">AI가 재무 데이터를 분석하는 중...</p>
        </div>
      )}

      {error && !loading && (
        <div className={`border rounded-xl p-4 ${
          rateLimitType === "daily"
            ? "bg-red-50 border-red-200"
            : "bg-amber-50 border-amber-200"
        }`}>
          <div className="flex items-start gap-3">
            <svg className={`w-5 h-5 shrink-0 mt-0.5 ${rateLimitType === "daily" ? "text-red-400" : "text-amber-500"}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <div className="flex-1">
              <p className={`text-sm font-medium ${rateLimitType === "daily" ? "text-red-700" : "text-amber-800"}`}>
                {error}
              </p>

              {/* 분당 제한: 카운트다운 또는 수동 재시도 버튼 */}
              {rateLimitType === "perMinute" && (
                <div className="mt-3">
                  {countdown > 0 && canAutoRetry ? (
                    <>
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="flex-1 bg-amber-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-amber-400 h-2 rounded-full transition-all duration-1000"
                            style={{ width: `${((RETRY_SECONDS - countdown) / RETRY_SECONDS) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-amber-600 font-mono shrink-0 w-10 text-right">
                          {countdown}초
                        </span>
                      </div>
                      <p className="text-xs text-amber-600">
                        {countdown}초 후 자동으로 재시도합니다. (자동 재시도 {autoRetryCount.current + 1}/{MAX_AUTO_RETRIES})
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-amber-600 mb-2">
                        자동 재시도 횟수를 초과했습니다. 1분 후 직접 재시도해주세요.
                      </p>
                      <button
                        onClick={() => { autoRetryCount.current = 0; analyze(false); }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium
                          rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        다시 분석하기
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* 일일 한도 소진: 재시도 없음 */}
              {rateLimitType === "daily" && (
                <p className="text-xs text-red-500 mt-2">
                  내일 자정(UTC) 이후 한도가 초기화됩니다.
                </p>
              )}

              {/* 기타 오류: 수동 재시도 */}
              {!rateLimitType && (
                <button
                  onClick={() => analyze(false)}
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium
                    rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition"
                >
                  다시 시도
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {analysis && !loading && (
        <>
          <div
            className="text-sm text-gray-700 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(analysis) }}
          />
          <button
            onClick={() => { autoRetryCount.current = 0; analyze(false); }}
            className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400
              hover:text-violet-600 transition border border-gray-200 rounded-lg hover:border-violet-300"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            분석 다시 받기
          </button>
        </>
      )}
    </div>
  );
}
