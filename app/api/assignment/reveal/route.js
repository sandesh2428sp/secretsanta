import { NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: settings } = await supabase
    .from("app_settings")
    .select("assignments_generated")
    .eq("id", 1)
    .maybeSingle();

  if (!settings?.assignments_generated) {
    return NextResponse.json(
      { error: "Secret Santa assignments have not been generated yet." },
      { status: 409 }
    );
  }

  const { data: rows, error } = await supabase.rpc("reveal_my_assignment");
  if (error) {
    return NextResponse.json({ error: error.message || "Failed to retrieve assignment." }, { status: 500 });
  }

  const assignment = Array.isArray(rows) ? rows[0] : rows;
  if (!assignment) {
    return NextResponse.json(
      { error: "No assignment found for your account. Please contact the event organizer." },
      { status: 404 }
    );
  }

  return NextResponse.json({ assignment });
}
