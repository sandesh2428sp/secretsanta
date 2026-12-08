import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";

export async function POST(request) {
  const guard = await requireAdminUser();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const rawPinned = Array.isArray(body?.pinnedPairs) ? body.pinnedPairs : [];
  const pinnedPairs = [];
  const seenGivers = new Set();
  const seenReceivers = new Set();

  for (const pair of rawPinned) {
    const giverId = typeof pair?.giver_id === "string" ? pair.giver_id.trim() : "";
    const receiverId = typeof pair?.receiver_id === "string" ? pair.receiver_id.trim() : "";
    if (!giverId || !receiverId) {
      return NextResponse.json(
        { error: "Each pinned pair must include a giver and a receiver." },
        { status: 400 }
      );
    }
    if (giverId === receiverId) {
      return NextResponse.json(
        { error: "A participant cannot be assigned as their own Secret Santa." },
        { status: 400 }
      );
    }
    if (seenGivers.has(giverId) || seenReceivers.has(receiverId)) {
      return NextResponse.json(
        { error: "Duplicate giver or receiver in pinned pairs." },
        { status: 400 }
      );
    }
    seenGivers.add(giverId);
    seenReceivers.add(receiverId);
    pinnedPairs.push({ giver_id: giverId, receiver_id: receiverId });
  }

  const { supabase } = guard;

  // Call the atomic PostgreSQL derangement function using the authenticated admin JWT
  // so auth.uid() & is_admin(auth.uid()) are verified directly inside PostgreSQL too.
  const { data, error } = await supabase.rpc("generate_secret_santa_assignments", {
    p_pinned: pinnedPairs,
  });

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
