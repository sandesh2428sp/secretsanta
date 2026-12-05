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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ data: participant }, { data: settings }, { data: myAssignmentRows }] = await Promise.all([
    supabase
      .from("participants")
      .select("id, name, email, wishlist, gift_preferences, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("app_settings")
      .select("registration_open, assignments_generated, event_name")
      .eq("id", 1)
      .maybeSingle(),
    supabase.rpc("get_my_assignment"),
  ]);

  const assignmentRow = Array.isArray(myAssignmentRows) ? myAssignmentRows[0] : myAssignmentRows;

  return NextResponse.json({
    participant,
    settings,
    assignmentStatus: {
      hasAssignment: Boolean(assignmentRow),
      revealed: Boolean(assignmentRow?.revealed_at),
      revealedAt: assignmentRow?.revealed_at || null,
      assignment: assignmentRow?.revealed_at ? assignmentRow : null,
    },
  });
}

export async function PATCH(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const name = (body.name || "").trim();
  const wishlist = (body.wishlist || "").trim();
  const giftPreferences = (body.giftPreferences ?? body.gift_preferences ?? "").trim();

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json(
      { error: "Full name must be between 2 and 100 characters." },
      { status: 400 }
    );
  }
  if (wishlist.length < 2 || wishlist.length > 2000) {
    return NextResponse.json(
      { error: "Wishlist must be between 2 and 2,000 characters." },
      { status: 400 }
    );
  }
  if (giftPreferences.length > 1000) {
    return NextResponse.json(
      { error: "Gift preferences must be under 1,000 characters." },
      { status: 400 }
    );
  }

  // Enforce registration open rule on server
  const { data: settings } = await supabase
    .from("app_settings")
    .select("registration_open, assignments_generated")
    .eq("id", 1)
    .maybeSingle();

  if (!settings?.registration_open || settings?.assignments_generated) {
    return NextResponse.json(
      { error: "Profile and wishlist edits are locked because registration has closed." },
      { status: 403 }
    );
  }

  const { data: updated, error: updateErr } = await supabase
    .from("participants")
    .update({
      name,
      wishlist,
      gift_preferences: giftPreferences,
    })
    .eq("id", user.id)
    .select("id, name, email, wishlist, gift_preferences, updated_at")
    .single();

  if (updateErr) {
    return NextResponse.json(
      { error: updateErr.message || "Could not update participant profile." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    participant: updated,
    message: "Your wishlist and profile have been updated!",
  });
}
