import { v4 as uuidv4 } from "uuid";
import { runPass1 } from "./pass1";
import { runPass2 } from "./pass2";
import { calculateReliability } from "@/lib/scoring/reliability";
import type { NewsArticle } from "@/lib/schema/news";
import type { ClassificationResult } from "@/lib/schema/classification";

export async function classifyNews(
  article: NewsArticle
): Promise<ClassificationResult> {
  // Pass 1: 축1(정보 확실성) + 축5(서프라이즈) 빠른 분류
  const pass1 = await runPass1(article);

  // Pass 2: 축2(액션 트리거) + 축3(영향 전파) + 축4(시간 지평) 정밀 분류
  const pass2 = await runPass2(article, pass1);

  // 종합 신뢰도 산출
  const { score, grade } = calculateReliability(pass1, pass2);

  return {
    id: uuidv4(),
    article,
    pass1,
    pass2,
    overallReliability: score,
    reliabilityGrade: grade,
    classifiedAt: new Date().toISOString(),
  };
}

export async function classifyBatch(
  articles: NewsArticle[]
): Promise<ClassificationResult[]> {
  const results: ClassificationResult[] = [];

  for (const article of articles) {
    const result = await classifyNews(article);
    results.push(result);
  }

  return results;
}
