import { NextResponse } from "next/server";
import { searchFinancialNews } from "@/lib/news/tavily";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query) {
    return NextResponse.json(
      { error: "검색어(q)가 필요합니다" },
      { status: 400 }
    );
  }

  const days = Number(searchParams.get("days")) || 7;
  const max = Number(searchParams.get("max")) || 5;

  try {
    const articles = await searchFinancialNews(query, {
      days,
      maxResults: max,
    });
    return NextResponse.json({ articles });
  } catch (error) {
    const message = error instanceof Error ? error.message : "뉴스 검색 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
