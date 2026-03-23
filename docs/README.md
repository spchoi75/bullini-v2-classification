# Bullini v2 문서

## framework/ — 분류 체계 설계
| 파일 | 내용 |
|------|------|
| `bullini_3axis_system.md` | v1 3축 체계 검증 (10건 뉴스, 60% 분류율, 한계 분석) |
| `bullini_v2_framework.md` | v2 5축(3+2) 확신도 스코어링 시스템 (90% 분류율 달성) |

## integration/ — Layer-Stripping 통합
| 파일 | 내용 |
|------|------|
| `layerstripping_fusion.md` | v2 분류 → Layer-Stripping 파이프라인 통합 설계 |
| `gate-design-report.html` | Classification Gate 3단계(FULL/LIGHT/OFF) 설계 문서 |
| `gate-flowchart.html` | 5단계 분기 시각화 + 과적합 위험 분석 |

## reports/ — A/B 테스트 보고서 (시간순)
| # | 파일 | 모델 | 내용 |
|---|------|------|------|
| 01 | `01-ab-test-v1-gpt4omini.html` | gpt-4o-mini | 초기 A/B: A Step5 실패, B 완주 |
| 02 | `02-ab-test-v2-gpt4o.html` | gpt-4o | 모델 업그레이드 + Tavily 실뉴스 |
| 03 | `03-expert-eval-fed-rate.html` | gpt-4o 평가 | Expert Evaluator 첫 적용 (Fed 금리) |
| 04 | `04-multi-news-round1.html` | gpt-4o 평가 | 4건: FedEx/Micron/유가/M&A → B 3:1 |
| 05 | `05-multi-news-round2.html` | gpt-4o 평가 | 4건 추가 → 15건 통합 B 6:6 동률 |
| 06 | `06-gate-test-round3.html` | gpt-4o 평가 | Gate 적용 7건 → FULL/LIGHT/OFF 검증 |
| 07 | `07-opus-eval-final.html` | **Opus 4.6 평가** | Haiku분류+Opus평가 → both_poor 4/5, 분석엔진이 병목 |
