import type { NewsArticle } from "@/lib/schema/news";
import type { Pass1Output } from "@/lib/schema/classification";

export function buildPass2Prompt(article: NewsArticle, pass1: Pass1Output): string {
  return `## 임무
주어진 금융 뉴스에 대해 **축2(액션 트리거)**, **축3(영향 전파)**, **축4(시간 지평)** 3개 축의 확신도 벡터를 생성하세요.

## Pass 1 결과 (참고용 — 축간 일관성 유지에 활용)
축1 정보 확실성: confirmed=${pass1.axis1.confirmed}, institutional=${pass1.axis1.institutional}, rumor=${pass1.axis1.rumor} → Primary: ${pass1.axis1Primary}
축5 서프라이즈: consensus=${pass1.axis5.consensus}, slightDeviation=${pass1.axis5.slightDeviation}, majorDeviation=${pass1.axis5.majorDeviation}, unexpected=${pass1.axis5.unexpected} → Primary: ${pass1.axis5Primary}
긴급도: ${pass1.urgencyFlag}
판단근거: ${pass1.reasoning}

## 축2: 액션 트리거 유형 (Action Trigger Type)

| 카테고리 (필드명) | 정의 | 파이프라인 동작 |
|-------------------|------|----------------|
| immediate (즉시 실행) | 발표 후 수 분~수 시간 내 포지션 조정 필요 | 실시간 알림, 자동 주문 트리거, 리스크 한도 재계산 |
| monitoring (모니터링 등록) | 즉각적 행동 불필요, 후속 전개 추적 필요 | 워치리스트 등록, 임계값 알림, 주기적 재평가 스케줄 |
| deepResearch (심층 리서치) | 복잡한 인과 분석이나 시나리오 모델링 필요 | 배치 큐 적재, 다단계 분석, 전문가 리뷰 대기열 |

## 축3: 영향 전파 경로 (Impact Propagation Path)

| 카테고리 (필드명) | 정의 | 예시 |
|-------------------|------|------|
| stock (개별종목) | 특정 기업 펀더멘털에 직접 영향, 섹터 확산 미미 | 개별 실적, 경영진 교체, 소송 결과 |
| sector (섹터) | 동일 산업군/밸류체인 내 복수 종목에 파급 | 반도체 수출규제→칩 설계/제조/장비, 유가→에너지 |
| system (시스템) | 자산 클래스·국경을 넘어 경제 전반에 파급 | 금리 결정→채권/주식/환율/부동산/신흥국, 글로벌 관세전쟁 |

**핵심**: 대부분의 중요 뉴스는 2개 이상의 전파 수준에 걸칩니다. Primary가 파이프라인 라우팅을 결정합니다.

## 축4: 시간 지평 (Time Horizon)

| 카테고리 (필드명) | 유효 수명 | 파이프라인 동작 |
|-------------------|-----------|----------------|
| immediate (즉각) | 수 분~수 시간 | 알고리즘/데이 트레이딩 영역 |
| shortTerm (단기) | 수 일~수 주 | 이벤트 드리븐, 다음 카탈리스트까지 유효 |
| midTerm (중기) | 수 개월~2분기 | 산업 트렌드, 정책 사이클, 분기 리밸런싱 |
| longTerm (장기) | 반년~수 년 | 구조적 변화, 기술 패러다임, 전략적 자산배분 |

## 분석할 뉴스
제목: ${article.title}
출처: ${article.source}
날짜: ${article.publishedDate}

내용:
${article.content.slice(0, 4000)}

위 뉴스를 분석하여 축2, 축3, 축4의 확신도 벡터와 Primary/Secondary 라벨, 판단 근거, 라우팅 결정을 JSON으로 출력하세요.
routingDecision 예시: "[즉시 실행] → 거시경제 파이프라인 → 전 자산클래스 영향 스캔 → 중기 모니터링 등록"`;
}
