"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";

interface SummaryData {
  summary: string;
  total_amount: number;
  total_count: number;
}

interface Props {
  bloggerId: string;
}

export function PositionSummary({ bloggerId }: Props) {
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!bloggerId) return;
    setLoading(true);
    fetch(`/api/positions/summary?blogger_id=${bloggerId}`)
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, [bloggerId]);

  if (!bloggerId) return null;

  return (
    <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          AI 持仓概要
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : data ? (
          <div className="space-y-2">
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span>持仓{data.total_count ?? 0}只</span>
              <span>总金额 ¥{(data.total_amount ?? 0).toLocaleString()}</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{data.summary}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
