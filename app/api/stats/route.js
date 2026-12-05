import { NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      event_name: "SECRET SANTA 2026",
      registration_open: true,
      assignments_generated: false,
      participant_count: 0,
      assignments_count: 0,
      revealed_count: 0,
    });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.rpc("get_public_event_stats");

    if (error) {
      return NextResponse.json(
        {
          configured: true,
          event_name: "SECRET SANTA 2026",
          registration_open: true,
          assignments_generated: false,
          participant_count: 0,
          assignments_count: 0,
          revealed_count: 0,
          warning: error.message,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ configured: true, ...data });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load stats" }, { status: 500 });
  }
}
