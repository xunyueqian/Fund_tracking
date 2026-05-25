import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();

  const { count: totalBloggers } = await admin
    .from("bloggers")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { data: userBloggers } = await admin
    .from("bloggers")
    .select("id")
    .eq("user_id", user.id);
  const bloggerIds = (userBloggers ?? []).map(b => b.id);

  let totalAmount = 0;
  if (bloggerIds.length > 0) {
    const { data: positions } = await admin
      .from("positions")
      .select("amount")
      .in("blogger_id", bloggerIds);
    totalAmount = (positions ?? []).reduce((s, p) => s + Number(p.amount), 0);
  }

  const today = new Date().toISOString().slice(0, 10);
  let todayBloggers = 0;
  if (bloggerIds.length > 0) {
    const { count } = await admin
      .from("articles")
      .select("blogger_id", { count: "exact", head: true })
      .eq("published_at", today)
      .in("blogger_id", bloggerIds);
    todayBloggers = count ?? 0;
  }

  return NextResponse.json({
    total_blogger_count: totalBloggers ?? 0,
    total_amount: totalAmount,
    today_blogger_count: todayBloggers,
  });
}
