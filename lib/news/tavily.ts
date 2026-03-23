import { tavily } from "@tavily/core";
import { v4 as uuidv4 } from "uuid";
import type { NewsArticle } from "@/lib/schema/news";

const client = tavily({ apiKey: process.env.TAVILY_API_KEY! });

const DEFAULT_FINANCE_DOMAINS = [
  "cnbc.com",
  "bloomberg.com",
  "reuters.com",
  "ft.com",
  "wsj.com",
  "seekingalpha.com",
  "marketwatch.com",
];

export async function searchFinancialNews(
  query: string,
  options?: {
    days?: number;
    maxResults?: number;
    domains?: string[];
  }
): Promise<NewsArticle[]> {
  const response = await client.search(query, {
    topic: "news",
    searchDepth: "advanced",
    maxResults: options?.maxResults ?? 5,
    days: options?.days ?? 7,
    includeDomains: options?.domains ?? DEFAULT_FINANCE_DOMAINS,
    includeRawContent: "markdown",
  });

  return response.results.map((r) => ({
    id: uuidv4(),
    title: r.title,
    url: r.url,
    content: r.rawContent || r.content,
    source: extractDomain(r.url),
    publishedDate: r.publishedDate ?? new Date().toISOString(),
  }));
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return "unknown";
  }
}
