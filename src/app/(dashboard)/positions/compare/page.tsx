"use client";

import { useEffect, useState } from "react";
import type { Blogger, Position } from "@/lib/types";
import { SectorPieChart } from "@/components/positions/sector-pie-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

export default function ComparePage() {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [allData, setAllData] = useState<Record<string, Position[]>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/bloggers").then((r) => r.json()).then(setBloggers);
  }, []);

  async function toggleBlogger(id: string) {
    const next = selected.includes(id)
      ? selected.filter((s) => s !== id)
      : [...selected, id];
    setSelected(next);

    // Fetch positions for newly added blogger
    if (!allData[id]) {
      setLoading(true);
      const res = await fetch(`/api/positions?blogger_id=${id}`);
      const data = await res.json();
      setAllData((prev) => ({ ...prev, [id]: data }));
      setLoading(false);
    }
  }

  // Load data for all selected on mount
  useEffect(() => {
    selected.forEach(async (id) => {
      if (!allData[id]) {
        const res = await fetch(`/api/positions?blogger_id=${id}`);
        const data = await res.json();
        setAllData((prev) => ({ ...prev, [id]: data }));
      }
    });
  }, [selected.length]);

  const selectedBloggers = bloggers.filter((b) => selected.includes(b.id));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">仓位对比</h1>

      {/* Blogger selector */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">选择要对比的博主（可多选）</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {bloggers.map((b) => {
              const isSelected = selected.includes(b.id);
              return (
                <button
                  key={b.id}
                  onClick={() => toggleBlogger(b.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-accent border-border"
                  }`}
                >
                  {b.name}
                  {isSelected && <X className="h-3 w-3" />}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Side-by-side pie charts */}
      {loading ? (
        <p className="text-center text-muted-foreground py-8">加载中...</p>
      ) : selectedBloggers.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">请至少选择一个博主</p>
      ) : (
        <div
          className="grid gap-6"
          style={{ gridTemplateColumns: `repeat(${Math.min(selectedBloggers.length, 3)}, 1fr)` }}
        >
          {selectedBloggers.map((b) => {
            const positions = allData[b.id] || [];
            const total = positions.reduce((s, p) => s + Number(p.amount), 0);
            return (
              <Card key={b.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{b.name}</CardTitle>
                    <Badge variant="secondary">
                      {positions.length}只 · ¥{total.toLocaleString()}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <SectorPieChart positions={positions} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
