"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ClassificationCard } from "@/components/classification-card";
import type { NewsArticle } from "@/lib/schema/news";
import type { ClassificationResult } from "@/lib/schema/classification";

export default function Home() {
  const [query, setQuery] = useState("");
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<ClassificationResult[]>([]);
  const [pastResults, setPastResults] = useState<ClassificationResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [classifyingId, setClassifyingId] = useState<string | null>(null);

  async function handleSearch() {
    if (!query.trim()) return;
    setSearching(true);
    setArticles([]);
    setSelected(new Set());
    try {
      const res = await fetch(`/api/news?q=${encodeURIComponent(query)}&max=8`);
      const data = await res.json();
      if (data.articles) setArticles(data.articles);
    } finally {
      setSearching(false);
    }
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleClassify() {
    const toClassify = articles.filter((a) => selected.has(a.id));
    if (toClassify.length === 0) return;
    setClassifying(true);

    for (const article of toClassify) {
      setClassifyingId(article.id);
      try {
        const res = await fetch("/api/classify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ article }),
        });
        const data = await res.json();
        if (data.result) {
          setResults((prev) => [data.result, ...prev]);
        }
      } catch (err) {
        console.error("분류 실패:", err);
      }
    }

    setClassifyingId(null);
    setClassifying(false);
    setSelected(new Set());
  }

  async function loadPastResults() {
    const res = await fetch("/api/results?limit=20");
    const data = await res.json();
    if (data.results) setPastResults(data.results);
  }

  return (
    <main className="max-w-5xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">
          Bullini v2 — 뉴스 분류 시스템
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          5축 확신도 스코어링 기반 금융 뉴스 자동 분류 (2-Pass LLM Pipeline)
        </p>
      </div>

      <Separator className="bg-zinc-800" />

      {/* 뉴스 검색 */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-zinc-300">뉴스 검색</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input
              placeholder="금융 뉴스 검색어 입력 (예: NVIDIA earnings, Fed rate decision)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-600"
            />
            <Button onClick={handleSearch} disabled={searching} variant="secondary">
              {searching ? "검색 중..." : "검색"}
            </Button>
          </div>

          {articles.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500">
                  {articles.length}건 검색됨 · {selected.size}건 선택
                </span>
                <Button
                  size="sm"
                  onClick={handleClassify}
                  disabled={classifying || selected.size === 0}
                >
                  {classifying ? "분류 중..." : `선택한 ${selected.size}건 분류하기`}
                </Button>
              </div>

              {articles.map((a) => (
                <div
                  key={a.id}
                  onClick={() => toggleSelect(a.id)}
                  className={`p-3 rounded cursor-pointer border transition-colors ${
                    selected.has(a.id)
                      ? "border-emerald-600 bg-emerald-950/30"
                      : "border-zinc-800 bg-zinc-800/50 hover:border-zinc-700"
                  } ${classifyingId === a.id ? "animate-pulse" : ""}`}
                >
                  <p className="text-sm text-zinc-200">{a.title}</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    {a.source} · {a.publishedDate?.slice(0, 10)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 분류 결과 */}
      {results.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-200">분류 결과</h2>
          {results.map((r) => (
            <ClassificationCard key={r.id} result={r} />
          ))}
        </div>
      )}

      {/* 이력 조회 */}
      <Separator className="bg-zinc-800" />
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-200">분류 이력</h2>
          <Button variant="outline" size="sm" onClick={loadPastResults}>
            이력 불러오기
          </Button>
        </div>
        {pastResults.map((r) => (
          <ClassificationCard key={r.id} result={r} />
        ))}
        {pastResults.length === 0 && (
          <p className="text-xs text-zinc-600">아직 분류 이력이 없습니다.</p>
        )}
      </div>
    </main>
  );
}
