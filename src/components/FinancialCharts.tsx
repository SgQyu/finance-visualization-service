"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { formatAmount, ChartRow, FinancialRatios } from "@/lib/financial";

interface FinancialChartsProps {
  assetData: ChartRow[];
  liabilityData: ChartRow[];
  isDetailData: ChartRow[];
  equityData: ChartRow[];
  ratios: FinancialRatios;
  periods: string[];
}

// 기간별 색상 팔레트
const PERIOD_COLORS = ["#3b82f6", "#60a5fa", "#bfdbfe"];

// 누적 차트 계정별 색상
const ASSET_COLORS: Record<string, string> = {
  유동자산: "#3b82f6",
  비유동자산: "#1d4ed8",
};
const LIABILITY_COLORS: Record<string, string> = {
  유동부채: "#f87171",
  비유동부채: "#dc2626",
  자본총계: "#34d399",
};
const EQUITY_COLORS: Record<string, string> = {
  자본금: "#8b5cf6",
  이익잉여금: "#a78bfa",
  기타자본: "#ddd6fe",
};

const formatYAxis = (v: number) => formatAmount(v);

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + (p.value || 0), 0);
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm min-w-[180px]">
      <p className="font-semibold text-gray-700 mb-2">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-3 py-0.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm inline-block shrink-0" style={{ background: p.color }} />
            <span className="text-gray-500">{p.name}</span>
          </div>
          <span className="font-mono font-medium text-gray-800">{formatAmount(p.value)}원</span>
        </div>
      ))}
      {payload.length > 1 && (
        <div className="border-t border-gray-100 mt-2 pt-2 flex justify-between text-xs font-semibold text-gray-600">
          <span>합계</span>
          <span className="font-mono">{formatAmount(total)}원</span>
        </div>
      )}
    </div>
  );
};

// 누적 막대 차트
function StackedChart({
  title,
  data,
  keys,
  colors,
  subtitle,
}: {
  title: string;
  data: ChartRow[];
  keys: string[];
  colors: Record<string, string>;
  subtitle?: string;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#6b7280" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatYAxis}
            tick={{ fontSize: 10, fill: "#9ca3af" }}
            axisLine={false}
            tickLine={false}
            width={65}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
          {keys.map((key, i) => (
            <Bar
              key={key}
              dataKey={key}
              stackId="a"
              fill={colors[key] ?? PERIOD_COLORS[i]}
              radius={i === keys.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 그룹 막대 차트
function GroupedChart({
  title,
  data,
  periods,
  subtitle,
}: {
  title: string;
  data: ChartRow[];
  periods: string[];
  subtitle?: string;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#6b7280" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatYAxis}
            tick={{ fontSize: 10, fill: "#9ca3af" }}
            axisLine={false}
            tickLine={false}
            width={65}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
          {periods.map((p, i) => (
            <Bar
              key={p}
              dataKey={p}
              fill={PERIOD_COLORS[i] ?? "#93c5fd"}
              radius={[4, 4, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 재무비율 카드
function RatioCard({
  label,
  value,
  suffix = "%",
  description,
  colorFn,
}: {
  label: string;
  value: number;
  suffix?: string;
  description: string;
  colorFn: (v: number) => string;
}) {
  const color = colorFn(value);
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-2">
      <p className="text-xs text-gray-400 font-medium">{label}</p>
      <p className={`text-3xl font-bold tabular-nums ${color}`}>
        {isFinite(value) ? value.toFixed(1) : "–"}{suffix}
      </p>
      <p className="text-xs text-gray-400 leading-relaxed">{description}</p>
    </div>
  );
}

export default function FinancialCharts({
  assetData,
  liabilityData,
  isDetailData,
  equityData,
  ratios,
  periods,
}: FinancialChartsProps) {
  return (
    <div className="space-y-6">
      {/* 재무상태표 */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          재무상태표 (Balance Sheet)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <StackedChart
            title="자산 구성"
            subtitle="유동자산(단기) + 비유동자산(장기)"
            data={assetData}
            keys={["유동자산", "비유동자산"]}
            colors={ASSET_COLORS}
          />
          <StackedChart
            title="부채·자본 구조"
            subtitle="유동부채 + 비유동부채 + 자본총계"
            data={liabilityData}
            keys={["유동부채", "비유동부채", "자본총계"]}
            colors={LIABILITY_COLORS}
          />
        </div>
      </div>

      {/* 손익계산서 */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          손익계산서 (Income Statement)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <GroupedChart
            title="수익 4단계 비교"
            subtitle="매출 → 영업이익 → 법인세전 → 당기순이익"
            data={isDetailData}
            periods={periods}
          />
          <StackedChart
            title="자본 내역"
            subtitle="자본금 + 이익잉여금 + 기타자본"
            data={equityData}
            keys={["자본금", "이익잉여금", "기타자본"]}
            colors={EQUITY_COLORS}
          />
        </div>
      </div>

      {/* 재무비율 */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          주요 재무비율 (당기 기준)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <RatioCard
            label="부채비율"
            value={ratios.debtRatio}
            description="부채총계 ÷ 자본총계 × 100. 100% 미만 안정, 200% 초과 주의"
            colorFn={(v) =>
              v < 100 ? "text-emerald-600" : v < 200 ? "text-amber-500" : "text-red-500"
            }
          />
          <RatioCard
            label="영업이익률"
            value={ratios.opMargin}
            description="영업이익 ÷ 매출액 × 100. 높을수록 본업 수익성 우수"
            colorFn={(v) => (v >= 0 ? "text-blue-600" : "text-red-500")}
          />
          <RatioCard
            label="순이익률"
            value={ratios.netMargin}
            description="당기순이익 ÷ 매출액 × 100. 최종 이익 창출 효율"
            colorFn={(v) => (v >= 0 ? "text-violet-600" : "text-red-500")}
          />
        </div>
      </div>
    </div>
  );
}
