import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { isServiceRoleConfigured } from "@/lib/supabase/admin";

export async function DELETE(_request, { params }) {
  const guard = await requireAdminUser();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Participant ID is required." }, { status: 400 });
  }

  if (id === guard.user.id) {
    return NextResponse.json(
      { error: "You cannot delete your own active admin account from here." },
      { status: 400 }
    );
  }

  const { adminClient } = guard;

  // Guard against corrupting live assignments
  const { data: settings } = await adminClient
    .from("app_settings")
    .select("assignments_generated")
    .eq("id", 1)
    .maybeSingle();

  if (settings?.assignments_generated) {
    return NextResponse.json(
      {
        error:
          "Cannot delete a participant after assignments have been generated. Reset assignments first.",
      },
      { status: 409 }
    );
  }

  const { error: deleteParticipantErr } = await adminClient
    .from("participants")
    .delete()
    .eq("id", id);

  if (deleteParticipantErr) {
    return NextResponse.json(
      { error: deleteParticipantErr.message || "Failed to delete participant." },
      { status: 500 }
    );
  }

  if (isServiceRoleConfigured()) {
    await adminClient.auth.admin.deleteUser(id).catch(() => {});
  }

  return NextResponse.json({ message: "Participant registration removed." });
}
