import { NextResponse } from "next/server";
import { listResults, getResultById } from "@/lib/store/results";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  try {
    if (id) {
      const result = await getResultById(id);
      if (!result) {
        return NextResponse.json(
          { error: "결과를 찾을 수 없습니다" },
          { status: 404 }
        );
      }
      return NextResponse.json({ result });
    }

    const limit = Number(searchParams.get("limit")) || 20;
    const results = await listResults({ limit });
    return NextResponse.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "조회 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
