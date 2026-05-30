"use client";

import { useCallback, useEffect, useState } from "react";
import type { Article, Blogger, CompareResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, GitCompare, Save, X, Trash2, ChevronDown, ChevronUp } from "lucide-react";

interface Saved { id: string; date: string | null; blogger_names: string; common_points: string; divergent_points: string; created_at: string; }

export function CompareView() {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<Saved[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [hLoading, setHLoading] = useState(false);

  useEffect(() => { fetch("/api/bloggers").then(r => r.json()).then(setBloggers); }, []);

  const loadHistory = useCallback(async () => { setHLoading(true); const r = await fetch("/api/comparisons"); setHistory(await r.json()); setHLoading(false); }, []);

  function toggle(id: string) { setSelected(p => p.includes(id) ? p.filter(s => s !== id) : [...p, id]); setResult(null); setSaved(false); }

  async function handleCompare() {
    if (selected.length < 2) return;
    setLoading(true); setResult(null); setSaved(false);
    const p = new URLSearchParams(); p.set("blogger_ids", selected.join(","));
    if (date) p.set("date", date);
    setResult(await (await fetch(`/api/articles/compare?${p}`)).json());
    setLoading(false);
  }

  async function handleSave() {
    if (!result) return; setSaving(true);
    const names = bloggers.filter(b => selected.includes(b.id)).map(b => b.name).join("、");
    await fetch("/api/comparisons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: date || new Date().toISOString().slice(0, 10), blogger_ids: selected, blogger_names: names, common_points: result.common_points, divergent_points: result.divergent_points }) });
    setSaving(false); setSaved(true);
  }

  async function handleDeleteHistory(id: string) { await fetch(`/api/comparisons?id=${id}`, { method: "DELETE" }); setHistory(p => p.filter(h => h.id !== id)); }

  const sel = bloggers.filter(b => selected.includes(b.id));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-lg">观点对比</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2"><Label>选择博主（多选，至少2位）</Label>
            <div className="flex flex-wrap gap-2">{bloggers.map(b => { const on = selected.includes(b.id); return <button key={b.id} onClick={() => toggle(b.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${on ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent border-border"}`}>{b.name}{on && <X className="h-3 w-3" />}</button>; })}</div>
          </div>
          <div className="flex items-end gap-3">
            <div className="space-y-1"><Label>选择日期（可选）</Label><Input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-48" />{date && <button onClick={() => setDate("")} className="text-xs text-primary hover:underline mt-1 block">清除日期</button>}</div>
            <Button onClick={handleCompare} disabled={loading || selected.length < 2}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}<GitCompare className="mr-2 h-4 w-4" />开始对比</Button>
          </div>
          {sel.length > 0 && <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap"><span>已选 {sel.length} 位：</span>{sel.map(b => <Badge key={b.id} variant="secondary">{b.name}</Badge>)}{date && <Badge variant="outline">{date}</Badge>}</div>}
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
            {!saved ? (<><Button onClick={handleSave} disabled={saving} size="sm">{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{saving ? "保存中..." : "保存对比结果"}</Button><Button variant="ghost" size="sm" onClick={() => { setResult(null); setSaved(false); }}>放弃</Button></>) : <p className="text-sm text-green-600">已保存</p>}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardHeader><CardTitle className="text-base text-green-600">共同观点</CardTitle></CardHeader><CardContent><p className="text-sm whitespace-pre-wrap">{typeof result.common_points === "string" ? result.common_points : JSON.stringify(result.common_points, null, 2) || "暂无"}</p></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base text-orange-600">分歧观点</CardTitle></CardHeader><CardContent><p className="text-sm whitespace-pre-wrap">{typeof result.divergent_points === "string" ? result.divergent_points : JSON.stringify(result.divergent_points, null, 2) || "暂无"}</p></CardContent></Card>
          </div>
          <div className="space-y-3"><h3 className="font-semibold">各博主观点</h3>{result.articles.map(a => <Card key={a.id}><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><span className="font-semibold">{a.blogger_name}</span><Badge variant="secondary">{a.published_at}</Badge></div>{a.viewpoint && <div className="text-sm whitespace-pre-wrap text-muted-foreground">{a.viewpoint}</div>}{a.operation && <p className="text-sm mt-1"><span className="font-medium">操作：</span>{a.operation}</p>}</CardContent></Card>)}</div>
        </div>
      )}

      <div className="border-t pt-4">
        <button onClick={() => { setShowHistory(!showHistory); if (!showHistory) loadHistory(); }} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">{showHistory ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}已保存的对比记录</button>
        {showHistory && <div className="mt-3 space-y-3">{hLoading ? <Skeleton className="h-20" /> : history.length === 0 ? <p className="text-sm text-muted-foreground">暂无保存的对比记录</p> : history.map(h => <Card key={h.id}><CardContent className="p-4"><div className="flex items-center justify-between mb-2"><div className="flex items-center gap-2"><span className="font-medium text-sm">{h.blogger_names}</span><Badge variant="outline">{h.date}</Badge></div><Button variant="ghost" size="icon" onClick={() => handleDeleteHistory(h.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div><div className="grid gap-2 text-sm">{h.common_points && <div><span className="font-medium text-green-600">共同：</span><span className="text-muted-foreground whitespace-pre-wrap">{h.common_points.slice(0, 200)}{h.common_points.length > 200 ? "..." : ""}</span></div>}{h.divergent_points && <div><span className="font-medium text-orange-600">分歧：</span><span className="text-muted-foreground whitespace-pre-wrap">{h.divergent_points.slice(0, 200)}{h.divergent_points.length > 200 ? "..." : ""}</span></div>}</div></CardContent></Card>)}</div>}
      </div>
    </div>
  );
}
