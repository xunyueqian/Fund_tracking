"use client";

import { useEffect, useState } from "react";
import type { Blogger } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

interface Props {
  onExtracted: () => void;
}

export function ArticleInput({ onExtracted }: Props) {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [bloggerId, setBloggerId] = useState("");
  const [url, setUrl] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [extracting, setExtracting] = useState(false);

  useEffect(() => {
    fetch("/api/bloggers")
      .then((r) => r.json())
      .then(setBloggers);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bloggerId || !url) return;
    setExtracting(true);
    await fetch("/api/articles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blogger_id: bloggerId, url, published_at: date }),
    });
    setExtracting(false);
    setUrl("");
    onExtracted();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">添加文章</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit}
          className="flex flex-wrap gap-3 items-end"
        >
          <div className="space-y-1 flex-1 min-w-[150px]">
            <Label>基金博主</Label>
            <Select value={bloggerId} onValueChange={(v) => setBloggerId(v ?? "")}>
              <SelectTrigger>
                {bloggerId ? bloggers.find(b => b.id === bloggerId)?.name : "选择博主"}
              </SelectTrigger>
              <SelectContent>
                {bloggers.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1 flex-1 min-w-[150px]">
            <Label>发布日期</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1 flex-[2] min-w-[250px]">
            <Label>文章链接</Label>
            <Input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="粘贴公众号文章链接"
              required
            />
          </div>
          <Button type="submit" disabled={extracting || !bloggerId}>
            {extracting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {extracting ? "提取中..." : "提取分析"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
