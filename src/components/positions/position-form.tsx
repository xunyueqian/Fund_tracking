"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Position } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  bloggerId: string;
  position?: Position | null;
}

export function PositionForm({ open, onClose, onSaved, bloggerId, position }: Props) {
  const [fundCode, setFundCode] = useState("");
  const [fundName, setFundName] = useState("");
  const [sector, setSector] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (position) {
      setFundCode(position.fund_code);
      setFundName(position.fund_name);
      setSector(position.sector ?? "");
      setAmount(String(position.amount));
    } else {
      setFundCode("");
      setFundName("");
      setSector("");
      setAmount("");
    }
  }, [position, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const body = {
      fund_code: fundCode,
      fund_name: fundName,
      sector: sector || null,
      amount: Number(amount),
      blogger_id: bloggerId,
    };
    const url = position ? `/api/positions/${position.id}` : "/api/positions";
    const method = position ? "PUT" : "POST";
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{position ? "编辑持仓" : "添加持仓"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>基金代码</Label>
              <Input
                value={fundCode}
                onChange={(e) => setFundCode(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>基金名称</Label>
              <Input
                value={fundName}
                onChange={(e) => setFundName(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>所属行业</Label>
              <Input
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="如：新能源"
              />
            </div>
            <div className="space-y-2">
              <Label>标的金额 (元)</Label>
              <Input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              取消
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "保存中..." : "保存"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
