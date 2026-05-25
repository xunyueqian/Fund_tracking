"use client";

import type { Article } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2 } from "lucide-react";

interface Props {
  article: Article & { blogger_name: string };
  onDelete: (id: string) => void;
}

export function ArticleCard({ article, onDelete }: Props) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold">{article.blogger_name}</span>
            <Badge variant="outline">{article.published_at}</Badge>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(article.id)}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
        {article.summary && (
          <p className="text-sm mb-2">
            <span className="font-medium">摘要：</span>
            {article.summary}
          </p>
        )}
        {article.viewpoint && (
          <div className="text-sm mb-2">
            <span className="font-medium">核心观点：</span>
            <div className="whitespace-pre-wrap text-muted-foreground mt-1">
              {article.viewpoint}
            </div>
          </div>
        )}
        {article.operation && (
          <div className="text-sm">
            <div className="font-medium mb-1">操作建议：</div>
            <div className="whitespace-pre-wrap text-muted-foreground">
              {article.operation}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
