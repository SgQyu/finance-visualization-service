export interface FinancialItem {
  rcept_no: string;
  bsns_year: string;
  stock_code: string;
  reprt_code: string;
  account_nm: string;
  fs_div: string;
  fs_nm: string;
  sj_div: string;
  sj_nm: string;
  thstrm_nm: string;
  thstrm_dt: string;
  thstrm_amount: string;
  thstrm_add_amount: string;
  frmtrm_nm: string;
  frmtrm_dt: string;
  frmtrm_amount: string;
  frmtrm_add_amount: string;
  bfefrmtrm_nm: string;
  bfefrmtrm_dt: string;
  bfefrmtrm_amount: string;
  ord: string;
  currency: string;
}

export interface FinancialResponse {
  status: string;
  message: string;
  list: FinancialItem[];
}

export const REPRT_CODES = [
  { code: "11011", label: "사업보고서 (연간)" },
  { code: "11012", label: "반기보고서" },
  { code: "11013", label: "1분기보고서" },
  { code: "11014", label: "3분기보고서" },
];

export const DART_ERRORS: Record<string, string> = {
  "010": "등록되지 않은 API 키입니다.",
  "011": "일시적으로 사용 중지된 API 키입니다. (오픈API에 등록됐으나 사용 중지 상태)",
  "012": "접근할 수 없는 IP입니다.",
  "013": "조회된 데이터가 없습니다. 연도·보고서 종류를 변경해보세요.",
  "014": "파일이 존재하지 않습니다.",
  "020": "요청 한도를 초과했습니다. (일 20,000건 초과)",
  "021": "조회 가능한 회사 수를 초과했습니다. (최대 100건)",
  "100": "잘못된 파라미터 값입니다.",
  "101": "부적절한 접근입니다.",
  "800": "시스템 점검으로 서비스가 중지 중입니다.",
  "900": "정의되지 않은 오류가 발생했습니다.",
  "901": "API 키의 개인정보 보유기간이 만료됐습니다. 관리자(opendart@fss.or.kr)에 문의하세요.",
};

// DART API는 회사·보고서 종류에 따라 계정명이 다르게 올 수 있음
const ACCOUNT_ALIASES: Record<string, string[]> = {
  // 재무상태표 (BS)
  "유동자산":           ["유동자산"],
  "비유동자산":         ["비유동자산"],
  "자산총계":           ["자산총계"],
  "유동부채":           ["유동부채"],
  "비유동부채":         ["비유동부채"],
  "부채총계":           ["부채총계"],
  "자본금":             ["자본금"],
  "이익잉여금":         ["이익잉여금", "이익잉여금(결손금)"],
  "자본총계":           ["자본총계"],
  // 손익계산서 (IS)
  "매출액":             ["매출액", "수익(매출액)", "영업수익"],
  "영업이익":           ["영업이익", "영업이익(손실)"],
  "법인세차감전순이익": ["법인세차감전 순이익", "법인세비용차감전순이익", "법인세차감전순이익"],
  "당기순이익":         ["당기순이익", "당기순이익(손실)", "당기순손익", "연결당기순이익"],
};

// sj_div 범위 안에서 alias 목록으로 항목 탐색.
// 중복 항목은 ord 오름차순 첫 번째(상위 합계 항목)를 반환.
function findItem(
  items: FinancialItem[],
  accountKey: string,
  sjDiv: "BS" | "IS"
): FinancialItem | undefined {
  const scoped = items.filter((i) => i.sj_div === sjDiv);
  const aliases = ACCOUNT_ALIASES[accountKey] ?? [accountKey];

  for (const alias of aliases) {
    const matches = scoped.filter((i) => i.account_nm === alias);
    if (matches.length > 0)
      return matches.sort((a, b) => Number(a.ord) - Number(b.ord))[0];
  }
  for (const alias of aliases) {
    const matches = scoped.filter((i) => i.account_nm.includes(alias));
    if (matches.length > 0)
      return matches.sort((a, b) => Number(a.ord) - Number(b.ord))[0];
  }
  return undefined;
}

export function parseAmount(str: string): number {
  if (!str) return 0;
  return parseInt(str.replace(/[^-\d]/g, ""), 10) || 0;
}

export function formatAmount(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000_000) {
    return `${sign}${(abs / 1_000_000_000_000).toFixed(1)}조`;
  }
  if (abs >= 100_000_000) {
    return `${sign}${Math.round(abs / 100_000_000).toLocaleString()}억`;
  }
  return `${sign}${abs.toLocaleString()}`;
}

export function getAvailableFsDivs(items: FinancialItem[]): ("CFS" | "OFS")[] {
  const divs = new Set(items.map((i) => i.fs_div));
  const result: ("CFS" | "OFS")[] = [];
  if (divs.has("CFS")) result.push("CFS");
  if (divs.has("OFS")) result.push("OFS");
  return result;
}

export function filterByFsDiv(
  items: FinancialItem[],
  fsDivPref: "CFS" | "OFS"
): FinancialItem[] {
  const filtered = items.filter((i) => i.fs_div === fsDivPref);
  return filtered.length > 0 ? filtered : items;
}

export interface ChartRow {
  name: string;
  [key: string]: string | number;
}

