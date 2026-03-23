import { z } from "zod";

const TOLERANCE = 0.05;

// 축1: 정보 확실성 (Information Certainty)
export const axis1Schema = z.object({
  confirmed: z.number().min(0).max(1).describe("확정 사실: SEC 공시, 정부 통계, 거래소 체결가, 법원 판결, 행정명령"),
  institutional: z.number().min(0).max(1).describe("기관 분석: 증권사 리포트, 연준 SEP/Dot Plot, IB 밸류에이션"),
  rumor: z.number().min(0).max(1).describe("루머/추측: 출처 불명확, 독립 검증 불가, 미검증 자기 선언"),
}).refine(
  (d) => Math.abs(d.confirmed + d.institutional + d.rumor - 1.0) < TOLERANCE,
  { message: "축1 확신도 합은 1.0이어야 합니다" }
);

// 축2: 액션 트리거 유형 (Action Trigger Type)
export const axis2Schema = z.object({
  immediate: z.number().min(0).max(1).describe("즉시 실행: 수 분~수 시간 내 포지션 조정 필요"),
  monitoring: z.number().min(0).max(1).describe("모니터링 등록: 후속 전개 추적, 워치리스트"),
  deepResearch: z.number().min(0).max(1).describe("심층 리서치: 복잡한 인과 분석, 시나리오 모델링"),
}).refine(
  (d) => Math.abs(d.immediate + d.monitoring + d.deepResearch - 1.0) < TOLERANCE,
  { message: "축2 확신도 합은 1.0이어야 합니다" }
);

// 축3: 영향 전파 경로 (Impact Propagation Path)
export const axis3Schema = z.object({
  stock: z.number().min(0).max(1).describe("개별종목: 특정 기업 펀더멘털에 직접 영향"),
  sector: z.number().min(0).max(1).describe("섹터: 동일 산업군/밸류체인 내 복수 종목 파급"),
  system: z.number().min(0).max(1).describe("시스템: 자산 클래스/국경을 넘어 경제 전반 파급"),
}).refine(
  (d) => Math.abs(d.stock + d.sector + d.system - 1.0) < TOLERANCE,
  { message: "축3 확신도 합은 1.0이어야 합니다" }
);

// 축4: 시간 지평 (Time Horizon) — 보조축
export const axis4Schema = z.object({
  immediate: z.number().min(0).max(1).describe("즉각: 수 분~수 시간, 알고리즘/데이 트레이딩"),
  shortTerm: z.number().min(0).max(1).describe("단기: 수 일~수 주, 이벤트 드리븐"),
  midTerm: z.number().min(0).max(1).describe("중기: 수 개월~2분기, 산업 트렌드/정책 사이클"),
  longTerm: z.number().min(0).max(1).describe("장기: 반년~수 년, 구조적 변화/패러다임 전환"),
}).refine(
  (d) => Math.abs(d.immediate + d.shortTerm + d.midTerm + d.longTerm - 1.0) < TOLERANCE,
  { message: "축4 확신도 합은 1.0이어야 합니다" }
);

// 축5: 서프라이즈 강도 (Surprise Intensity) — 보조축
export const axis5Schema = z.object({
  consensus: z.number().min(0).max(1).describe("컨센서스 부합: 시장 예상과 동일, priced in"),
  slightDeviation: z.number().min(0).max(1).describe("소폭 이탈: 예상 범위 내, 방향/크기 미세 차이"),
  majorDeviation: z.number().min(0).max(1).describe("대폭 이탈: 예상 방향은 같으나 크기 크게 다름"),
  unexpected: z.number().min(0).max(1).describe("완전한 예상 밖: Black Swan 수준, 변동성 폭발"),
}).refine(
  (d) => Math.abs(d.consensus + d.slightDeviation + d.majorDeviation + d.unexpected - 1.0) < TOLERANCE,
  { message: "축5 확신도 합은 1.0이어야 합니다" }
);

export type Axis1 = z.infer<typeof axis1Schema>;
export type Axis2 = z.infer<typeof axis2Schema>;
export type Axis3 = z.infer<typeof axis3Schema>;
export type Axis4 = z.infer<typeof axis4Schema>;
export type Axis5 = z.infer<typeof axis5Schema>;
