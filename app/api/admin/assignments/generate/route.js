import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";

export async function POST() {
  const guard = await requireAdminUser();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { supabase } = guard;

  // Call the atomic PostgreSQL derangement function using the authenticated admin JWT
  // so auth.uid() & is_admin(auth.uid()) are verified directly inside PostgreSQL too.
  const { data, error } = await supabase.rpc("generate_secret_santa_assignments");

  if (error) {
    const status = error.message?.toLowerCase().includes("forbidden") ? 403 : 400;
    return NextResponse.json(
      { error: error.message || "Failed to generate Secret Santa assignments." },
      { status }
    );
  }

  return NextResponse.json({
    message: `Successfully generated ${data?.total_assigned ?? ""} Secret Santa assignments!`,
    result: data,
  });
}
