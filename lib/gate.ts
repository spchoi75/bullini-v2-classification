export type GateLevel = "full" | "light" | "off";

type ClassificationForGate = {
  impactPropagation: { values: Record<string, number>; primary: string };
  informationCertainty: { values: Record<string, number>; primary: string };
  compositeConfidence: number;
};

export function determineGate(classification: ClassificationForGate): GateLevel {
  const { impactPropagation, informationCertainty, compositeConfidence } = classification;

  // OFF: 신뢰도 매우 낮음
  if (compositeConfidence < 0.45) return "off";

  // OFF: 루머 + 낮은 신뢰도
  if (informationCertainty.primary === "rumor" && compositeConfidence < 0.55) return "off";

  // LIGHT: 시스템 수준 뉴스 — 자유 탐색 필요
  if (impactPropagation.primary === "system") return "light";

  // LIGHT: 혼합형 — 2개 이상 카테고리가 0.25 이상이고 primary가 0.6 미만
  const significantCount = Object.values(impactPropagation.values).filter(v => v >= 0.25).length;
  const primaryValue = impactPropagation.values[impactPropagation.primary] ?? 0;
  if (significantCount >= 2 && primaryValue < 0.6) return "light";

  // LIGHT: 중간 신뢰도
  if (compositeConfidence < 0.55) return "light";

  // FULL: 개별종목/섹터 + 높은 신뢰도 + 비혼합형
  return "full";
}

export function getGateDescription(gate: GateLevel): string {
  switch (gate) {
    case "full":
      return "[GATE:FULL] classification 결과를 적극 활용하라.";
    case "light":
      return "[GATE:LIGHT] classification은 참고용이다. 독립적으로 판단하고 자유롭게 탐색하라. 분류 결과에 과도하게 의존하지 마라.";
    case "off":
      return "";
  }
}
