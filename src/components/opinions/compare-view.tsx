"use client";

import { useEffect, useState } from "react";
import type { Article, Blogger, CompareResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, GitCompare, X } from "lucide-react";

export function CompareView() {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetch("/api/bloggers").then(r => r.json()).then(setBloggers); }, []);

  function toggle(id: string) {
    setSelected(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
    setResult(null);
  }

  async function handleCompare() {
    if (selected.length < 2) return;
    setLoading(true);
    const p = new URLSearchParams();
    p.set("blogger_ids", selected.join(","));
    if (date) p.set("date", date);
    const r = await fetch(`/api/articles/compare?${p}`);
    setResult(await r.json());
    setLoading(false);
  }

  const sel = bloggers.filter(b => selected.includes(b.id));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-lg">观点对比</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>选择博主（多选，至少2位）</Label>
            <div className="flex flex-wrap gap-2">
              {bloggers.map(b => {
                const on = selected.includes(b.id);
                return <button key={b.id} onClick={() => toggle(b.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${on ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent border-border"}`}>
                  {b.name}{on && <X className="h-3 w-3" />}</button>;
              })}
            </div>
          </div>
          <div className="flex items-end gap-3">
            <div className="space-y-1">
              <Label>选择日期（可选）</Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-48" />
              {date && <button onClick={() => setDate("")} className="text-xs text-primary hover:underline mt-1 block">清除日期</button>}
            </div>
            <Button onClick={handleCompare} disabled={loading || selected.length < 2}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <GitCompare className="mr-2 h-4 w-4" />开始对比
            </Button>
          </div>
          {sel.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
              <span>已选 {sel.length} 位：</span>
              {sel.map(b => <Badge key={b.id} variant="secondary">{b.name}</Badge>)}
              {date && <Badge variant="outline">{date}</Badge>}
            </div>
          )}
        </CardContent>
      </Card>

      {result && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card><CardHeader><CardTitle className="text-base text-green-600">共同观点</CardTitle></CardHeader>
            <CardContent><p className="text-sm whitespace-pre-wrap">{typeof result.common_points === "string" ? result.common_points : JSON.stringify(result.common_points, null, 2) || "暂无"}</p></CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base text-orange-600">分歧观点</CardTitle></CardHeader>
            <CardContent><p className="text-sm whitespace-pre-wrap">{typeof result.divergent_points === "string" ? result.divergent_points : JSON.stringify(result.divergent_points, null, 2) || "暂无"}</p></CardContent></Card>
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-semibold">各博主观点</h3>
            {result.articles.map(a => (
              <Card key={a.id}><CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2"><span className="font-semibold">{a.blogger_name}</span><Badge variant="secondary">{a.published_at}</Badge></div>
                {a.viewpoint && <div className="text-sm whitespace-pre-wrap text-muted-foreground">{a.viewpoint}</div>}
                {a.operation && <p className="text-sm mt-1"><span className="font-medium">操作：</span>{a.operation}</p>}
              </CardContent></Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
