import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import FeedClient from "./FeedClient";

export default async function FeedPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/feed");
  return <FeedClient />;
}
