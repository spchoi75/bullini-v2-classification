import { generateText, Output } from "ai";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { pass2OutputSchema, type Pass1Output, type Pass2Output } from "@/lib/schema/classification";
import { SYSTEM_PROMPT } from "./prompts/system";
import { buildPass2Prompt } from "./prompts/pass2";
import type { NewsArticle } from "@/lib/schema/news";
import { z } from "zod";

const pass2LLMSchema = z.object({
  axis2: z.object({
    immediate: z.number().describe("즉시 실행 확신도 (0.0~1.0)"),
    monitoring: z.number().describe("모니터링 등록 확신도 (0.0~1.0)"),
    deepResearch: z.number().describe("심층 리서치 확신도 (0.0~1.0)"),
  }),
  axis3: z.object({
    stock: z.number().describe("개별종목 확신도 (0.0~1.0)"),
    sector: z.number().describe("섹터 확신도 (0.0~1.0)"),
    system: z.number().describe("시스템 확신도 (0.0~1.0)"),
  }),
  axis4: z.object({
    immediate: z.number().describe("즉각 확신도 (0.0~1.0)"),
    shortTerm: z.number().describe("단기 확신도 (0.0~1.0)"),
    midTerm: z.number().describe("중기 확신도 (0.0~1.0)"),
    longTerm: z.number().describe("장기 확신도 (0.0~1.0)"),
  }),
  axis2Primary: z.string(),
  axis2Secondary: z.string().nullable(),
  axis3Primary: z.string(),
  axis3Secondary: z.string().nullable(),
  axis4Primary: z.string(),
  axis4Secondary: z.string().nullable(),
  reasoning: z.string(),
  routingDecision: z.string(),
});

function normalizeVector(vec: Record<string, number>): Record<string, number> {
  const sum = Object.values(vec).reduce((a, b) => a + b, 0);
  if (sum === 0) return vec;
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(vec)) {
    result[k] = Math.round((v / sum) * 100) / 100;
  }
  const diff = 1.0 - Object.values(result).reduce((a, b) => a + b, 0);
  if (Math.abs(diff) > 0.001) {
    const maxKey = Object.entries(result).sort((a, b) => b[1] - a[1])[0][0];
    result[maxKey] = Math.round((result[maxKey] + diff) * 100) / 100;
  }
  return result;
}

export async function runPass2(
  article: NewsArticle,
  pass1: Pass1Output
): Promise<Pass2Output> {
  const model = process.env.PASS2_MODEL ?? "anthropic/claude-sonnet-4-5-20241022";
  const [provider, ...rest] = model.split("/");
  const modelName = rest.join("/");

  let aiModel;
  if (provider === "anthropic") {
    aiModel = anthropic(modelName);
  } else {
    aiModel = openai(modelName);
  }

  const { output } = await generateText({
    model: aiModel,
    output: Output.object({ schema: pass2LLMSchema }),
    system: SYSTEM_PROMPT,
    prompt: buildPass2Prompt(article, pass1),
  });

  if (!output) {
    throw new Error("Pass 2: LLM이 구조화된 출력을 생성하지 못했습니다");
  }

  const axis2 = normalizeVector(output.axis2) as Pass2Output["axis2"];
  const axis3 = normalizeVector(output.axis3) as Pass2Output["axis3"];
  const axis4 = normalizeVector(output.axis4) as Pass2Output["axis4"];

  const result: Pass2Output = {
    ...output,
    axis2,
    axis3,
    axis4,
  };

  pass2OutputSchema.parse(result);

  return result;
}
