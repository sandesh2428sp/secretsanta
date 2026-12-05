import { redirect } from "next/navigation";
import { Gift, Sparkles } from "lucide-react";
import ParticipantForm from "@/components/ParticipantForm";
import { getCurrentSessionContext } from "@/lib/auth";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const session = await getCurrentSessionContext();
  if (session.user) {
    redirect("/dashboard");
  }

  let registrationOpen = true;
  let assignmentsGenerated = false;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase.rpc("get_public_event_stats");
      if (data) {
        registrationOpen = Boolean(data.registration_open);
        assignmentsGenerated = Boolean(data.assignments_generated);
      }
    } catch {
      // Ignore until schema is initialized
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-crimson-700/50 border border-gold-400/35 text-gold-200 text-xs font-bold uppercase tracking-[0.2em]">
          <Sparkles className="w-3.5 h-3.5 text-gold-300" />
          <span>Participant Registration</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-display font-bold text-gold-gradient">
          Join Secret Santa 2026
        </h1>
        <p className="text-pine-100 max-w-xl mx-auto text-sm sm:text-base">
          Fill out your details and gift wishlist below. You can update your wishlist anytime from your dashboard before registration closes!
        </p>
      </div>

      {!isSupabaseConfigured() && (
        <div className="glass-crimson rounded-2xl p-4 text-sm text-gold-200 flex items-center gap-3">
          <Gift className="w-5 h-5 shrink-0 text-gold-300" />
          <span>
            Supabase environment variables are not configured yet. Add{" "}
            <code className="px-1.5 py-0.5 rounded bg-black/30">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="px-1.5 py-0.5 rounded bg-black/30">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            to <code className="px-1.5 py-0.5 rounded bg-black/30">.env.local</code> to enable live registration.
          </span>
        </div>
      )}

      <ParticipantForm
        registrationOpen={registrationOpen}
        assignmentsGenerated={assignmentsGenerated}
      />
    </div>
  );
}
