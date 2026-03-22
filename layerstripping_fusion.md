/Users/choiseungpyo/git/bullini-layer-stripping-mod 레포 구조를 분석했습니다. 두 가지 질문에 답하겠습니다.

---

## 1. 선택지: "분류만 (MVP)"를 고르세요

이유는 명확합니다.

**Layer-Stripping 파이프라인이 이미 라우팅과 대시보드를 갖추고 있습니다.** 워크벤치(`insight-workbench.tsx`)가 스테이지별 실행, 결과 시각화, 평가 체크리스트, 분석 이력까지 전부 하고 있습니다. "분류 + 대시보드"를 새로 만들면 기존 워크벤치와 기능이 중복됩니다.

"분류 + 라우팅 자동화"도 시기상조입니다. 분류 정확도가 검증되지 않은 상태에서 라우팅까지 자동화하면, 잘못된 분류가 잘못된 파이프라인으로 뉴스를 보내는 연쇄 오류가 발생합니다.

**지금 해야 할 일은 단 하나입니다:** "뉴스 → 5축 분류 JSON"이 정확한지 실제 뉴스 수십 건으로 검증하는 것. MVP로 빠르게 돌려보고, 분류 정확도가 80% 이상 안정화되면 그때 라우팅을 붙이면 됩니다.

---

## 2. v2 분류 결과를 Layer-Stripping 입력으로 가공하는 방법

현재 파이프라인의 입력 스키마(`InsightDataset`)를 보면, v2 분류 결과가 자연스럽게 들어갈 자리가 이미 있습니다.

**현재 입력 스키마의 핵심 필드:**

```typescript
// types.ts의 InsightDataset
{
  canonical_event: {
    event_type: "policy" | "supply" | "demand" | ...  // ← v2 축2·축3과 겹침
  },
  portfolio: [...],           // ← v2 축3(영향 전파)의 종목 리스트
  additional_context: [...]   // ← v2 분류 결과를 여기에 주입 가능
}
```

**제안하는 통합 구조 — `canonical_event`에 `classification` 필드 추가:**

```typescript
// 확장된 canonical_event
{
  canonical_event: {
    event_id: "EVT-20260312-001",
    title: "...",
    event_type: "policy",     // 기존 유지
    date: "2026-03-12",
    source: "...",
    summary: "...",
    
    // ★ v2 분류 결과 주입
    classification: {
      // 축1: 정보 확실성
      information_certainty: {
        confirmed: 0.90,
        institutional: 0.05,
        rumor: 0.05,
        primary: "confirmed"
      },
      // 축2: 액션 트리거
      action_trigger: {
        immediate: 0.95,
        monitoring: 0.05,
        deep_research: 0.00,
        primary: "immediate"
      },
      // 축3: 영향 전파
      impact_propagation: {
        individual: 0.00,
        sector: 0.05,
        system: 0.95,
        primary: "system"
      },
      // 축4: 시간 지평
      time_horizon: {
        immediate: 0.30,
        short_term: 0.35,
        medium_term: 0.25,
        long_term: 0.10,
        primary: "short_term"
      },
      // 축5: 서프라이즈
      surprise_intensity: {
        consensus: 0.05,
        slight: 0.10,
        significant: 0.30,
        unexpected: 0.55,
        primary: "unexpected"
      },
      // 메타
      composite_confidence: 0.71,
      classification_grade: "clear"
    }
  }
}
```

**이 구조가 좋은 이유 세 가지:**

첫째, **기존 파이프라인을 깨뜨리지 않습니다.** `classification`은 optional 필드입니다. 없으면 기존대로 작동하고, 있으면 각 Step이 활용합니다. `schemas.ts`의 Zod 스키마에 `.optional()`로 추가하면 됩니다.

둘째, **파이프라인의 각 Step이 분류 결과를 자연스럽게 소비합니다.** 구체적으로:

| v2 축 | 소비하는 Step | 활용 방식 |
|--------|-------------|-----------|
| 축1 정보 확실성 | Step 1 (`layer0_layer1`) | `confidence` 판정의 사전 정보 — confirmed 0.90이면 "전제 제거" 단계에서 팩트 검증 강도를 낮춤 |
| 축2 액션 트리거 | 파이프라인 진입점 | immediate → 전체 9단계 실행, monitoring → Step 1~5만 실행(`targetStage`), deep_research → 배치 큐 |
| 축3 영향 전파 | Step 4 (`layer3_adjacent_spillover`) | system이면 인접 전이 분석 범위를 넓히고, individual이면 축소 |
| 축4 시간 지평 | Step 6 (`layer4_time_horizon`) | 분류에서 이미 시간 분포를 잡았으므로, Step 6이 이를 정밀화하는 역할로 전환 |
| 축5 서프라이즈 | Step 9 (`output_formatting`) | unexpected이면 긴급 알림 톤, consensus면 간결한 업데이트 톤 |

셋째, **축2(액션 트리거)가 `targetStage` 파라미터와 직결됩니다.** 현재 `pipeline.ts`에 이미 `targetStage` 옵션이 있어서 특정 단계까지만 실행하고 멈출 수 있습니다. v2의 축2 결과로 이 파라미터를 자동 설정하면, "모니터링 뉴스는 Step 5까지만, 심층 리서치는 배치로" 라우팅이 코드 한 줄로 구현됩니다.

```typescript
// 미래의 라우팅 로직 (MVP 이후)
const targetStage = 
  classification.action_trigger.primary === "monitoring" 
    ? "portfolio_impact"      // Step 5까지만
    : classification.action_trigger.primary === "deep_research"
    ? "evidence_consolidation" // Step 8까지 (배치)
    : undefined;               // 전체 실행
```

---

## 구현 순서 요약

**지금(MVP):** 뉴스 → v2 5축 분류 JSON 출력. 이것만 만드세요. 분류 결과를 수동으로 `evt-xxx.json` 샘플의 `additional_context`에 넣어서 Layer-Stripping 워크벤치에서 돌려보면서 분류 정확도를 검증합니다.

**검증 후:** `canonical_event.classification` 필드를 `schemas.ts`에 추가하고, `pipeline.ts`에서 축2 기반 `targetStage` 자동 설정을 구현합니다. 이때 "분류 + 라우팅"이 자연스럽게 완성됩니다.

**안정화 후:** 대시보드는 기존 워크벤치를 확장하거나, `ARCHITECTURE.md`에 이미 설계된 `stress-test/` 소비자 앱에 분류 결과 시각화를 추가합니다.