import { generateText, Output } from "ai";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { pass1OutputSchema, type Pass1Output } from "@/lib/schema/classification";
import { SYSTEM_PROMPT } from "./prompts/system";
import { buildPass1Prompt } from "./prompts/pass1";
import type { NewsArticle } from "@/lib/schema/news";

// Pass 1용 스키마: refine 제거 (LLM 구조화 출력에서 refine 미지원)
import { z } from "zod";

const pass1LLMSchema = z.object({
  axis1: z.object({
    confirmed: z.number().describe("확정 사실 확신도 (0.0~1.0)"),
    institutional: z.number().describe("기관 분석 확신도 (0.0~1.0)"),
    rumor: z.number().describe("루머/추측 확신도 (0.0~1.0)"),
  }),
  axis5: z.object({
    consensus: z.number().describe("컨센서스 부합 확신도 (0.0~1.0)"),
    slightDeviation: z.number().describe("소폭 이탈 확신도 (0.0~1.0)"),
    majorDeviation: z.number().describe("대폭 이탈 확신도 (0.0~1.0)"),
    unexpected: z.number().describe("완전한 예상 밖 확신도 (0.0~1.0)"),
  }),
  axis1Primary: z.string(),
  axis1Secondary: z.string().nullable(),
  axis5Primary: z.string(),
  axis5Secondary: z.string().nullable(),
  reasoning: z.string(),
  urgencyFlag: z.enum(["high", "normal", "low"]),
});

function normalizeVector(vec: Record<string, number>): Record<string, number> {
  const sum = Object.values(vec).reduce((a, b) => a + b, 0);
  if (sum === 0) return vec;
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(vec)) {
    result[k] = Math.round((v / sum) * 100) / 100;
  }
  // 반올림 오차 보정: 가장 큰 값에 잔여분 추가
  const diff = 1.0 - Object.values(result).reduce((a, b) => a + b, 0);
  if (Math.abs(diff) > 0.001) {
    const maxKey = Object.entries(result).sort((a, b) => b[1] - a[1])[0][0];
    result[maxKey] = Math.round((result[maxKey] + diff) * 100) / 100;
  }
  return result;
}

export async function runPass1(article: NewsArticle): Promise<Pass1Output> {
  const model = process.env.PASS1_MODEL ?? "openai/gpt-4o-mini";
  const [provider, modelName] = model.split("/");

  let aiModel;
  if (provider === "anthropic") {
    aiModel = anthropic(modelName);
  } else {
    aiModel = openai(modelName);
  }

  const { output } = await generateText({
    model: aiModel,
    output: Output.object({ schema: pass1LLMSchema }),
    system: SYSTEM_PROMPT,
    prompt: buildPass1Prompt(article),
  });

  if (!output) {
    throw new Error("Pass 1: LLM이 구조화된 출력을 생성하지 못했습니다");
  }

  // 확신도 벡터 정규화 (합=1.0 보장)
  const axis1 = normalizeVector(output.axis1) as Pass1Output["axis1"];
  const axis5 = normalizeVector(output.axis5) as Pass1Output["axis5"];

  const result: Pass1Output = {
    ...output,
    axis1,
    axis5,
  };

  // 스키마 검증
  pass1OutputSchema.parse(result);

  return result;
}
