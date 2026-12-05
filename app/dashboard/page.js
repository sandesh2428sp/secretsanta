import { redirect } from "next/navigation";
import DashboardClient from "@/components/DashboardClient";
import { getCurrentSessionContext } from "@/lib/auth";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getCurrentSessionContext();

  if (!session.configured) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="glass-festive rounded-3xl p-8 space-y-3">
          <h1 className="text-2xl font-display font-bold text-gold-300">
            Supabase Configuration Required
          </h1>
          <p className="text-sm text-pine-100">
            Add your Supabase credentials in <code className="px-1.5 py-0.5 rounded bg-black/30">.env.local</code> and run <code className="px-1.5 py-0.5 rounded bg-black/30">supabase/setup.sql</code> to enable the dashboard.
          </p>
        </div>
      </div>
    );
  }

  if (!session.user) {
    redirect("/login?next=/dashboard");
  }

  const supabase = await createServerSupabaseClient();

  const [{ data: settings }, { data: assignmentRows }] = await Promise.all([
    supabase
      .from("app_settings")
      .select("registration_open, assignments_generated, event_name")
      .eq("id", 1)
      .maybeSingle(),
    supabase.rpc("get_my_assignment"),
  ]);

  const assignmentRow = Array.isArray(assignmentRows) ? assignmentRows[0] : assignmentRows;

  return (
    <DashboardClient
      initialParticipant={session.participant}
      userEmail={session.user.email}
      isAdmin={session.isAdmin}
      settings={settings || { registration_open: true, assignments_generated: false }}
      assignmentStatus={{
        hasAssignment: Boolean(assignmentRow),
        revealed: Boolean(assignmentRow?.revealed_at),
        assignment: assignmentRow?.revealed_at ? assignmentRow : null,
      }}
    />
  );
}
