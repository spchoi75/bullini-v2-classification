import type { ClassificationResult as BulliniClassification } from "@/lib/schema/classification";
import { determineGate, getGateDescription, type GateLevel } from "./gate";

// Layer-Stripping InsightDataset 형식 (types.ts 참조)
type InsightDataset = {
  canonical_event: {
    event_id: string;
    title: string;
    event_type: string;
    date: string;
    source: string;
    summary: string;
    classification?: {
      informationCertainty: { values: Record<string, number>; primary: string; secondary?: string };
      actionTrigger: { values: Record<string, number>; primary: string; secondary?: string };
      impactPropagation: { values: Record<string, number>; primary: string; secondary?: string };
      timeHorizon: { values: Record<string, number>; primary: string; secondary?: string };
      surpriseIntensity: { values: Record<string, number>; primary: string; secondary?: string };
      compositeConfidence: number;
      classificationGrade: "clear" | "conditional" | "manual_review";
    };
  };
  representative_news: { headline: string; keyFacts: string[] };
  portfolio: Array<{ company: string; ticker?: string; held: "held" | "watchlist" }>;
  web_search_facts: string[];
  structured_market_data: Record<string, number>;
  entities: Array<{ type: string; name: string }>;
  additional_context?: string[];
};

// 축3 primary → event_type 매핑
const EVENT_TYPE_MAP: Record<string, string> = {
  system: "policy",
  sector: "supply",
  individual: "competitor",
};

// v2 키 → Layer-Stripping 키 변환
function mapAxis1(axis: BulliniClassification["pass1"]["axis1"]) {
  return {
    values: { confirmed: axis.confirmed, institutional: axis.institutional, rumor: axis.rumor },
    primary: findPrimary(axis),
    secondary: findSecondary(axis),
  };
}

function mapAxis2(axis: BulliniClassification["pass2"]["axis2"]) {
  return {
    values: { immediate: axis.immediate, monitoring: axis.monitoring, deep_research: axis.deepResearch },
    primary: mapKey2(findPrimary(axis)),
    secondary: findSecondary(axis) ? mapKey2(findSecondary(axis)!) : undefined,
  };
}

function mapAxis3(axis: BulliniClassification["pass2"]["axis3"]) {
  return {
    values: { individual: axis.stock, sector: axis.sector, system: axis.system },
    primary: mapKey3(findPrimary(axis)),
    secondary: findSecondary(axis) ? mapKey3(findSecondary(axis)!) : undefined,
  };
}

function mapAxis4(axis: BulliniClassification["pass2"]["axis4"]) {
  return {
    values: {
      immediate: axis.immediate,
      short: axis.shortTerm,
      medium: axis.midTerm,
      long: axis.longTerm,
    },
    primary: mapKey4(findPrimary(axis)),
    secondary: findSecondary(axis) ? mapKey4(findSecondary(axis)!) : undefined,
  };
}

function mapAxis5(axis: BulliniClassification["pass1"]["axis5"]) {
  return {
    values: {
      consensus: axis.consensus,
      slight: axis.slightDeviation,
      significant: axis.majorDeviation,
      unexpected: axis.unexpected,
    },
    primary: mapKey5(findPrimary(axis)),
    secondary: findSecondary(axis) ? mapKey5(findSecondary(axis)!) : undefined,
  };
}

// 유틸: 확신도 벡터에서 Primary/Secondary 추출
function findPrimary(vec: Record<string, number>): string {
  return Object.entries(vec).sort((a, b) => b[1] - a[1])[0][0];
}

function findSecondary(vec: Record<string, number>): string | undefined {
  const sorted = Object.entries(vec).sort((a, b) => b[1] - a[1]);
  return sorted.length > 1 && sorted[1][1] >= 0.2 ? sorted[1][0] : undefined;
}

// 키 매핑
function mapKey2(k: string): string {
  return k === "deepResearch" ? "deep_research" : k;
}
function mapKey3(k: string): string {
  return k === "stock" ? "individual" : k;
}
function mapKey4(k: string): string {
  const m: Record<string, string> = { shortTerm: "short", midTerm: "medium", longTerm: "long" };
  return m[k] ?? k;
}
function mapKey5(k: string): string {
  const m: Record<string, string> = { slightDeviation: "slight", majorDeviation: "significant" };
  return m[k] ?? k;
}

export function classificationToInsightDataset(
  result: BulliniClassification,
  options?: {
    portfolio?: Array<{ company: string; ticker?: string; held: "held" | "watchlist" }>;
    keyFacts?: string[];
  }
): InsightDataset {
  const { article, pass1, pass2, overallReliability, reliabilityGrade } = result;

  const axis3Primary = findPrimary(pass2.axis3);
  const eventType = EVENT_TYPE_MAP[mapKey3(axis3Primary)] ?? "policy";

  const classification = {
    informationCertainty: mapAxis1(pass1.axis1),
    actionTrigger: mapAxis2(pass2.axis2),
    impactPropagation: mapAxis3(pass2.axis3),
    timeHorizon: mapAxis4(pass2.axis4),
    surpriseIntensity: mapAxis5(pass1.axis5),
    compositeConfidence: overallReliability,
    classificationGrade: reliabilityGrade,
  };

  const ic = classification.informationCertainty;
  const si = classification.surpriseIntensity;
  const th = classification.timeHorizon;

  // 게이트 판정
  const gate = determineGate(classification);
  const gateDesc = getGateDescription(gate);

  const contextLines = [
    `[v2 분류] 정보확실성: ${ic.primary}(${((ic.values[ic.primary] ?? 0) * 100).toFixed(0)}%)`,
    `[v2 분류] 서프라이즈: ${si.primary}(${((si.values[si.primary] ?? 0) * 100).toFixed(0)}%)`,
    `[v2 분류] 시간지평: ${th.primary}`,
    `[v2 분류] 종합신뢰도: ${overallReliability.toFixed(2)} (${reliabilityGrade})`,
    `[v2 게이트] ${gate.toUpperCase()}`,
  ];
  if (gateDesc) contextLines.push(gateDesc);

  return {
    canonical_event: {
      event_id: `EVT-${article.publishedDate.replace(/\D/g, "").slice(0, 8)}-${Math.random().toString(36).slice(2, 5)}`,
      title: article.title,
      event_type: eventType,
      date: article.publishedDate.slice(0, 10),
      source: article.source,
      summary: article.content.slice(0, 500),
      // FULL/LIGHT: classification 포함, OFF: 제거
      ...(gate !== "off" ? { classification } : {}),
    },
    representative_news: {
      headline: article.title,
      keyFacts: options?.keyFacts ?? [],
    },
    portfolio: options?.portfolio ?? [],
    web_search_facts: [],
    structured_market_data: {},
    entities: [],
    additional_context: contextLines,
  };
}

// 게이트 판정만 수행 (테스트용)
export function classifyAndGate(result: BulliniClassification): { gate: GateLevel; classification: Record<string, unknown> } {
  const { pass1, pass2, overallReliability, reliabilityGrade } = result;
  const classification = {
    informationCertainty: mapAxis1(pass1.axis1),
    actionTrigger: mapAxis2(pass2.axis2),
    impactPropagation: mapAxis3(pass2.axis3),
    timeHorizon: mapAxis4(pass2.axis4),
    surpriseIntensity: mapAxis5(pass1.axis5),
    compositeConfidence: overallReliability,
    classificationGrade: reliabilityGrade,
  };
  const gate = determineGate(classification);
  return { gate, classification };
}
