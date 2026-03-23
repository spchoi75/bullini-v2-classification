export function buildSubstanceCheckPrompt(analysisLabel: string, analysisContent: string): string {
  return `아래 금융 분석에서 주장하는 핵심 인과관계를 모두 추출하고 검증하세요.

규칙:
- "A → B" 형태의 인과 주장을 모두 추출하라.
- 명시적 주장뿐 아니라, 암묵적으로 전제하고 있는 인과관계도 포함하라.
- 각 인과관계의 타당성을 독립적으로 판단하라.

타당성 기준:
- valid: 경제학/금융학에서 널리 인정되는 인과 경로. 또는 입력 데이터에서 직접 확인 가능.
- questionable: 논리적으로 가능하지만, 전제 조건이 충족되지 않았거나 단순화가 과도함.
- incorrect: 인과 방향이 반대이거나, 관세 대상 기업을 수혜자로 분류하는 등 명백한 오류.

특히 주의할 패턴:
1. "관세 부과 → 해당 기업/산업 수혜" — 관세 대상이 수혜자가 되는 것은 보호무역의 경쟁자에게만 해당. 대상 기업 자체는 피해자.
2. "금리 유지/인상 → 모든 은행 positive" — 은행 수익성은 yield curve shape에 따라 다름. flat curve면 negative.
3. "A 산업에 관세 → B 산업에 수혜" — 전이 경로(공급 대체, 수요 이동)가 명시되지 않으면 questionable.
4. 표면적 키워드 매칭 — "금리" 뉴스라고 해서 모든 금융 종목이 영향받는 것은 아님. 구체적 메커니즘이 있는가?

심각도 기준:
- high: 이 인과관계가 분석의 핵심 결론을 뒷받침함. 틀리면 분석 전체가 무효화.
- medium: 보조적 논거. 틀려도 핵심 결론에는 영향 제한적.
- low: 배경 설명 수준. 틀려도 분석 품질에 거의 무관.

분석 내용:
${analysisContent.slice(0, 5000)}

JSON 스키마:
{
  "chains": [
    {
      "claim": "A → B (1문장)",
      "validity": "valid | questionable | incorrect",
      "reason": "판단 근거",
      "severity": "high | medium | low"
    }
  ]
}`;
}
