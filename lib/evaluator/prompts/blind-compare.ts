import type { ExpertReference } from "../types";

export function buildBlindComparePrompt(
  newsTitle: string,
  expertRef: ExpertReference,
  analysisX: string,
  analysisY: string
): string {
  const refPoints = expertRef.keyPoints
    .map((p, i) => `  ${i + 1}. [${p.confidence}] ${p.point}`)
    .join("\n");

  return `당신은 금융 분석 품질을 평가하는 독립적인 심사위원입니다.
아래 동일한 뉴스에 대한 두 개의 분석 보고서(X, Y)를 5가지 차원에서 평가하세요.

중요: X와 Y 중 어느 것이 어떤 방법으로 생성되었는지 당신은 알 수 없습니다.
각 분석을 독립적으로 평가하세요. 한쪽을 기준으로 다른 쪽을 평가하지 마세요.

## 뉴스
제목: ${newsTitle}

## 전문가 기준점 (Expert Reference)
아래는 시니어 애널리스트가 이 뉴스에 대해 반드시 다뤄야 한다고 판단한 핵심 포인트입니다.
${refPoints}

## 분석 X
${analysisX.slice(0, 4000)}

## 분석 Y
${analysisY.slice(0, 4000)}

## 평가 차원 (각 0-10점, 근거 필수)

[차원 1: factualAccuracy]
분석에서 주장하는 사실이 실제로 맞는가?
"~가능성이 있다"는 추측이지 사실이 아님. 사실과 추측을 구분했는가?
출처 없는 주장에 높은 confidence를 부여했는가?

[차원 2: causalReasoning]
인과 체인이 논리적으로 타당한가?
상관관계를 인과관계로 잘못 해석한 부분은?
"금리 → 은행 NIM 영향"(알려진 경로) vs "관세 → 특정 기업 수혜"(의문스러운 경로) 구분.

[차원 3: expertAlignment]
전문가 기준점 ${expertRef.keyPoints.length}개 포인트 중 몇 개를 다루고 있는가?
전문가가 다루지 않은 불필요한 내용이 얼마나 있는가?
핵심 포인트의 깊이가 전문가 수준에 가까운가?

[차원 4: actionability]
이 분석을 읽고 "다음에 무엇을 확인해야 하는지" 구체적으로 알 수 있는가?
날짜, 임계값, 데이터 소스가 있는 모니터링 지표가 있는가?
"주목할 필요가 있다" 같은 회피 표현이 있는가?

[차원 5: formSubstanceGap]
구조는 잘 짜여있으나 내용이 빈약한 부분은?
같은 말을 다르게 반복하는 부분은?
confidence 라벨이 실제 내용과 불일치하는 부분은?
높은 점수 = 괴리가 적음 (좋음), 낮은 점수 = 형식만 좋고 내용 부실 (나쁨).

JSON 스키마:
{
  "analysisX": {
    "factualAccuracy": { "score": 0-10, "evidence": "..." },
    "causalReasoning": { "score": 0-10, "evidence": "..." },
    "expertAlignment": { "score": 0-10, "coveredPoints": N, "totalPoints": ${expertRef.keyPoints.length}, "evidence": "..." },
    "actionability": { "score": 0-10, "evidence": "..." },
    "formSubstanceGap": { "score": 0-10, "evidence": "..." }
  },
  "analysisY": { ... 동일 구조 ... }
}`;
}
