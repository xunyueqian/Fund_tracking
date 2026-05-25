"use client";

import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search } from "lucide-react";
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
  const [primarySector, setPrimarySector] = useState("");
  const [sector, setSector] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupMsg, setLookupMsg] = useState("");

  useEffect(() => {
    if (position) {
      setFundCode(position.fund_code);
      setFundName(position.fund_name);
      setPrimarySector(position.primary_sector ?? "");
      setSector(position.sector ?? "");
      setAmount(String(position.amount));
    } else {
      setFundCode("");
      setFundName("");
      setPrimarySector("");
      setSector("");
      setAmount("");
    }
    setLookupMsg("");
  }, [position, open]);

  async function handleFundCodeChange(code: string) {
    setFundCode(code);
    setLookupMsg("");
    if (code.length === 6 && /^\d{6}$/.test(code) && !fundName) {
      await lookupFund(code);
    } else if (code.length !== 6 && fundName) {
      setFundName("");
      setPrimarySector("");
      setSector("");
      setLookupMsg("");
    }
  }

  async function lookupFund(code: string = fundCode) {
    setLookingUp(true);
    setLookupMsg("");
    try {
      const res = await fetch(`/api/funds/lookup?code=${code}`);
      const data = await res.json();
      if (data.name) {
        setFundName(data.name);
        setPrimarySector(data.primary_sector ?? "");
        setSector(data.sector ?? "");
        setLookupMsg(`已找到：${data.name}`);
      } else {
        setLookupMsg(data.error || "未找到该基金");
      }
    } catch {
      setLookupMsg("查询失败，请手动填写");
    }
    setLookingUp(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const body = {
      fund_code: fundCode,
      fund_name: fundName,
      primary_sector: primarySector || null,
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
          <div className="space-y-2">
            <Label>基金代码</Label>
            <div className="flex gap-2">
              <Input
                className="flex-1"
                value={fundCode}
                onChange={(e) => handleFundCodeChange(e.target.value)}
                placeholder="输入6位代码自动查询"
                required
                maxLength={6}
              />
              <Button type="button" variant="outline" size="icon"
                disabled={lookingUp || fundCode.length !== 6}
                onClick={() => lookupFund()}>
                {lookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
            {lookupMsg && (
              <p className={`text-xs ${lookupMsg.startsWith("已找到") ? "text-green-600" : "text-destructive"}`}>
                {lookupMsg}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>基金名称</Label>
            <Input value={fundName} onChange={(e) => setFundName(e.target.value)} required placeholder="自动填充，可修改" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>一级行业</Label>
              <Input value={primarySector} onChange={(e) => setPrimarySector(e.target.value)} placeholder="自动推断，可修改" />
            </div>
            <div className="space-y-2">
              <Label>二级行业</Label>
              <Input value={sector} onChange={(e) => setSector(e.target.value)} placeholder="自动推断，可修改" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>标的金额 (元)</Label>
            <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>取消</Button>
            <Button type="submit" disabled={saving}>{saving ? "保存中..." : "保存"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
