"use client";

import { useCallback, useState } from "react";
import type { Blogger } from "@/lib/types";
import { BloggerCard } from "@/components/bloggers/blogger-card";
import { BloggerForm } from "@/components/bloggers/blogger-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";

export function BloggersClient({ initialBloggers }: { initialBloggers: Blogger[] }) {
  const [bloggers, setBloggers] = useState(initialBloggers);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Blogger | null>(null);

  const fetchBloggers = useCallback(async () => {
    const p = new URLSearchParams(); if (search) p.set("search", search);
    const r = await fetch(`/api/bloggers?${p}`); setBloggers(await r.json());
  }, [search]);

  const filtered = search ? bloggers.filter(b => b.name.toLowerCase().includes(search.toLowerCase())) : bloggers;

  async function handleDelete(id: string) {
    await fetch(`/api/bloggers/${id}`, { method: "DELETE" });
    setBloggers(prev => prev.filter(b => b.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">博主管理</h1>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="mr-2 h-4 w-4" />添加博主</Button>
      </div>
      <Input placeholder="搜索博主名称..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map(b => <BloggerCard key={b.id} blogger={b} onEdit={b2 => { setEditing(b2); setFormOpen(true); }} onDelete={handleDelete} />)}
      </div>
      {bloggers.length === 0 && <p className="text-center text-muted-foreground py-12">暂无博主，点击上方按钮添加</p>}
      <BloggerForm open={formOpen} onClose={() => setFormOpen(false)} blogger={editing} onSaved={fetchBloggers} />
    </div>
  );
}
