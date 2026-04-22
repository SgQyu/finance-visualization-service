export interface Corp {
  corp_code: string;
  corp_name: string;
  corp_eng_name: string;
  stock_code: string;
}

export async function fetchCorpList(): Promise<Corp[]> {
  const res = await fetch("/corp_data.json");
  if (!res.ok) throw new Error("회사 데이터를 불러오지 못했습니다.");
  return res.json();
}

export function searchCorps(list: Corp[], query: string): Corp[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return list.filter(
    (c) =>
      c.corp_name.toLowerCase().includes(q) ||
      c.corp_eng_name.toLowerCase().includes(q) ||
      c.stock_code.includes(q)
  );
}
