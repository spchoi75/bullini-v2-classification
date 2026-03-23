import { z } from "zod";
import { axis1Schema, axis2Schema, axis3Schema, axis4Schema, axis5Schema } from "./axis";
import { newsArticleSchema } from "./news";

// Pass 1 LLM 출력 스키마 (축1 + 축5만)
export const pass1OutputSchema = z.object({
  axis1: axis1Schema,
  axis5: axis5Schema,
  axis1Primary: z.string().describe("축1 확신도가 가장 높은 카테고리명"),
  axis1Secondary: z.string().nullable().describe("축1 두번째 카테고리 (0.2 이상이면 표기, 아니면 null)"),
  axis5Primary: z.string().describe("축5 확신도가 가장 높은 카테고리명"),
  axis5Secondary: z.string().nullable().describe("축5 두번째 카테고리 (0.2 이상이면 표기, 아니면 null)"),
  reasoning: z.string().describe("2~3문장의 핵심 판단 근거"),
  urgencyFlag: z.enum(["high", "normal", "low"]).describe(
    "high: 축5가 대폭이탈/예상밖, low: 축1=확정+축5=부합, normal: 그 외"
  ),
});

// Pass 2 LLM 출력 스키마 (축2 + 축3 + 축4)
export const pass2OutputSchema = z.object({
  axis2: axis2Schema,
  axis3: axis3Schema,
  axis4: axis4Schema,
  axis2Primary: z.string().describe("축2 확신도가 가장 높은 카테고리명"),
  axis2Secondary: z.string().nullable().describe("축2 두번째 카테고리 (0.2 이상이면 표기, 아니면 null)"),
  axis3Primary: z.string().describe("축3 확신도가 가장 높은 카테고리명"),
  axis3Secondary: z.string().nullable().describe("축3 두번째 카테고리 (0.2 이상이면 표기, 아니면 null)"),
  axis4Primary: z.string().describe("축4 확신도가 가장 높은 카테고리명"),
  axis4Secondary: z.string().nullable().describe("축4 두번째 카테고리 (0.2 이상이면 표기, 아니면 null)"),
  reasoning: z.string().describe("3~5문장의 핵심 판단 근거"),
  routingDecision: z.string().describe("파이프라인 라우팅 한줄 요약"),
});

// 종합 분류 결과
export const classificationResultSchema = z.object({
  id: z.string(),
  article: newsArticleSchema,
  pass1: pass1OutputSchema,
  pass2: pass2OutputSchema,
  overallReliability: z.number().describe("5축 Primary 확신도의 기하평균"),
  reliabilityGrade: z.enum(["clear", "conditional", "manual_review"]),
  classifiedAt: z.string(),
});

export type Pass1Output = z.infer<typeof pass1OutputSchema>;
export type Pass2Output = z.infer<typeof pass2OutputSchema>;
export type ClassificationResult = z.infer<typeof classificationResultSchema>;
