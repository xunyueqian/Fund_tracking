import { createServerSupabaseClient } from "@/lib/supabase/server";
import { StatsCards } from "@/components/home/stats-cards";
import { RecentFeed } from "@/components/home/recent-feed";
import type { HomeStats, Article } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Round 1: get all bloggers (count + IDs in one query)
  const { data: allBloggers } = await supabase
    .from("bloggers").select("id").eq("user_id", user.id);
  const ids = (allBloggers ?? []).map(b => b.id);
  const stats: HomeStats = {
    total_blogger_count: (allBloggers ?? []).length,
    today_blogger_count: 0,
    total_amount: 0,
  };

  // Round 2: all 3 queries in parallel (independent, only need IDs)
  if (ids.length) {
    const today = new Date().toISOString().slice(0, 10);
    const [posRes, todayRes, artRes] = await Promise.all([
      supabase.from("positions").select("amount").in("blogger_id", ids),
      supabase.from("articles").select("id", { count: "exact", head: true })
        .eq("published_at", today).in("blogger_id", ids),
      supabase.from("articles").select("*, blogger:blogger_id(name)")
        .in("blogger_id", ids).order("created_at", { ascending: false }).limit(10),
    ]);

    stats.total_amount = (posRes.data ?? []).reduce((s, p) => s + Number(p.amount), 0);
    stats.today_blogger_count = todayRes.count ?? 0;

    const articles: (Article & { blogger_name: string })[] = (artRes.data ?? []).map(a => ({
      ...(a as unknown as Article),
      blogger_name: (a.blogger as { name?: string } | null)?.name ?? "",
    }));

    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">首页概览</h1>
        <StatsCards initialStats={stats} />
        <RecentFeed initialArticles={articles} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">首页概览</h1>
      <StatsCards initialStats={stats} />
      <RecentFeed initialArticles={[]} />
    </div>
  );
}
