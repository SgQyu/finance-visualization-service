import { NextRequest, NextResponse } from "next/server";
import { FinancialItem, formatAmount, parseAmount } from "@/lib/financial";

interface AnalyzeBody {
  financialData: FinancialItem[];
  companyName: string;
  year: string;
  reprtLabel: string;
}

function buildPrompt(body: AnalyzeBody): string {
  const { financialData, companyName, year, reprtLabel } = body;

  const summary = financialData
    .map((item) => {
      const amounts = [
        item.thstrm_amount && `${item.thstrm_nm}: ${formatAmount(parseAmount(item.thstrm_amount))}원`,
        item.frmtrm_amount && `${item.frmtrm_nm}: ${formatAmount(parseAmount(item.frmtrm_amount))}원`,
        item.bfefrmtrm_amount && `${item.bfefrmtrm_nm}: ${formatAmount(parseAmount(item.bfefrmtrm_amount))}원`,
      ]
        .filter(Boolean)
        .join(", ");
      return `- ${item.account_nm} (${item.sj_nm}): ${amounts}`;
    })
    .join("\n");

  return `당신은 재무 분석 전문가입니다. 다음은 ${companyName}의 ${year}년 ${reprtLabel} 재무 데이터입니다.

${summary}

위 재무 데이터를 바탕으로 다음 항목을 **초등학생도 이해할 수 있는 쉬운 한국어**로 분석해주세요:

1. **회사의 재무 건전성**: 자산, 부채, 자본을 보고 회사가 건강한지 설명
2. **수익성**: 매출과 이익을 보고 돈을 잘 벌고 있는지 설명
3. **전년 대비 변화**: 작년과 비교해서 좋아졌는지 나빠졌는지 설명
4. **투자자 관점 한줄 평가**: 이 회사에 투자한다면 어떤 점을 주목해야 하는지

전문 용어는 쉬운 말로 풀어서 설명하고, 구체적인 숫자를 들어 설명해주세요.
마크다운 형식(**, ##)을 사용해도 좋습니다. 친근하고 이해하기 쉽게 작성해주세요.`;
}

async function callGemini(
  url: string,
  payload: object
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      { error: "Gemini API 키가 설정되지 않았습니다. .env.local의 GEMINI_API_KEY를 확인하세요." },
      { status: 503 }
    );
  }

  let body: AnalyzeBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청 형식입니다." }, { status: 400 });
  }

  const prompt = buildPrompt(body);
  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  try {
    const { ok, status, body: geminiData } = await callGemini(geminiUrl, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1500,
      },
    });

    if (!ok) {
      if (status === 429) {
        // Gemini 오류 body에서 일일 한도 vs 분당 한도 구분
        const errBody = geminiData as {
          error?: { details?: { violations?: { quotaId?: string }[] }[] };
        };
        const quotaId =
          errBody?.error?.details?.[0]?.violations?.[0]?.quotaId ?? "";
        const isDaily =
          quotaId.toLowerCase().includes("day") ||
          quotaId.toLowerCase().includes("daily");

        if (isDaily) {
          return NextResponse.json(
            {
              error:
                "오늘의 AI 분석 한도(1,500회)를 모두 사용했습니다. 내일 다시 시도해주세요.",
              rateLimitType: "daily",
            },
            { status: 429 }
          );
        }

        return NextResponse.json(
          {
            error:
              "AI 요청이 너무 많습니다. 잠시 후 자동으로 재시도합니다. (Gemini 무료 티어: 분당 15회 제한)",
            rateLimitType: "perMinute",
          },
          { status: 429 }
        );
      }
      if (status === 400) {
        return NextResponse.json(
          {
            error:
              "모델명이 올바르지 않습니다. .env.local의 GEMINI_MODEL을 확인하세요. (예: gemini-2.0-flash)",
          },
          { status: 400 }
        );
      }
      if (status === 403) {
        return NextResponse.json(
          { error: "Gemini API 키가 유효하지 않거나 권한이 없습니다." },
          { status: 403 }
        );
      }
      console.error("Gemini API error:", geminiData);
      return NextResponse.json(
        { error: `AI 분석 오류 (${status}). 잠시 후 다시 시도해주세요.` },
        { status }
      );
    }

    const text =
      (geminiData as { candidates?: { content?: { parts?: { text?: string }[] } }[] })
        ?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    if (!text) {
      return NextResponse.json(
        { error: "AI 응답을 받지 못했습니다. 잠시 후 다시 시도해주세요." },
        { status: 500 }
      );
    }

    return NextResponse.json({ analysis: text });
  } catch (err) {
    console.error("Gemini fetch error:", err);
    return NextResponse.json(
      { error: "AI 분석 요청 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
