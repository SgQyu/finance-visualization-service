import { NextRequest, NextResponse } from "next/server";
import { DART_ERRORS } from "@/lib/financial";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const corp_code = searchParams.get("corp_code");
  const bsns_year = searchParams.get("bsns_year");
  const reprt_code = searchParams.get("reprt_code");

  if (!corp_code || !bsns_year || !reprt_code) {
    return NextResponse.json(
      { error: "corp_code, bsns_year, reprt_code 파라미터가 필요합니다." },
      { status: 400 }
    );
  }

  const apiKey = process.env.OPENDART_API_KEY;
  if (!apiKey || apiKey === "your_opendart_api_key_here") {
    return NextResponse.json(
      { error: "OpenDART API 키가 설정되지 않았습니다. .env.local의 OPENDART_API_KEY를 확인하세요." },
      { status: 503 }
    );
  }

  const url = new URL("https://opendart.fss.or.kr/api/fnlttSinglAcnt.json");
  url.searchParams.set("crtfc_key", apiKey);
  url.searchParams.set("corp_code", corp_code);
  url.searchParams.set("bsns_year", bsns_year);
  url.searchParams.set("reprt_code", reprt_code);

  try {
    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `OpenDART 서버 오류: ${res.status}` },
        { status: res.status }
      );
    }

    const data = await res.json();

    // DART 상태코드가 정상(000)이 아니면 한국어 에러 메시지로 변환해 반환
    if (data.status !== "000") {
      const message = DART_ERRORS[data.status] ?? data.message ?? "알 수 없는 오류가 발생했습니다.";
      return NextResponse.json(
        { error: message, dartStatus: data.status },
        { status: 400 }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error("OpenDART fetch error:", err);
    return NextResponse.json(
      { error: "OpenDART API 호출 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
