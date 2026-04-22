import { readFile } from "fs/promises";
import path from "path";
import { Corp } from "@/lib/corp";
import CompanyClient from "./CompanyClient";

interface PageProps {
  params: Promise<{ corp_code: string }>;
}

async function getCorpInfo(corp_code: string): Promise<Corp | null> {
  try {
    const filePath = path.join(process.cwd(), "public", "corp_data.json");
    const raw = await readFile(filePath, "utf-8");
    const list: Corp[] = JSON.parse(raw);
    return list.find((c) => c.corp_code === corp_code) ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps) {
  const { corp_code } = await params;
  const corp = await getCorpInfo(corp_code);
  return {
    title: corp ? `${corp.corp_name} 재무분석` : `재무분석 - ${corp_code}`,
  };
}

export default async function CompanyPage({ params }: PageProps) {
  const { corp_code } = await params;
  const corp = await getCorpInfo(corp_code);

  return <CompanyClient corp_code={corp_code} corp={corp} />;
}
