import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";

export async function POST(request) {
  const guard = await requireAdminUser();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  if (body.confirmText !== "RESET ASSIGNMENTS") {
    return NextResponse.json(
      { error: 'Strong confirmation required: type "RESET ASSIGNMENTS" to proceed.' },
      { status: 400 }
    );
  }

  const { supabase } = guard;
  const { data, error } = await supabase.rpc("reset_secret_santa_assignments");

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to reset assignments." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    message: "All Secret Santa assignments have been cleared.",
    result: data,
  });
}
