import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { escapeCsvField } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdminUser();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { adminClient } = guard;

  const [{ data: participants, error: pErr }, { data: assignments }] = await Promise.all([
    adminClient
      .from("participants")
      .select("id, name, email, wishlist, gift_preferences, created_at")
      .order("created_at", { ascending: true }),
    adminClient
      .from("assignments")
      .select("giver_id, receiver_id, assigned_at, revealed_at"),
  ]);

  if (pErr) {
    return NextResponse.json({ error: pErr.message }, { status: 500 });
  }

  const byId = new Map((participants || []).map((p) => [p.id, p]));
  const assignmentByGiver = new Map((assignments || []).map((a) => [a.giver_id, a]));

  const headers = [
    "Participant ID",
    "Name",
    "Email",
    "Wishlist",
    "Gift Preferences",
    "Registered At",
    "Assigned Recipient",
    "Recipient Email",
    "Revealed At",
  ];

  const rows = (participants || []).map((p) => {
    const assignment = assignmentByGiver.get(p.id);
    const receiver = assignment ? byId.get(assignment.receiver_id) : null;
    return [
      p.id,
      p.name,
      p.email,
      p.wishlist,
      p.gift_preferences || "",
      p.created_at,
      receiver?.name || "Not Assigned",
      receiver?.email || "",
      assignment?.revealed_at || "Pending",
    ]
      .map(escapeCsvField)
      .join(",");
  });

  const csvContent = [headers.map(escapeCsvField).join(","), ...rows].join("\r\n");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="secret-santa-2026-participants.csv"',
      "Cache-Control": "no-store",
    },
  });
}
