"use client";

import { useEffect, useState } from "react";
import type { Blogger, Position } from "@/lib/types";
import { PositionTable } from "@/components/positions/position-table";
import { PositionForm } from "@/components/positions/position-form";
import { PositionSummary } from "@/components/positions/position-summary";
import { SectorPieChart } from "@/components/positions/sector-pie-chart";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

export function PositionsClient({ initialBloggers }: { initialBloggers: Blogger[] }) {
  const [selectedId, setSelectedId] = useState("");
  const [positions, setPositions] = useState<Position[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Position | null>(null);
  const [leftW, setLeftW] = useState(65);
  const [drag, setDrag] = useState(false);

  function fp() {
    if (!selectedId) return;
    fetch(`/api/positions?blogger_id=${selectedId}`).then(r => r.json()).then(setPositions);
  }

  useEffect(() => { if (!selectedId) { setPositions([]); return; } fp(); }, [selectedId]);

  async function hd(id: string) { await fetch(`/api/positions/${id}`, { method: "DELETE" }); fp(); }

  async function hr(ids: string[]) {
    setPositions(ids.map(id => positions.find(p => p.id === id)).filter(Boolean) as Position[]);
    await fetch("/api/positions", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
  }

  function md(e: React.MouseEvent) { e.preventDefault(); setDrag(true); }
  useEffect(() => {
    if (!drag) return;
    function mm(e: MouseEvent) { const c = document.getElementById("pc"); if (c) { const r = c.getBoundingClientRect(); setLeftW(Math.min(80, Math.max(30, ((e.clientX - r.left) / r.width) * 100))); } }
    function mu() { setDrag(false); }
    window.addEventListener("mousemove", mm); window.addEventListener("mouseup", mu);
    return () => { window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", mu); };
  }, [drag]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">仓位跟踪</h1>
      <div className="flex items-center gap-4">
        <Select value={selectedId} onValueChange={v => setSelectedId(v ?? "")}>
          <SelectTrigger className="w-64">{selectedId ? initialBloggers.find(b => b.id === selectedId)?.name : "选择基金博主"}</SelectTrigger>
          <SelectContent>{initialBloggers.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
        </Select>
        {selectedId && <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="mr-2 h-4 w-4" />添加持仓</Button>}
      </div>
      {selectedId ? (
        <div id="pc" className="flex gap-0" style={{ userSelect: drag ? "none" : "auto" }}>
          <div className="space-y-4 pr-3 overflow-x-auto" style={{ width: `${leftW}%` }}>
            <PositionTable positions={positions} onEdit={p => { setEditing(p); setFormOpen(true); }} onDelete={hd} onReorder={hr} />
          </div>
          <div className={`w-2 cursor-col-resize shrink-0 rounded-full transition-colors ${drag ? "bg-primary" : "bg-border hover:bg-primary/50"}`} onMouseDown={md} />
          <div className="space-y-4 pl-3 overflow-y-auto" style={{ width: `${100 - leftW}%` }}>
            <PositionSummary bloggerId={selectedId} />
            <Card><CardHeader><CardTitle className="text-base">行业分布（一级行业）</CardTitle></CardHeader><CardContent><SectorPieChart positions={positions} /></CardContent></Card>
          </div>
        </div>
      ) : <p className="text-center text-muted-foreground py-12">请先选择一个基金博主</p>}
      <PositionForm open={formOpen} onClose={() => setFormOpen(false)} onSaved={fp} bloggerId={selectedId} position={editing} />
    </div>
  );
}
