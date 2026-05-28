import { createServerSupabaseClient } from "@/lib/supabase/server";
import { BloggersClient } from "./client";

export default async function BloggersPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: bloggers } = await supabase.from("bloggers").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
  return <BloggersClient initialBloggers={bloggers ?? []} />;
}
