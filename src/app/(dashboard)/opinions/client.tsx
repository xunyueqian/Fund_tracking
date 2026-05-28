"use client";

import { useCallback, useEffect, useState } from "react";
import type { Article, Blogger } from "@/lib/types";
import { ArticleInput } from "@/components/opinions/article-input";
import { ArticleList } from "@/components/opinions/article-list";
import { CompareView } from "@/components/opinions/compare-view";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function OpinionsClient({ initialBloggers, initialArticles }: {
  initialBloggers: Blogger[];
  initialArticles: (Article & { blogger_name: string })[];
}) {
  const [articles, setArticles] = useState(initialArticles);
  const [filterDate, setFilterDate] = useState("");

  const fetchArticles = useCallback(async () => {
    const p = new URLSearchParams(); if (filterDate) p.set("date", filterDate);
    const r = await fetch(`/api/articles?${p}`); setArticles(await r.json());
  }, [filterDate]);

  useEffect(() => { fetchArticles(); }, [fetchArticles]);

  async function handleDelete(id: string) {
    await fetch(`/api/articles/${id}`, { method: "DELETE" });
    setArticles(prev => prev.filter(a => a.id !== id));
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">观点跟踪</h1>
      <ArticleInput onExtracted={fetchArticles} />
      <Tabs defaultValue="list">
        <TabsList><TabsTrigger value="list">文章列表</TabsTrigger><TabsTrigger value="compare">观点对比</TabsTrigger></TabsList>
        <TabsContent value="list" className="mt-4 space-y-4">
          <div className="flex items-center gap-3">
            <Label>筛选日期</Label>
            <Input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="w-48" />
            {filterDate && <button onClick={() => setFilterDate("")} className="text-sm text-primary hover:underline">清除</button>}
          </div>
          <ArticleList articles={articles} onDelete={handleDelete} />
        </TabsContent>
        <TabsContent value="compare" className="mt-4"><CompareView /></TabsContent>
      </Tabs>
    </div>
  );
}
