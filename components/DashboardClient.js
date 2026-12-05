"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Gift,
  Sparkles,
  CheckCircle2,
  Clock,
  Edit3,
  Save,
  X,
  LogOut,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Lock,
} from "lucide-react";
import { createClient, isSupabaseClientConfigured } from "@/lib/supabase/client";
import { parseWishlistItems } from "@/lib/utils";
import GiftCard from "@/components/GiftCard";

export default function DashboardClient({
  initialParticipant,
  userEmail,
  isAdmin,
  settings,
  assignmentStatus,
}) {
  const router = useRouter();
  const [participant, setParticipant] = useState(initialParticipant);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialParticipant?.name || "");
  const [wishlist, setWishlist] = useState(initialParticipant?.wishlist || "");
  const [giftPreferences, setGiftPreferences] = useState(
    initialParticipant?.gift_preferences || ""
  );
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const canEditWishlist =
    Boolean(settings?.registration_open) && !Boolean(settings?.assignments_generated);
  const wishlistItems = parseWishlistItems(participant?.wishlist || "");

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    setSaving(true);

    try {
      const res = await fetch("/api/participant/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          wishlist,
          giftPreferences,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to save wishlist." });
        return;
      }

      setParticipant(data.participant);
      setEditing(false);
      setFeedback({ type: "success", text: data.message || "Wishlist updated!" });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error while saving changes." });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      if (isSupabaseClientConfigured()) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header Banner */}
      <div className="glass-festive rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pine-700/60 border border-gold-400/30 text-gold-300 text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Participant Dashboard</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-snow">
            Welcome, <span className="text-gold-gradient">{participant?.name || userEmail}</span>!
          </h1>
          <p className="text-sm text-pine-200">{participant?.email || userEmail}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-pine-950 font-bold text-sm transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Dashboard</span>
            </Link>
          )}
          <Link
            href="/find-santa"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-crimson-600 to-crimson-500 text-white font-semibold text-sm shadow-crimson border border-gold-400/35"
          >
            <Sparkles className="w-4 h-4 text-gold-300" />
            <span>Find Your Santa</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-snow text-sm font-medium transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{loggingOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      </div>

      {/* Status Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Registration Status */}
        <div className="glass-festive rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold text-snow">Registration Status</h2>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pine-600/50 border border-pine-300/35 text-pine-100 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
              {participant ? "Confirmed" : "Account Active"}
            </span>
          </div>
          <p className="text-sm text-pine-200 leading-relaxed">
            {settings?.registration_open && !settings?.assignments_generated
              ? "Registration is currently open. You can still update your wishlist or gift preferences below before the organizer closes registration."
              : "Registration is now closed and participant lists are locked for Secret Santa 2026."}
          </p>
        </div>

        {/* Assignment Status */}
        <div className="glass-festive rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold text-snow">Secret Santa Assignment</h2>
            {settings?.assignments_generated && assignmentStatus?.hasAssignment ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-crimson-600/60 border border-gold-400/35 text-gold-200 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                {assignmentStatus.revealed ? "Revealed" : "Ready to Spin!"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-pine-100 text-xs font-bold">
                <Clock className="w-3.5 h-3.5 text-gold-300" />
                Waiting
              </span>
            )}
          </div>

          {settings?.assignments_generated && assignmentStatus?.hasAssignment ? (
            <div className="space-y-3">
              <p className="text-sm text-pine-100">
                {assignmentStatus.revealed
                  ? `You have already unwrapped your match (${assignmentStatus.assignment?.receiver_name})! You can revisit the wheel anytime.`
                  : "Assignments are ready! Head over to the spinning wheel to discover who you got!"}
              </p>
              <Link
                href="/find-santa"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-pine-950 font-bold text-sm transition-colors"
              >
                <Sparkles className="w-4 h-4 text-crimson-700" />
                <span>{assignmentStatus.revealed ? "Open Spinning Wheel" : "Find Your Santa"}</span>
              </Link>
            </div>
          ) : (
            <div className="rounded-xl bg-pine-950/65 border border-gold-400/20 p-4 flex items-center gap-3">
              <Gift className="w-6 h-6 text-gold-300 shrink-0" />
              <p className="text-base font-display font-semibold text-gold-200">
                Your Christmas surprise is waiting!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Revealed Assignment Preview (if already spun) */}
      {assignmentStatus?.revealed && assignmentStatus?.assignment && (
        <GiftCard
          recipientName={assignmentStatus.assignment.receiver_name}
          wishlist={assignmentStatus.assignment.receiver_wishlist}
          giftPreferences={assignmentStatus.assignment.receiver_gift_preferences}
        />
      )}

      {/* Personal Wishlist & Profile Editor */}
      <div className="glass-festive rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-display font-bold text-snow flex items-center gap-2">
              <Gift className="w-5 h-5 text-gold-300" />
              <span>Your Gift Wishlist</span>
            </h2>
            <p className="text-xs sm:text-sm text-pine-200 mt-1">
              Your Secret Santa will see these gift ideas when they spin the wheel.
            </p>
          </div>

          {canEditWishlist ? (
            !editing && (
              <button
                type="button"
                onClick={() => {
                  setFeedback({ type: "", text: "" });
                  setEditing(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-gold-400/30 text-gold-200 text-sm font-semibold transition-colors"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Wishlist</span>
              </button>
            )
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-pine-300">
              <Lock className="w-3.5 h-3.5" />
              <span>Editing locked after registration closes</span>
            </span>
          )}
        </div>

        {feedback.text && (
          <div
            className={`flex items-center gap-2.5 p-3.5 rounded-xl text-sm border ${
              feedback.type === "error"
                ? "bg-crimson-900/60 border-crimson-400/40 text-crimson-100"
                : "bg-pine-700/60 border-pine-300/40 text-snow"
            }`}
          >
            {feedback.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-crimson-300" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-gold-300" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="edit-name" className="block text-sm font-medium text-pine-100">
                Full Name
              </label>
              <input
                id="edit-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-wishlist" className="block text-sm font-medium text-pine-100">
                Gift Wishlist
              </label>
              <textarea
                id="edit-wishlist"
                rows={4}
                required
                value={wishlist}
                onChange={(e) => setWishlist(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-prefs" className="block text-sm font-medium text-pine-100">
                Additional Gift Preferences
              </label>
              <textarea
                id="edit-prefs"
                rows={2}
                value={giftPreferences}
                onChange={(e) => setGiftPreferences(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-crimson-600 hover:bg-crimson-500 text-white font-semibold text-sm shadow-crimson disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-gold-300" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setName(participant?.name || "");
                  setWishlist(participant?.wishlist || "");
                  setGiftPreferences(participant?.gift_preferences || "");
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-snow text-sm"
              >
                <X className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-2xl bg-pine-950/65 border border-white/10 p-5 space-y-4">
            {wishlistItems.length > 0 ? (
              <ul className="space-y-2">
                {wishlistItems.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-snow/95 text-sm sm:text-base">
                    <span className="mt-2 w-2 h-2 rounded-full bg-gold-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-pine-300 italic">No wishlist items added yet.</p>
            )}

            {participant?.gift_preferences && (
              <div className="pt-3 border-t border-white/10">
                <p className="text-xs font-semibold uppercase tracking-wider text-pine-300 mb-1">
                  Additional Preferences
                </p>
                <p className="text-sm text-pine-100">{participant.gift_preferences}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
