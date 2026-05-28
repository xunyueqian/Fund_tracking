import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PositionsClient } from "./client";

export default async function PositionsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: bloggers } = await supabase.from("bloggers").select("*").eq("user_id", user.id);
  return <PositionsClient initialBloggers={bloggers ?? []} />;
}
