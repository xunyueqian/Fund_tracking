"use client";

import { useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import type { Position } from "@/lib/types";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"];

interface Props {
  positions: Position[];
}

export function SectorPieChart({ positions }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);

  // Group by primary sector
  const sectorMap = new Map<string, { amount: number; funds: string[] }>();
  positions.forEach((p) => {
    const key = p.primary_sector || p.sector || "未分类";
    const entry = sectorMap.get(key) || { amount: 0, funds: [] };
    entry.amount += Number(p.amount);
    entry.funds.push(p.fund_name);
    sectorMap.set(key, entry);
  });

  const data = Array.from(sectorMap.entries())
    .map(([name, info]) => ({ name, value: info.amount, funds: info.funds }))
    .sort((a, b) => b.value - a.value);

  if (data.length === 0) {
    return <div className="flex items-center justify-center h-48 text-muted-foreground">暂无持仓数据</div>;
  }

  const content = (
    <>
      <div className="flex items-center justify-end gap-1 mb-2">
        <Button variant="ghost" size="icon" onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}>
          <ZoomOut className="h-4 w-4" />
        </Button>
        <span className="text-xs text-muted-foreground">{Math.round(zoom * 100)}%</span>
        <Button variant="ghost" size="icon" onClick={() => setZoom(Math.min(2, zoom + 0.25))}>
          <ZoomIn className="h-4 w-4" />
        </Button>
        {!expanded && (
          <Button variant="ghost" size="icon" onClick={() => setExpanded(true)}>
            <Maximize2 className="h-4 w-4" />
          </Button>
        )}
      </div>
      <ResponsiveContainer width="100%" height={expanded ? 500 : 280}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            outerRadius={100 * zoom}
            innerRadius={0}
            startAngle={90}
            endAngle={-270}
            dataKey="value"
            label={({ name, percent }) =>
              `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
            }
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            formatter={(value, _name, entry: any) => {
              const fundList = entry?.payload?.funds?.join("、") ?? "";
              return fundList ? [`¥${Number(value).toLocaleString()}`, fundList] : `¥${Number(value).toLocaleString()}`;
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </>
  );

  return (
    <>
      {content}
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>行业分布（一级行业汇总）</DialogTitle>
          </DialogHeader>
          <div className="py-4">{content}</div>
        </DialogContent>
      </Dialog>
    </>
  );
}
