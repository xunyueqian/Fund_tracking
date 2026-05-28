import { createServerSupabaseClient } from "@/lib/supabase/server";
import { StatsCards } from "@/components/home/stats-cards";
import { RecentFeed } from "@/components/home/recent-feed";
import type { HomeStats, Article } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { count: t } = await supabase.from("bloggers").select("*", { count: "exact", head: true }).eq("user_id", user.id);
  const { data: ub } = await supabase.from("bloggers").select("id").eq("user_id", user.id);
  const ids = (ub ?? []).map(b => b.id);
  let amt = 0, tdy = 0;
  if (ids.length) {
    const { data: pp } = await supabase.from("positions").select("amount").in("blogger_id", ids);
    amt = (pp ?? []).reduce((s, p) => s + Number(p.amount), 0);
    const d = new Date().toISOString().slice(0, 10);
    const { count: c } = await supabase.from("articles").select("id", { count: "exact", head: true }).eq("published_at", d).in("blogger_id", ids);
    tdy = c ?? 0;
  }
  const stats: HomeStats = { today_blogger_count: tdy, total_blogger_count: t ?? 0, total_amount: amt };

  let articles: (Article & { blogger_name: string })[] = [];
  if (ids.length) {
    const { data: aa } = await supabase.from("articles").select("*, blogger:blogger_id(name)").in("blogger_id", ids).order("created_at", { ascending: false }).limit(10);
    articles = (aa ?? []).map(a => ({ ...(a as unknown as Article), blogger_name: (a.blogger as {name?:string}|null)?.name ?? "" }));
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">首页概览</h1>
      <StatsCards initialStats={stats} />
      <RecentFeed initialArticles={articles} />
    </div>
  );
}
