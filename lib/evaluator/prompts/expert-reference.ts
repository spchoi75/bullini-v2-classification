export function buildExpertReferencePrompt(newsTitle: string, newsContent: string): string {
  return `당신은 20년 경력의 글로벌 매크로 전략가이자 CFA 차터홀더입니다.
아래 금융 뉴스를 읽고, 기관 고객에게 브리핑한다면 반드시 다뤄야 할 핵심 포인트 5가지를 작성하세요.

규칙:
- 각 포인트는 "이것을 놓치면 투자 판단에 치명적 오류가 생기는" 수준이어야 합니다.
- 표면적 요약이 아니라, 시장이 놓치기 쉬운 2차/3차 효과를 포함하세요.
- 각 포인트에 confidence를 명시하세요 (confirmed/estimated/scenario).
- 관련 종목/섹터를 구체적으로 지명하되, 영향 방향(positive/negative/uncertain)을 명시하세요.
- "주목할 필요가 있다" 같은 회피 표현 대신 구체적 판단을 내리세요.

뉴스 제목: ${newsTitle}
뉴스 내용:
${newsContent.slice(0, 3000)}

JSON 스키마:
{
  "keyPoints": [
    {
      "point": "핵심 포인트 1문장",
      "confidence": "confirmed | estimated | scenario",
      "affectedEntities": [
        { "name": "종목/섹터명", "direction": "positive | negative | uncertain" }
      ]
    }
  ]
}`;
}
