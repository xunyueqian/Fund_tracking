"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DollarSign, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import type { HomeStats } from "@/lib/types";

export function StatsCards() {
  const [stats, setStats] = useState<HomeStats | null>(null);

  useEffect(() => {
    fetch("/api/bloggers/stats")
      .then(r => r.json())
      .then(setStats);
  }, []);

  const items = [
    { title: "今日更新博主", value: stats?.today_blogger_count ?? "-", icon: TrendingUp },
    { title: "关注博主总数", value: stats?.total_blogger_count ?? "-", icon: Users },
    {
      title: "持仓总金额",
      value: stats ? `¥${stats.total_amount.toLocaleString()}` : "-",
      icon: DollarSign,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {items.map(({ title, value, icon: Icon }) => (
        <Card key={title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