export interface FinancialRatios {
  debtRatio: number;       // 부채비율 = 부채총계 / 자본총계 × 100
  opMargin: number;        // 영업이익률 = 영업이익 / 매출액 × 100
  netMargin: number;       // 순이익률 = 당기순이익 / 매출액 × 100
}

export function extractChartData(
  items: FinancialItem[],
  fsDivPref: "CFS" | "OFS" = "CFS",
  reprtCode: string = "11011"
) {
  const filtered = filterByFsDiv(items, fsDivPref);
  const isAnnual = reprtCode === "11011";

  const thstrm = filtered[0]?.thstrm_nm ?? "당기";
  const frmtrm = filtered[0]?.frmtrm_nm ?? "전기";
  const bfefrmtrm = filtered[0]?.bfefrmtrm_nm ?? "";
  const fsNm = filtered[0]?.fs_nm ?? "";

  // 금액 추출 헬퍼
  const amt = (key: string, sjDiv: "BS" | "IS", field: keyof FinancialItem) => {
    const item = findItem(filtered, key, sjDiv);
    return item ? parseAmount(item[field] as string) : 0;
  };

  // IS 누적금액 사용 (분기·반기 보고서)
  const isAmt = (key: string, field: keyof FinancialItem, addField: keyof FinancialItem) => {
    const item = findItem(filtered, key, "IS");
    if (!item) return 0;
    const addVal = parseAmount(item[addField] as string);
    const val = parseAmount(item[field] as string);
    return !isAnnual && addVal !== 0 ? addVal : val;
  };

  const periods = [
    { label: thstrm, field: "thstrm_amount" as keyof FinancialItem, addField: "thstrm_add_amount" as keyof FinancialItem },
    { label: frmtrm, field: "frmtrm_amount" as keyof FinancialItem, addField: "frmtrm_add_amount" as keyof FinancialItem },
    ...(bfefrmtrm ? [{ label: bfefrmtrm, field: "bfefrmtrm_amount" as keyof FinancialItem, addField: "bfefrmtrm_amount" as keyof FinancialItem }] : []),
  ];

  // ① 자산 구성: 유동자산 + 비유동자산 누적
  const assetData: ChartRow[] = periods.map(({ label, field }) => ({
    name: label,
    유동자산: amt("유동자산", "BS", field),
    비유동자산: amt("비유동자산", "BS", field),
  }));

  // ② 부채·자본 구조: 유동부채 + 비유동부채 + 자본총계 누적
  const liabilityData: ChartRow[] = periods.map(({ label, field }) => ({
    name: label,
    유동부채: amt("유동부채", "BS", field),
    비유동부채: amt("비유동부채", "BS", field),
    자본총계: amt("자본총계", "BS", field),
  }));

  // ③ 손익 4단계: 매출액, 영업이익, 법인세전순이익, 당기순이익
  const isDetailData: ChartRow[] = [
    { key: "매출액", label: "매출액" },
    { key: "영업이익", label: "영업이익" },
    { key: "법인세차감전순이익", label: "법인세전순이익" },
    { key: "당기순이익", label: "당기순이익" },
  ].map(({ key, label }) => {
    const row: ChartRow = { name: label };
    periods.forEach(({ label: p, field, addField }) => {
      row[p] = key === "매출액" || key === "법인세차감전순이익"
        ? amt(key, "IS", field)
        : isAmt(key, field, addField);
    });
    return row;
  });

  // ④ 자본 내역: 자본금, 이익잉여금, 기타자본
  const equityData: ChartRow[] = periods.map(({ label, field }) => {
    const total = amt("자본총계", "BS", field);
    const capital = amt("자본금", "BS", field);
    const retained = amt("이익잉여금", "BS", field);
    return {
      name: label,
      자본금: capital,
      이익잉여금: retained,
      기타자본: total - capital - retained,
    };
  });

  // ⑤ 재무비율 (당기 기준)
  const totalDebt = amt("부채총계", "BS", "thstrm_amount");
  const totalEquity = amt("자본총계", "BS", "thstrm_amount");
  const revenue = isAmt("매출액", "thstrm_amount", "thstrm_add_amount");
  const opIncome = isAmt("영업이익", "thstrm_amount", "thstrm_add_amount");
  const netIncome = isAmt("당기순이익", "thstrm_amount", "thstrm_add_amount");

  const ratios: FinancialRatios = {
    debtRatio: totalEquity !== 0 ? (totalDebt / totalEquity) * 100 : 0,
    opMargin: revenue !== 0 ? (opIncome / revenue) * 100 : 0,
    netMargin: revenue !== 0 ? (netIncome / revenue) * 100 : 0,
  };

  // 기존 호환용
  const bsData: ChartRow[] = ["자산총계", "부채총계", "자본총계"].map((name) => {
    const row: ChartRow = { name };
    periods.forEach(({ label, field }) => { row[label] = amt(name, "BS", field); });
    return row;
  });

  const isData: ChartRow[] = ["매출액", "영업이익", "당기순이익"].map((name) => {
    const row: ChartRow = { name };
    periods.forEach(({ label, field, addField }) => { row[label] = isAmt(name, field, addField); });
    return row;
  });

  return {
    bsData, isData,
    assetData, liabilityData, isDetailData, equityData,
    ratios,
    thstrm, frmtrm, bfefrmtrm, fsNm,
    periods: periods.map((p) => p.label),
  };
}
