import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import AdminDashboardClient from "@/components/AdminDashboardClient";
import { getCurrentSessionContext } from "@/lib/auth";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getCurrentSessionContext();

  if (!session.configured) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="glass-festive rounded-3xl p-8 space-y-3">
          <h1 className="text-2xl font-display font-bold text-gold-300">
            Supabase Configuration Required
          </h1>
          <p className="text-sm text-pine-100">
            Configure your Supabase environment variables in <code className="px-1.5 py-0.5 rounded bg-black/30">.env.local</code> first.
          </p>
        </div>
      </div>
    );
  }

  if (!session.user) {
    redirect("/login?next=/admin");
  }

  // Strict server-side role authorization check
  if (!session.isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="glass-crimson rounded-3xl p-8 sm:p-10 space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-crimson-600/40 border border-crimson-300/40 flex items-center justify-center text-crimson-200">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-snow">
            403 — Admin Access Required
          </h1>
          <p className="text-sm text-crimson-100/90 leading-relaxed">
            Your account does not have organizer permissions. Only users assigned the{" "}
            <code className="px-1.5 py-0.5 rounded bg-black/30">admin</code> role in{" "}
            <code className="px-1.5 py-0.5 rounded bg-black/30">user_roles</code> can access this console.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-snow text-sm font-semibold"
            >
              Return to My Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const db = isServiceRoleConfigured()
    ? createAdminClient()
    : await createServerSupabaseClient();

  const [{ data: settings }, { data: participants }, { data: assignments }] = await Promise.all([
    db.from("app_settings").select("*").eq("id", 1).maybeSingle(),
    db
      .from("participants")
      .select("id, name, email, wishlist, gift_preferences, created_at, updated_at")
      .order("created_at", { ascending: true }),
    db
      .from("assignments")
      .select("id, giver_id, receiver_id, assigned_at, revealed_at")
      .order("assigned_at", { ascending: true }),
  ]);

  const byId = new Map((participants || []).map((p) => [p.id, p]));
  const enrichedAssignments = (assignments || []).map((a) => ({
    ...a,
    giver: byId.get(a.giver_id) || null,
    receiver: byId.get(a.receiver_id) || null,
  }));

  const totalParticipants = (participants || []).length;
  const assignmentsCount = (assignments || []).length;
  const revealedCount = (assignments || []).filter((a) => Boolean(a.revealed_at)).length;

  return (
    <AdminDashboardClient
      initialData={{
        settings: settings || { registration_open: true, assignments_generated: false },
        participants: participants || [],
        assignments: enrichedAssignments,
        stats: {
          totalParticipants,
          registrationsCompleted: totalParticipants,
          assignmentsGenerated: Boolean(settings?.assignments_generated),
          assignmentsCount,
          revealedCount,
          pendingCount: Math.max(0, assignmentsCount - revealedCount),
        },
      }}
    />
  );
}
