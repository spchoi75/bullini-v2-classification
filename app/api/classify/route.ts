import { NextResponse } from "next/server";
import { classifyNews } from "@/lib/ai/pipeline";
import { saveResult } from "@/lib/store/results";
import type { NewsArticle } from "@/lib/schema/news";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const article: NewsArticle = body.article;

    if (!article?.title || !article?.content) {
      return NextResponse.json(
        { error: "article.title과 article.content가 필요합니다" },
        { status: 400 }
      );
    }

    const result = await classifyNews(article);
    await saveResult(result);

    return NextResponse.json({ result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "분류 실패";
    console.error("[classify]", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
