import { NextResponse } from "next/server";
import { evaluateQuality } from "@/lib/evaluator/expert-evaluator";

export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const { newsTitle, newsContent, analysisA, analysisB } = await request.json();

    if (!newsTitle || !newsContent || !analysisA || !analysisB) {
      return NextResponse.json(
        { error: "newsTitle, newsContent, analysisA, analysisB 모두 필요합니다" },
        { status: 400 }
      );
    }

    const result = await evaluateQuality(newsTitle, newsContent, analysisA, analysisB);
    return NextResponse.json({ result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "평가 실패";
    console.error("[evaluate-quality]", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
