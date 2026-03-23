"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReliabilityBadge } from "./reliability-badge";
import { AxisVectorDisplay } from "./axis-vector-display";
import type { ClassificationResult } from "@/lib/schema/classification";
import { useState } from "react";

function makeEntries(
  vec: Record<string, number>,
  labels: Record<string, string>,
  primaryKey: string
) {
  return Object.entries(vec).map(([key, value]) => ({
    label: labels[key] ?? key,
    value,
    isPrimary: key === primaryKey || labels[key] === primaryKey,
  }));
}

const AXIS1_LABELS: Record<string, string> = {
  confirmed: "확정 사실",
  institutional: "기관 분석",
  rumor: "루머/추측",
};
const AXIS2_LABELS: Record<string, string> = {
  immediate: "즉시 실행",
  monitoring: "모니터링",
  deepResearch: "심층 리서치",
};
const AXIS3_LABELS: Record<string, string> = {
  stock: "개별종목",
  sector: "섹터",
  system: "시스템",
};
const AXIS4_LABELS: Record<string, string> = {
  immediate: "즉각",
  shortTerm: "단기",
  midTerm: "중기",
  longTerm: "장기",
};
const AXIS5_LABELS: Record<string, string> = {
  consensus: "부합",
  slightDeviation: "소폭 이탈",
  majorDeviation: "대폭 이탈",
  unexpected: "예상 밖",
};

function findPrimaryKey(vec: Record<string, number>): string {
  return Object.entries(vec).sort((a, b) => b[1] - a[1])[0][0];
}

export function ClassificationCard({ result }: { result: ClassificationResult }) {
  const [showJson, setShowJson] = useState(false);
  const { pass1, pass2 } = result;

  return (
    <Card className="bg-zinc-900 border-zinc-800">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-sm text-zinc-100 leading-tight">
              {result.article.title}
            </CardTitle>
            <p className="text-xs text-zinc-500 mt-1">
              {result.article.source} · {result.article.publishedDate.slice(0, 10)}
              {pass1.urgencyFlag === "high" && (
                <span className="ml-2 text-red-400 font-semibold">URGENT</span>
              )}
            </p>
          </div>
          <ReliabilityBadge
            grade={result.reliabilityGrade}
            score={result.overallReliability}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <AxisVectorDisplay
            axisName="축1 정보확실성"
            entries={makeEntries(pass1.axis1, AXIS1_LABELS, findPrimaryKey(pass1.axis1))}
          />
          <AxisVectorDisplay
            axisName="축2 액션트리거"
            entries={makeEntries(pass2.axis2, AXIS2_LABELS, findPrimaryKey(pass2.axis2))}
          />
          <AxisVectorDisplay
            axisName="축3 영향전파"
            entries={makeEntries(pass2.axis3, AXIS3_LABELS, findPrimaryKey(pass2.axis3))}
          />
          <AxisVectorDisplay
            axisName="축4 시간지평"
            entries={makeEntries(pass2.axis4, AXIS4_LABELS, findPrimaryKey(pass2.axis4))}
          />
          <AxisVectorDisplay
            axisName="축5 서프라이즈"
            entries={makeEntries(pass1.axis5, AXIS5_LABELS, findPrimaryKey(pass1.axis5))}
          />
        </div>

        <div className="text-xs text-zinc-400 bg-zinc-800/50 rounded p-2 font-mono">
          {pass2.routingDecision}
        </div>

        <div className="text-xs text-zinc-500 space-y-1">
          <p><span className="text-zinc-400">Pass1:</span> {pass1.reasoning}</p>
          <p><span className="text-zinc-400">Pass2:</span> {pass2.reasoning}</p>
        </div>

        <button
          onClick={() => setShowJson(!showJson)}
          className="text-xs text-zinc-500 hover:text-zinc-300 underline"
        >
          {showJson ? "JSON 숨기기" : "JSON 보기"}
        </button>
        {showJson && (
          <pre className="text-xs bg-zinc-950 text-zinc-400 p-3 rounded overflow-x-auto max-h-64 overflow-y-auto font-mono">
            {JSON.stringify(result, null, 2)}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}
