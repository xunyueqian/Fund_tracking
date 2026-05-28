import { createServerSupabaseClient } from "@/lib/supabase/server";
import { OpinionsClient } from "./client";
import type { Article } from "@/lib/types";

export default async function OpinionsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: bloggers } = await supabase.from("bloggers").select("*").eq("user_id", user.id);
  const ids = (bloggers ?? []).map(b => b.id);

  let articles: (Article & { blogger_name: string })[] = [];
  if (ids.length) {
    const { data: aa } = await supabase.from("articles").select("*, blogger:blogger_id(name)").in("blogger_id", ids).order("created_at", { ascending: false }).limit(50);
    articles = (aa ?? []).map(a => ({ ...(a as unknown as Article), blogger_name: (a.blogger as {name?:string}|null)?.name ?? "" }));
  }
  return <OpinionsClient initialBloggers={bloggers ?? []} initialArticles={articles} />;
}
