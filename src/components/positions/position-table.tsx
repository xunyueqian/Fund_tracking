"use client";

import type { Position } from "@/lib/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { GripVertical, Pencil, Trash2 } from "lucide-react";

interface Props {
  positions: Position[];
  onEdit: (p: Position) => void;
  onDelete: (id: string) => void;
  onReorder: (orderedIds: string[]) => void;
}

export function PositionTable({ positions, onEdit, onDelete, onReorder }: Props) {
  if (positions.length === 0) {
    return <p className="text-center text-muted-foreground py-8">暂无持仓数据，点击上方按钮添加</p>;
  }

  let dragIndex = -1;

  function handleDragStart(index: number) {
    dragIndex = index;
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
  }

  function handleDrop(index: number) {
    if (dragIndex < 0 || dragIndex === index) return;
    const newOrder = [...positions];
    const [moved] = newOrder.splice(dragIndex, 1);
    newOrder.splice(index, 0, moved);
    onReorder(newOrder.map((p) => p.id));
    dragIndex = -1;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-8" />
          <TableHead>基金代码</TableHead>
          <TableHead>基金名称</TableHead>
          <TableHead>一级行业</TableHead>
          <TableHead>二级行业</TableHead>
          <TableHead className="text-right">标的金额</TableHead>
          <TableHead className="w-24">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {positions.map((p, i) => (
          <TableRow
            key={p.id}
            draggable
            onDragStart={() => handleDragStart(i)}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(i)}
            className="cursor-grab active:cursor-grabbing hover:bg-accent/50"
          >
            <TableCell>
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </TableCell>
            <TableCell className="font-mono">{p.fund_code}</TableCell>
            <TableCell>{p.fund_name}</TableCell>
            <TableCell>
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary">
                {p.primary_sector || p.sector || "-"}
              </span>
            </TableCell>
            <TableCell>{p.sector ?? "-"}</TableCell>
            <TableCell className="text-right">
              ¥{Number(p.amount).toLocaleString()}
            </TableCell>
            <TableCell>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={() => onEdit(p)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onDelete(p.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
