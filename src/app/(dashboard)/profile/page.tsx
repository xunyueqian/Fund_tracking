import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ProfileClient } from "./client";

export default async function ProfilePage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return <ProfileClient initialUser={user} />;
}
