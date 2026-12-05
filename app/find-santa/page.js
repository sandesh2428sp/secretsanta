import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import SpinningWheel from "@/components/SpinningWheel";
import { getCurrentSessionContext } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function FindSantaPage() {
  const session = await getCurrentSessionContext();

  if (!session.configured) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="glass-festive rounded-3xl p-8 space-y-3">
          <h1 className="text-2xl font-display font-bold text-gold-300">
            Supabase Configuration Required
          </h1>
          <p className="text-sm text-pine-100">
            Configure your Supabase project credentials in <code className="px-1.5 py-0.5 rounded bg-black/30">.env.local</code> to unlock the Secret Santa spinning wheel.
          </p>
        </div>
      </div>
    );
  }

  if (!session.user) {
    redirect("/login?next=/find-santa");
  }

  const supabase = await createServerSupabaseClient();

  const [{ data: settings }, { data: wheelParticipants }, { data: assignmentRows }] =
    await Promise.all([
      supabase
        .from("app_settings")
        .select("assignments_generated, registration_open")
        .eq("id", 1)
        .maybeSingle(),
      supabase.rpc("get_wheel_participants"),
      supabase.rpc("get_my_assignment"),
    ]);

  const assignmentRow = Array.isArray(assignmentRows) ? assignmentRows[0] : assignmentRows;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 hover:text-gold-200 uppercase tracking-wider mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-gold-gradient flex items-center gap-3">
            <Sparkles className="w-7 h-7 sm:w-9 sm:h-9 text-gold-300" />
            <span>Find Your Santa</span>
          </h1>
          <p className="text-sm sm:text-base text-pine-200">
            Spin the festive wheel to reveal the lucky person you&apos;ll be gifting this Christmas!
          </p>
        </div>
      </div>

      <SpinningWheel
        participants={wheelParticipants || []}
        initialAssignment={assignmentRow?.revealed_at ? assignmentRow : null}
        assignmentsGenerated={Boolean(settings?.assignments_generated)}
      />
    </div>
  );
}
