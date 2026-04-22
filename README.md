# 재무 데이터 시각화 분석 서비스

기업의 재무 데이터를 한눈에 확인하고 AI가 쉽게 분석해주는 서비스입니다.

- 3,864개 공시 기업 검색 (corp.xml 기반)
- OpenDART API 연동으로 실제 재무 데이터 조회
- Recharts 기반 재무상태표·손익계산서 차트
- Gemini AI 기반 비전문가용 재무 해설

## 로컬 개발

```bash
# 의존성 설치
npm install

# 환경변수 설정 (.env.example 참고)
cp .env.example .env.local
# .env.local을 열어 API 키 입력

# 개발 서버 실행
npm run dev
```

## 환경변수

`.env.local` 파일을 생성하고 아래 항목을 입력하세요:

| 변수명 | 설명 | 필수 |
|---|---|---|
| `OPENDART_API_KEY` | [금융감독원 OpenDART](https://opendart.fss.or.kr) API 인증키 (40자리) | ✅ |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com) Gemini API 키 | ✅ |
| `GEMINI_MODEL` | Gemini 모델명 (기본값: `gemini-2.0-flash`) | 선택 |

## Vercel 배포

1. [Vercel](https://vercel.com)에서 이 저장소를 Import
2. **Settings → Environment Variables**에서 위 3개 변수를 추가
3. 배포 시 `prebuild` 스크립트가 자동으로 `scripts/corp.xml`을 `public/corp_data.json`으로 변환

> **주의**: `scripts/corp.xml` 파일이 저장소에 포함되어 있어야 Vercel 빌드가 정상 작동합니다.

## 기술 스택

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Data**: 금융감독원 OpenDART API
- **AI**: Google Gemini API
