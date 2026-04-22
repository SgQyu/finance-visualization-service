const fs = require("fs");
const path = require("path");
const AdmZip = require("adm-zip");
const { XMLParser } = require("fast-xml-parser");

// .env.local 로드 (로컬 개발용, Vercel에서는 대시보드 환경변수 사용)
const envPath = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, "utf-8")
    .split("\n")
    .forEach((line) => {
      const eqIdx = line.indexOf("=");
      if (eqIdx === -1) return;
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim();
      if (key && !process.env[key]) process.env[key] = val;
    });
}

const apiKey = process.env.OPENDART_API_KEY;
if (!apiKey || apiKey === "your_opendart_api_key_here") {
  console.error("✗ OPENDART_API_KEY가 설정되지 않았습니다. .env.local 또는 환경변수를 확인하세요.");
  process.exit(1);
}

const outputPath = path.join(__dirname, "..", "public", "corp_data.json");

async function main() {
  const url = `https://opendart.fss.or.kr/api/corpCode.xml?crtfc_key=${apiKey}`;

  console.log("→ OpenDART 고유번호 API 호출 중...");
  const res = await fetch(url);

  if (!res.ok) {
    console.error(`✗ API 호출 실패: HTTP ${res.status}`);
    process.exit(1);
  }

  const contentType = res.headers.get("content-type") ?? "";

  // API 키 오류 등은 XML(text)로 반환됨
  if (contentType.includes("text") || contentType.includes("xml")) {
    const text = await res.text();
    console.error("✗ API 오류 응답:", text.slice(0, 300));
    process.exit(1);
  }

  const buffer = Buffer.from(await res.arrayBuffer());

  // ZIP 압축 해제 → 내부 XML 추출
  const zip = new AdmZip(buffer);
  const entry = zip.getEntries().find((e) => e.entryName.endsWith(".xml"));
  if (!entry) {
    console.error("✗ ZIP 파일 내에 XML이 없습니다.");
    process.exit(1);
  }

  const xmlContent = entry.getData().toString("utf-8");

  // XML 파싱
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: true,
    trimValues: true,
  });

  const parsed = parser.parse(xmlContent);
  const items = parsed?.result?.list ?? [];

  const corpList = (Array.isArray(items) ? items : [items])
    .filter((item) => item.corp_code && item.corp_name)
    .map((item) => ({
      corp_code: String(item.corp_code).padStart(8, "0"),
      corp_name: String(item.corp_name).trim(),
      corp_eng_name: String(item.corp_eng_name ?? "").trim(),
      stock_code: item.stock_code ? String(item.stock_code).trim() : "",
    }));

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(corpList, null, 2), "utf-8");

  console.log(`✓ ${corpList.length}개 회사 데이터 → public/corp_data.json`);
}

main().catch((err) => {
  console.error("✗ 오류 발생:", err.message);
  process.exit(1);
});
