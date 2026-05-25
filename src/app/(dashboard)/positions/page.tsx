"use client";

import { useEffect, useState } from "react";
import type { Blogger, Position } from "@/lib/types";
import { PositionTable } from "@/components/positions/position-table";
import { PositionForm } from "@/components/positions/position-form";
import { SectorPieChart } from "@/components/positions/sector-pie-chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

export default function PositionsPage() {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [selectedBloggerId, setSelectedBloggerId] = useState<string>("");
  const [positions, setPositions] = useState<Position[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Position | null>(null);

  useEffect(() => {
    fetch("/api/bloggers")
      .then((r) => r.json())
      .then(setBloggers);
  }, []);

  useEffect(() => {
    if (!selectedBloggerId) {
      setPositions([]);
      return;
    }
    fetch(`/api/positions?blogger_id=${selectedBloggerId}`)
      .then((r) => r.json())
      .then(setPositions);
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">仓位跟踪</h1>

      <div className="flex items-center gap-4">
        <Select value={selectedBloggerId} onValueChange={(v) => setSelectedBloggerId(v ?? "")}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="选择基金博主" />
          </SelectTrigger>
          <SelectContent>
            {bloggers.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectedBloggerId && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            添加持仓
          </Button>
        )}
      </div>

      {selectedBloggerId && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <PositionTable
              positions={positions}
              onEdit={(p) => {
                setEditing(p);
                setFormOpen(true);
              }}
              onDelete={handleDelete}
            />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">行业分布</CardTitle>
            </CardHeader>
            <CardContent>
              <SectorPieChart positions={positions} />
            </CardContent>
          </Card>
        </div>
      )}

      {!selectedBloggerId && (
        <p className="text-center text-muted-foreground py-12">
          请先选择一个基金博主
        </p>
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
