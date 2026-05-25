"use client";

import { useState } from "react";
import type { Article, CompareResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, GitCompare } from "lucide-react";

export function CompareView() {
  const [date, setDate] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCompare() {
    if (!date) return;
    setLoading(true);
    const res = await fetch(`/api/articles?date=${date}`);
    const articles: (Article & { blogger_name: string })[] = await res.json();

    if (articles.length < 2) {
      setResult({
        date,
        articles,
        common_points: "需要至少两位博主才能对比",
        divergent_points: "",
      });
      setLoading(false);
      return;
    }

    const bloggerIds = [...new Set(articles.map((a) => a.blogger_id))].join(",");
    const compRes = await fetch(
      `/api/articles/compare?date=${date}&blogger_ids=${bloggerIds}`
    );
    const data: CompareResult = await compRes.json();
    setResult(data);
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">观点对比</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-3">
            <div className="space-y-1">
              <Label>选择日期</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <Button onClick={handleCompare} disabled={loading || !date}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <GitCompare className="mr-2 h-4 w-4" />
              开始对比
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base text-green-600">共同观点</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">
                {typeof result.common_points === "string"
                  ? result.common_points
                  : JSON.stringify(result.common_points, null, 2) || "暂无分析结果"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base text-orange-600">分歧观点</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">
                {typeof result.divergent_points === "string"
                  ? result.divergent_points
                  : JSON.stringify(result.divergent_points, null, 2) || "暂无分析结果"}
              </p>
            </CardContent>
          </Card>
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-semibold">各博主观点</h3>
            {result.articles.map((a) => (
              <Card key={a.id}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold">{a.blogger_name}</span>
                    <Badge variant="secondary">{a.published_at}</Badge>
                  </div>
                  {a.viewpoint && (
                    <div className="text-sm whitespace-pre-wrap text-muted-foreground">
                      {a.viewpoint}
                    </div>
                  )}
                  {a.operation && (
                    <p className="text-sm mt-1">
                      <span className="font-medium">操作：</span>
                      {a.operation}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
