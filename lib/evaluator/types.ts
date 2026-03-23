import { z } from "zod";

// --- Expert Reference ---
export const expertKeyPointSchema = z.object({
  point: z.string(),
  confidence: z.enum(["confirmed", "estimated", "scenario"]),
  affectedEntities: z.array(z.object({
    name: z.string(),
    direction: z.enum(["positive", "negative", "uncertain"]),
  })),
});

export const expertReferenceSchema = z.object({
  keyPoints: z.array(expertKeyPointSchema),
});

// --- Dimension Scores ---
export const dimensionScoreSchema = z.object({
  score: z.number(),
  evidence: z.string(),
});

export const dimensionScoresSchema = z.object({
  factualAccuracy: dimensionScoreSchema,
  causalReasoning: dimensionScoreSchema,
  expertAlignment: z.object({
    score: z.number(),
    coveredPoints: z.number(),
    totalPoints: z.number(),
    evidence: z.string(),
  }),
  actionability: dimensionScoreSchema,
  formSubstanceGap: dimensionScoreSchema,
});

export const blindCompareSchema = z.object({
  analysisX: dimensionScoresSchema,
  analysisY: dimensionScoresSchema,
});

// --- Substance Audit ---
export const causalChainSchema = z.object({
  claim: z.string(),
  validity: z.enum(["valid", "questionable", "incorrect"]),
  reason: z.string(),
  severity: z.enum(["high", "medium", "low"]),
});

export const substanceAuditSchema = z.object({
  chains: z.array(causalChainSchema),
});

// --- Final Verdict ---
export const finalVerdictSchema = z.object({
  winner: z.enum(["A", "B", "tie", "both_poor"]),
  confidence: z.enum(["strong", "moderate", "weak"]),
  reasoning: z.string(),
  formVsSubstanceWarning: z.string().optional(),
});

// --- Composite Types ---
export type ExpertKeyPoint = z.infer<typeof expertKeyPointSchema>;
export type ExpertReference = z.infer<typeof expertReferenceSchema>;
export type DimensionScores = z.infer<typeof dimensionScoresSchema>;
export type BlindCompare = z.infer<typeof blindCompareSchema>;
export type CausalChain = z.infer<typeof causalChainSchema>;
export type SubstanceAudit = z.infer<typeof substanceAuditSchema>;
export type FinalVerdict = z.infer<typeof finalVerdictSchema>;

export type QualityEvaluation = {
  newsTitle: string;
  expertReference: ExpertReference;
  blindScores: {
    analysisX: DimensionScores;
    analysisY: DimensionScores;
    xIsActually: "A" | "B";
  };
  substanceAudit: {
    analysisA: SubstanceAudit & { substanceScore: number; criticalErrors: number };
    analysisB: SubstanceAudit & { substanceScore: number; criticalErrors: number };
  };
  finalVerdict: FinalVerdict;
};
