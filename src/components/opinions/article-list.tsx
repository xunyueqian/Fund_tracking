"use client";

import type { Article } from "@/lib/types";
import { ArticleCard } from "./article-card";

interface Props {
  articles: (Article & { blogger_name: string })[];
  onDelete: (id: string) => void;
}

export function ArticleList({ articles, onDelete }: Props) {
  if (articles.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-8">暂无文章数据</p>
    );
  }

  return (
    <div className="space-y-3">
      {articles.map((a) => (
        <ArticleCard key={a.id} article={a} onDelete={onDelete} />
      ))}
    </div>
  );
}
