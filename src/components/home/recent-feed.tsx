"use client";

import type { Article } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AW extends Article { blogger_name: string; }

function fmt(d: string) { const dt = new Date(d); return `${dt.getMonth()+1}月${dt.getDate()}日`; }

export function RecentFeed({ initialArticles }: { initialArticles: AW[] }) {
  if (initialArticles.length === 0) {
    return <Card><CardHeader><CardTitle className="text-lg">最新动态</CardTitle></CardHeader><CardContent><p className="text-muted-foreground text-sm">暂无动态，去观点跟踪页添加文章吧</p></CardContent></Card>;
  }
  return (
    <Card>
      <CardHeader><CardTitle className="text-lg">最新动态</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-4">
          {initialArticles.map(a => (
            <div key={a.id} className="flex items-start gap-4 border-b pb-4 last:border-0 last:pb-0">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm">{a.blogger_name}</span>
                  <Badge variant="secondary" className="text-xs">{fmt(a.published_at)}</Badge>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">{a.summary ?? a.viewpoint ?? "暂无摘要"}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
