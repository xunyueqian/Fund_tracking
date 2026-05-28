import { createServerSupabaseClient } from "@/lib/supabase/server";
import { CompareClient } from "./client";

export default async function ComparePage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: bloggers } = await supabase.from("bloggers").select("*").eq("user_id", user.id);
  return <CompareClient initialBloggers={bloggers ?? []} />;
}
