"use client";

import { useState } from "react";
import type { Blogger, Position } from "@/lib/types";
import { SectorPieChart } from "@/components/positions/sector-pie-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

export function CompareClient({ initialBloggers }: { initialBloggers: Blogger[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [allData, setAllData] = useState<Record<string, Position[]>>({});
  const [loading, setLoading] = useState(false);

  async function toggle(id: string) {
    const next = selected.includes(id) ? selected.filter(s => s !== id) : [...selected, id];
    setSelected(next);
    if (!allData[id]) { setLoading(true); const r = await fetch(`/api/positions?blogger_id=${id}`); const d = await r.json(); setAllData(p => ({ ...p, [id]: d })); setLoading(false); }
  }

  const sel = initialBloggers.filter(b => selected.includes(b.id));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">仓位对比</h1>
      <Card>
        <CardHeader><CardTitle className="text-base">选择要对比的博主（可多选）</CardTitle></CardHeader>
        <CardContent><div className="flex flex-wrap gap-2">
          {initialBloggers.map(b => {
            const on = selected.includes(b.id);
            return <button key={b.id} onClick={() => toggle(b.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${on ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent border-border"}`}>{b.name}{on && <X className="h-3 w-3" />}</button>;
          })}
        </div></CardContent>
      </Card>
      {loading ? <p className="text-center text-muted-foreground py-8">加载中...</p> :
       sel.length === 0 ? <p className="text-center text-muted-foreground py-12">请至少选择一个博主</p> :
        <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${Math.min(sel.length, 3)}, 1fr)` }}>
          {sel.map(b => { const p = allData[b.id] || []; const t = p.reduce((s, x) => s + Number(x.amount), 0);
            return <Card key={b.id}><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-base">{b.name}</CardTitle><Badge variant="secondary">{p.length}只 · ¥{t.toLocaleString()}</Badge></div></CardHeader><CardContent><SectorPieChart positions={p} /></CardContent></Card>;
          })}
        </div>}
    </div>
  );
}
