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

export default function PositionsPage() {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [selectedBloggerId, setSelectedBloggerId] = useState<string>("");
  const [positions, setPositions] = useState<Position[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Position | null>(null);
  const [leftWidth, setLeftWidth] = useState(65); // percentage
  const [dragging, setDragging] = useState(false);

  function handleMouseDown(e: React.MouseEvent) {
    e.preventDefault();
    setDragging(true);
  }

  useEffect(() => {
    if (!dragging) return;
    function onMouseMove(e: MouseEvent) {
      const container = document.getElementById("positions-container");
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftWidth(Math.min(80, Math.max(30, pct)));
    }
    function onMouseUp() { setDragging(false); }
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [dragging]);

  useEffect(() => {
    fetch("/api/bloggers").then((r) => r.json()).then(setBloggers);
  }, []);

  useEffect(() => {
    if (!selectedBloggerId) { setPositions([]); return; }
    fetchPositions();
  }, [selectedBloggerId]);

  function fetchPositions() {
    if (!selectedBloggerId) return;
    fetch(`/api/positions?blogger_id=${selectedBloggerId}`)
      .then((r) => r.json())
      .then(setPositions);
  }

  async function handleDelete(id: string) {
    await fetch(`/api/positions/${id}`, { method: "DELETE" });
    fetchPositions();
  }

  async function handleReorder(orderedIds: string[]) {
    // Optimistic update
    const ordered = orderedIds
      .map((id) => positions.find((p) => p.id === id))
      .filter(Boolean) as Position[];
    setPositions(ordered);
    await fetch("/api/positions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: orderedIds }),
    });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">仓位跟踪</h1>

      <div className="flex items-center gap-4">
        <Select value={selectedBloggerId} onValueChange={(v) => setSelectedBloggerId(v ?? "")}>
          <SelectTrigger className="w-64">
            {selectedBloggerId ? bloggers.find((b) => b.id === selectedBloggerId)?.name : "选择基金博主"}
          </SelectTrigger>
          <SelectContent>
            {bloggers.map((b) => (<SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>))}
          </SelectContent>
        </Select>
        {selectedBloggerId && (
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" />添加持仓
          </Button>
        )}
      </div>

      {selectedBloggerId && (
        <div id="positions-container" className="flex gap-0 select-none" style={{ userSelect: dragging ? "none" : "auto" }}>
          {/* Left: Table area, resizable */}
          <div className="space-y-4 pr-3 overflow-x-auto" style={{ width: `${leftWidth}%` }}>
            <PositionTable
              positions={positions}
              onEdit={(p) => { setEditing(p); setFormOpen(true); }}
              onDelete={handleDelete}
              onReorder={handleReorder}
            />
          </div>

          {/* Draggable divider */}
          <div
            className={`w-2 cursor-col-resize shrink-0 rounded-full transition-colors ${dragging ? "bg-primary" : "bg-border hover:bg-primary/50"}`}
            onMouseDown={handleMouseDown}
          />

          {/* Right: Summary + Pie chart */}
          <div className="space-y-4 pl-3 overflow-y-auto" style={{ width: `${100 - leftWidth}%` }}>
            <PositionSummary bloggerId={selectedBloggerId} />
            <Card>
              <CardHeader><CardTitle className="text-base">行业分布（一级行业）</CardTitle></CardHeader>
              <CardContent><SectorPieChart positions={positions} /></CardContent>
            </Card>
          </div>
        </div>
      )}

      {!selectedBloggerId && (
        <p className="text-center text-muted-foreground py-12">请先选择一个基金博主</p>
      )}

      <PositionForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={fetchPositions}
        bloggerId={selectedBloggerId}
        position={editing}
      />
    </div>
  );
}
