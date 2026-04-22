"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Corp, fetchCorpList, searchCorps } from "@/lib/corp";

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Corp[]>([]);
  const [corpList, setCorpList] = useState<Corp[]>([]);
  const [loading, setLoading] = useState(true);
  const [focused, setFocused] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchCorpList()
      .then(setCorpList)
      .finally(() => setLoading(false));
  }, []);

  const handleChange = useCallback(
    (value: string) => {
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setResults(searchCorps(corpList, value).slice(0, 20));
      }, 300);
    },
    [corpList]
  );

  const handleSelect = (corp: Corp) => {
    setQuery(corp.corp_name);
    setResults([]);
    router.push(`/company/${corp.corp_code}`);
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
        </span>
        <input
          type="text"
          value={query}
          placeholder={loading ? "데이터 로딩 중..." : "회사명 또는 종목코드 입력 (예: 삼성전자, 005930)"}
          disabled={loading}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          className="w-full pl-12 pr-4 py-4 text-base rounded-2xl border border-gray-200
            bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500
            focus:border-transparent disabled:opacity-50 transition"
        />
        {query && (
          <button
            onClick={() => { setQuery(""); setResults([]); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {focused && results.length > 0 && (
        <ul className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          {results.map((corp) => (
            <li
              key={corp.corp_code}
              onMouseDown={() => handleSelect(corp)}
              className="flex items-center justify-between px-5 py-3 hover:bg-blue-50
                cursor-pointer transition border-b border-gray-50 last:border-0"
            >
              <div>
                <span className="font-semibold text-gray-800">{corp.corp_name}</span>
                {corp.corp_eng_name && (
                  <span className="ml-2 text-sm text-gray-400">{corp.corp_eng_name}</span>
                )}
              </div>
              <div className="flex gap-2 text-xs text-gray-500 shrink-0 ml-4">
                {corp.stock_code && (
                  <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-mono">
                    {corp.stock_code}
                  </span>
                )}
                <span className="bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-mono">
                  {corp.corp_code}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {focused && query.length >= 1 && results.length === 0 && !loading && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 px-5 py-4 text-sm text-gray-500">
          &quot;{query}&quot;에 해당하는 회사를 찾을 수 없습니다.
        </div>
      )}
    </div>
  );
}
