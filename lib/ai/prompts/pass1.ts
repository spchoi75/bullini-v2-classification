import type { NewsArticle } from "@/lib/schema/news";

export function buildPass1Prompt(article: NewsArticle): string {
  return `## 임무
주어진 금융 뉴스에 대해 **축1(정보 확실성)**과 **축5(서프라이즈 강도)** 2개 축의 확신도 벡터를 생성하세요.

## 축1: 정보 확실성 (Information Certainty)

| 카테고리 (필드명) | 정의 | 판단 기준 |
|-------------------|------|-----------|
| confirmed (확정 사실) | 공식 기관이 발행한, 독립 검증 가능한 데이터 | SEC 공시, 정부 통계(BLS/BEA), 거래소 체결가, 법원 판결, 대통령 행정명령, 중앙은행 공식 성명 |
| institutional (기관 분석) | 식별 가능한 기관/개인이 명시적 방법론에 기반하여 도출한 전망 | 증권사 리포트, 연준 SEP/Dot Plot, IB 밸류에이션, 신용평가사 등급 변경, CEO의 가이던스 |
| rumor (루머/추측) | 출처 불명확하거나, 독립 검증 불가능한 주장 | 언론 "소식통에 따르면", 커뮤니티 추측, 미검증 자기 선언($560만 훈련비용 등), 비공식 제안 |

**핵심**: 하나의 뉴스에 확정 사실과 기관 분석이 공존할 수 있습니다.
예) FOMC 금리 결정(확정) + SEP 전망(기관) → {confirmed: 0.60, institutional: 0.35, rumor: 0.05}

## 축5: 서프라이즈 강도 (Surprise Intensity)

| 카테고리 (필드명) | 정의 | 시장 반응 기대 |
|-------------------|------|----------------|
| consensus (컨센서스 부합) | 시장 예상과 실질적으로 동일 | 최소 반응. "이미 가격에 반영(priced in)" |
| slightDeviation (소폭 이탈) | 예상 범위 내이나 방향/크기가 미세하게 다름 | 단기 변동 후 평균 회귀 |
| majorDeviation (대폭 이탈) | 예상 방향은 같으나 크기가 크게 다름 | 유의미한 가격 조정, 포지셔닝 변화 |
| unexpected (완전한 예상 밖) | 시장이 전혀 예상하지 못한 이벤트 | Black Swan/회색 코뿔소. 대규모 변동성 폭발 |

**핵심**: "뉴스 내용 자체의 중요도"가 아니라 "시장 기대 대비 이탈도"로 측정합니다.
동일한 CPI 0.1%p 하회도, 시장이 이미 둔화를 선반영했다면 "consensus", 인플레 가속을 예상했다면 "majorDeviation"입니다.
66명 중 59명이 매수 의견인 상태에서 또 하나의 매수 의견은 "consensus"입니다.

## 긴급도 판정 규칙
- 축5 Primary가 majorDeviation 또는 unexpected이면 → urgencyFlag = "high"
- 축1 Primary가 confirmed이고 축5 Primary가 consensus이면 → urgencyFlag = "low"
- 그 외 → urgencyFlag = "normal"

## 분석할 뉴스
제목: ${article.title}
출처: ${article.source}
날짜: ${article.publishedDate}

내용:
${article.content.slice(0, 4000)}

위 뉴스를 분석하여 축1, 축5의 확신도 벡터와 Primary/Secondary 라벨, 판단 근거, 긴급도를 JSON으로 출력하세요.`;
}
