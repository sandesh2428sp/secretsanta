import { NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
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

  const { data: rows, error } = await supabase.rpc("get_my_assignment");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const assignment = Array.isArray(rows) ? rows[0] : rows;
  if (!assignment) {
    return NextResponse.json({ ready: false, assignment: null });
  }

  // Only expose recipient details once the user has revealed, or return ready metadata
  return NextResponse.json({
    ready: true,
    revealed: Boolean(assignment.revealed_at),
    assignment: assignment.revealed_at ? assignment : null,
  });
}
