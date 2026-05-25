"use client";

import type { Position } from "@/lib/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";

interface Props {
  positions: Position[];
  onEdit: (p: Position) => void;
  onDelete: (id: string) => void;
}

export function PositionTable({ positions, onEdit, onDelete }: Props) {
  if (positions.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-8">
        暂无持仓数据，点击上方按钮添加
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>基金代码</TableHead>
          <TableHead>基金名称</TableHead>
          <TableHead>所属行业</TableHead>
          <TableHead className="text-right">标的金额</TableHead>
          <TableHead className="w-24">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {positions.map((p) => (
          <TableRow key={p.id}>
            <TableCell className="font-mono">{p.fund_code}</TableCell>
            <TableCell>{p.fund_name}</TableCell>
            <TableCell>{p.sector ?? "-"}</TableCell>
            <TableCell className="text-right">
              ¥{Number(p.amount).toLocaleString()}
            </TableCell>
            <TableCell>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={() => onEdit(p)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(p.id)}
                >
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
