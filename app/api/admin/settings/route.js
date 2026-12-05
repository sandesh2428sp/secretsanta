import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";

export async function PATCH(request) {
  const guard = await requireAdminUser();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const { adminClient } = guard;
  const { data: current } = await adminClient
    .from("app_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (!current) {
    return NextResponse.json({ error: "App settings record not found." }, { status: 404 });
  }

  if (typeof body.registration_open === "boolean") {
    if (body.registration_open === true && current.assignments_generated) {
      return NextResponse.json(
        {
          error:
            "Cannot reopen registrations after assignments have been generated. Reset assignments first.",
        },
        { status: 409 }
      );
    }
  }

  const updates = {};
  if (typeof body.registration_open === "boolean") {
    updates.registration_open = body.registration_open;
  }
  if (typeof body.event_name === "string" && body.event_name.trim().length >= 2) {
    updates.event_name = body.event_name.trim().slice(0, 120);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid settings fields provided." }, { status: 400 });
  }

  const { data: updated, error } = await adminClient
    .from("app_settings")
    .update(updates)
    .eq("id", 1)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    settings: updated,
    message:
      updates.registration_open === false
        ? "Registrations are now closed. You can now generate Secret Santa assignments."
        : updates.registration_open === true
        ? "Registrations have been reopened."
        : "Event settings updated.",
  });
}
