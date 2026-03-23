import { generateText, Output } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { buildExpertReferencePrompt } from "./prompts/expert-reference";
import { buildBlindComparePrompt } from "./prompts/blind-compare";
import { buildSubstanceCheckPrompt } from "./prompts/substance-check";
import {
  expertReferenceSchema,
  blindCompareSchema,
  substanceAuditSchema,
  type ExpertReference,
  type BlindCompare,
  type SubstanceAudit,
  type DimensionScores,
  type QualityEvaluation,
  type FinalVerdict,
} from "./types";

const MODEL = "claude-opus-4-6";

function calcDimensionTotal(d: DimensionScores): number {
  const weights = { factualAccuracy: 0.25, causalReasoning: 0.25, expertAlignment: 0.2, actionability: 0.15, formSubstanceGap: 0.15 };
  return Math.round((
    d.factualAccuracy.score * weights.factualAccuracy +
    d.causalReasoning.score * weights.causalReasoning +
    d.expertAlignment.score * weights.expertAlignment +
    d.actionability.score * weights.actionability +
    d.formSubstanceGap.score * weights.formSubstanceGap
  ) * 100) / 100;
}

function calcSubstanceScore(audit: SubstanceAudit): { substanceScore: number; criticalErrors: number } {
  if (audit.chains.length === 0) return { substanceScore: 0, criticalErrors: 0 };
  const valid = audit.chains.filter(c => c.validity === "valid").length;
  const criticalErrors = audit.chains.filter(c => c.severity === "high" && c.validity !== "valid").length;
  return {
    substanceScore: Math.round((valid / audit.chains.length) * 100) / 100,
    criticalErrors,
  };
}

function deriveVerdict(
  scoresA: DimensionScores,
  scoresB: DimensionScores,
  auditA: SubstanceAudit & { substanceScore: number; criticalErrors: number },
  auditB: SubstanceAudit & { substanceScore: number; criticalErrors: number },
): FinalVerdict {
  const totalA = calcDimensionTotal(scoresA);
  const totalB = calcDimensionTotal(scoresB);
  const diff = totalB - totalA;

  let winner: "A" | "B" | "tie" | "both_poor";
  let confidence: "strong" | "moderate" | "weak";
  const reasons: string[] = [];
  let warning: string | undefined;

  // 점수 차이 기반
  if (Math.abs(diff) < 0.5) {
    winner = "tie";
    confidence = "weak";
    reasons.push(`차원 점수 차이 ${Math.abs(diff).toFixed(1)}로 유의미하지 않음`);
  } else if (diff > 0) {
    winner = "B";
    confidence = diff > 2 ? "strong" : "moderate";
    reasons.push(`B가 5차원 가중평균에서 ${diff.toFixed(1)}점 우위`);
  } else {
    winner = "A";
    confidence = Math.abs(diff) > 2 ? "strong" : "moderate";
    reasons.push(`A가 5차원 가중평균에서 ${Math.abs(diff).toFixed(1)}점 우위`);
  }

  // Substance 교차 검증
  if (auditB.criticalErrors > auditA.criticalErrors) {
    warning = `B가 차원 점수는 높지만 치명적 인과 오류가 ${auditB.criticalErrors}개로 A(${auditA.criticalErrors}개)보다 많음. Form > Substance 위험.`;
    if (winner === "B") confidence = "weak";
  }
  if (auditA.criticalErrors > auditB.criticalErrors) {
    reasons.push(`A에 치명적 인과 오류 ${auditA.criticalErrors}개 (B: ${auditB.criticalErrors}개)`);
  }
  if (auditA.substanceScore < 0.5 && auditB.substanceScore < 0.5) {
    winner = "both_poor";
    confidence = "strong";
    reasons.push("양쪽 모두 인과관계 타당성이 50% 미만");
  }

  return {
    winner,
    confidence,
    reasoning: reasons.join(". ") + ".",
    formVsSubstanceWarning: warning,
  };
}

export async function evaluateQuality(
  newsTitle: string,
  newsContent: string,
  analysisA: string,
  analysisB: string,
): Promise<QualityEvaluation> {
  const model = anthropic(MODEL);

  // Step 1: Expert Reference
  const { output: expertRef } = await generateText({
    model,
    output: Output.object({ schema: expertReferenceSchema }),
    system: "You are a senior financial analyst. Respond in the same language as the news content.",
    prompt: buildExpertReferencePrompt(newsTitle, newsContent),
  });
  if (!expertRef) throw new Error("Expert reference 생성 실패");

  // Blind randomization: X=A or X=B
  const xIsA = Math.random() < 0.5;
  const analysisX = xIsA ? analysisA : analysisB;
  const analysisY = xIsA ? analysisB : analysisA;

  // Step 2: Blind Comparison
  const { output: blindResult } = await generateText({
    model,
    output: Output.object({ schema: blindCompareSchema }),
    system: "You are an independent financial analysis quality assessor. Be strict and evidence-based. Respond in the same language as the analyses.",
    prompt: buildBlindComparePrompt(newsTitle, expertRef, analysisX, analysisY),
  });
  if (!blindResult) throw new Error("Blind comparison 실패");

  // Step 3: Substance Audit (A and B independently)
  const [{ output: auditAraw }, { output: auditBraw }] = await Promise.all([
    generateText({
      model,
      output: Output.object({ schema: substanceAuditSchema }),
      system: "You are a financial fact-checker. Be rigorous about causal claims. Respond in the same language as the analysis.",
      prompt: buildSubstanceCheckPrompt("A", analysisA),
    }),
    generateText({
      model,
      output: Output.object({ schema: substanceAuditSchema }),
      system: "You are a financial fact-checker. Be rigorous about causal claims. Respond in the same language as the analysis.",
      prompt: buildSubstanceCheckPrompt("B", analysisB),
    }),
  ]);
  if (!auditAraw || !auditBraw) throw new Error("Substance audit 실패");

  // Decode blind labels
  const scoresA = xIsA ? blindResult.analysisX : blindResult.analysisY;
  const scoresB = xIsA ? blindResult.analysisY : blindResult.analysisX;

  const auditA = { ...auditAraw, ...calcSubstanceScore(auditAraw) };
  const auditB = { ...auditBraw, ...calcSubstanceScore(auditBraw) };

  const finalVerdict = deriveVerdict(scoresA, scoresB, auditA, auditB);

  return {
    newsTitle,
    expertReference: expertRef,
    blindScores: {
      analysisX: blindResult.analysisX,
      analysisY: blindResult.analysisY,
      xIsActually: xIsA ? "A" : "B",
    },
    substanceAudit: { analysisA: auditA, analysisB: auditB },
    finalVerdict,
  };
}
