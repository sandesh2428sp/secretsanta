import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdminUser();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { adminClient } = guard;

  const [
    { data: settings, error: settingsErr },
    { data: participants, error: participantsErr },
    { data: assignments, error: assignmentsErr },
  ] = await Promise.all([
    adminClient.from("app_settings").select("*").eq("id", 1).maybeSingle(),
    adminClient
      .from("participants")
      .select("id, name, email, wishlist, gift_preferences, created_at, updated_at")
      .order("created_at", { ascending: true }),
    adminClient
      .from("assignments")
      .select("id, giver_id, receiver_id, assigned_at, revealed_at")
      .order("assigned_at", { ascending: true }),
  ]);

  if (settingsErr || participantsErr || assignmentsErr) {
    return NextResponse.json(
      {
        error:
          settingsErr?.message ||
          participantsErr?.message ||
          assignmentsErr?.message ||
          "Failed to load admin overview.",
      },
      { status: 500 }
    );
  }

  const participantMap = new Map((participants || []).map((p) => [p.id, p]));
  const enrichedAssignments = (assignments || []).map((a) => ({
    ...a,
    giver: participantMap.get(a.giver_id) || null,
    receiver: participantMap.get(a.receiver_id) || null,
  }));

  const totalParticipants = (participants || []).length;
  const assignmentsCount = (assignments || []).length;
  const revealedCount = (assignments || []).filter((a) => Boolean(a.revealed_at)).length;
  const pendingCount = Math.max(0, assignmentsCount - revealedCount);

  return NextResponse.json({
    settings,
    participants: participants || [],
    assignments: enrichedAssignments,
    stats: {
      totalParticipants,
      registrationsCompleted: totalParticipants,
      assignmentsGenerated: Boolean(settings?.assignments_generated),
      assignmentsCount,
      revealedCount,
      pendingCount,
    },
  });
}
