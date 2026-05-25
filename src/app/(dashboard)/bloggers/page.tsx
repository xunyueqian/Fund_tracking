"use client";

import { useEffect, useState, useCallback } from "react";
import type { Blogger } from "@/lib/types";
import { BloggerCard } from "@/components/bloggers/blogger-card";
import { BloggerForm } from "@/components/bloggers/blogger-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";

export default function BloggersPage() {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Blogger | null>(null);

  const fetchBloggers = useCallback(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    fetch(`/api/bloggers?${params}`)
      .then((r) => r.json())
      .then(setBloggers);
  }, [search]);

  useEffect(() => {
    fetchBloggers();
  }, [fetchBloggers]);

  async function handleDelete(id: string) {
    await fetch(`/api/bloggers/${id}`, { method: "DELETE" });
    fetchBloggers();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">博主管理</h1>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          添加博主
        </Button>
      </div>
      <Input
        placeholder="搜索博主名称..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {bloggers.map((b) => (
          <BloggerCard
            key={b.id}
            blogger={b}
            onEdit={(b2) => {
              setEditing(b2);
              setFormOpen(true);
            }}
            onDelete={handleDelete}
          />
        ))}
      </div>
      {bloggers.length === 0 && (
        <p className="text-center text-muted-foreground py-12">
          暂无博主，点击上方按钮添加
        </p>
      )}
      <BloggerForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        blogger={editing}
        onSaved={fetchBloggers}
      />
    </div>
  );
}
