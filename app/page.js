import HomeClient from "@/components/HomeClient";
import { getCurrentSessionContext } from "@/lib/auth";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getCurrentSessionContext();

  let stats = {
    event_name: "SECRET SANTA 2026",
    registration_open: true,
    assignments_generated: false,
    participant_count: 0,
    assignments_count: 0,
    revealed_count: 0,
  };

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase.rpc("get_public_event_stats");
      if (data) {
        stats = { ...stats, ...data };
      }
    } catch {
      // Fallback to default stats if database schema hasn't been executed yet
    }
  }

  return <HomeClient stats={stats} isAuthenticated={Boolean(session.user)} />;
}
