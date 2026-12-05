"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  Mail,
  Lock,
  Gift,
  Heart,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import { validateRegistrationInput } from "@/lib/utils";

export default function ParticipantForm({ registrationOpen = true, assignmentsGenerated = false }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    wishlist: "",
    giftPreferences: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const progress = useMemo(() => {
    const checks = [
      form.name.trim().length >= 2,
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()),
      form.password.length >= 8,
      form.confirmPassword.length >= 8 && form.confirmPassword === form.password,
      form.wishlist.trim().length >= 2,
    ];
    const completed = checks.filter(Boolean).length;
    return Math.round((completed / checks.length) * 100);
  }, [form]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    setServerError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setSuccessMsg("");

    const validation = validateRegistrationInput(form);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setFieldErrors(data.errors);
        setServerError(data.error || "Unable to complete registration. Please try again.");
        return;
      }

      setSuccessMsg(data.message || "Welcome to Secret Santa 2026! Redirecting to your dashboard...");
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 900);
    } catch {
      setServerError("Network error while registering. Please check your connection and retry.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!registrationOpen || assignmentsGenerated) {
    return (
      <div className="glass-festive rounded-3xl p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-crimson-600/30 border border-crimson-400/40 flex items-center justify-center text-crimson-200">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-display font-bold text-snow">Registration Is Currently Closed</h2>
        <p className="text-pine-200 max-w-md mx-auto text-sm leading-relaxed">
          {assignmentsGenerated
            ? "Secret Santa 2026 assignments have already been generated! Already registered? Sign in to reveal your match."
            : "The organizer has closed new registrations for Secret Santa 2026. If you already registered, you can log in below."}
        </p>
        <div className="pt-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-crimson-600 to-crimson-500 text-white font-semibold shadow-crimson"
          >
            Go to Participant Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="glass-festive rounded-3xl p-6 sm:p-8 space-y-6">
      {/* Progress indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-gold-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Registration Progress
          </span>
          <span className="text-pine-100 tabular-nums">{progress}% Complete</span>
        </div>
        <div className="h-2 rounded-full bg-pine-950/80 overflow-hidden border border-white/10">
          <div
            className="h-full bg-gradient-to-r from-crimson-500 via-gold-400 to-pine-400 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {serverError && (
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-crimson-900/60 border border-crimson-400/40 text-crimson-100 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-crimson-300 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-pine-700/70 border border-pine-300/40 text-snow text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-gold-300 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Full Name */}
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-medium text-pine-100">
            Full Name <span className="text-crimson-400">*</span>
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-pine-300 absolute left-3.5 top-3.5" />
            <input
              id="name"
              type="text"
              value={form.name}
              onChange={handleChange("name")}
              placeholder="e.g. Alex Johnson"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow placeholder:text-pine-400 text-sm"
            />
          </div>
          {fieldErrors.name && <p className="text-xs text-crimson-300">{fieldErrors.name}</p>}
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-pine-100">
            Email Address <span className="text-crimson-400">*</span>
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-pine-300 absolute left-3.5 top-3.5" />
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={handleChange("email")}
              placeholder="alex@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow placeholder:text-pine-400 text-sm"
            />
          </div>
          {fieldErrors.email && <p className="text-xs text-crimson-300">{fieldErrors.email}</p>}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-medium text-pine-100">
            Password <span className="text-crimson-400">*</span>
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-pine-300 absolute left-3.5 top-3.5" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={handleChange("password")}
              placeholder="Minimum 8 characters"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow placeholder:text-pine-400 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-3 text-pine-300 hover:text-gold-300"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.password && <p className="text-xs text-crimson-300">{fieldErrors.password}</p>}
        </div>

        {/* Confirm Password */}
        <div className="space-y-1.5">
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-pine-100">
            Confirm Password <span className="text-crimson-400">*</span>
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-pine-300 absolute left-3.5 top-3.5" />
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              value={form.confirmPassword}
              onChange={handleChange("confirmPassword")}
              placeholder="Re-enter password"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow placeholder:text-pine-400 text-sm"
            />
          </div>
          {fieldErrors.confirmPassword && (
            <p className="text-xs text-crimson-300">{fieldErrors.confirmPassword}</p>
          )}
        </div>
      </div>

      {/* Wishlist */}
      <div className="space-y-1.5">
        <label htmlFor="wishlist" className="block text-sm font-medium text-pine-100">
          Gift Wishlist <span className="text-crimson-400">*</span>
        </label>
        <p className="text-xs text-pine-300">
          List 3–5 gift ideas (one per line or comma-separated) so your Secret Santa knows what you&apos;d love!
        </p>
        <div className="relative">
          <Gift className="w-4 h-4 text-gold-400 absolute left-3.5 top-3.5" />
          <textarea
            id="wishlist"
            rows={4}
            value={form.wishlist}
            onChange={handleChange("wishlist")}
            placeholder={"Watch\nPerfume\nCozy oversized hoodie\nSpecialty coffee beans"}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow placeholder:text-pine-400 text-sm"
          />
        </div>
        {fieldErrors.wishlist && <p className="text-xs text-crimson-300">{fieldErrors.wishlist}</p>}
      </div>

      {/* Additional Gift Preferences */}
      <div className="space-y-1.5">
        <label htmlFor="giftPreferences" className="block text-sm font-medium text-pine-100">
          Additional Gift Preferences <span className="text-pine-300 text-xs">(optional)</span>
        </label>
        <div className="relative">
          <Heart className="w-4 h-4 text-crimson-400 absolute left-3.5 top-3.5" />
          <textarea
            id="giftPreferences"
            rows={2}
            value={form.giftPreferences}
            onChange={handleChange("giftPreferences")}
            placeholder="Favorite colors, clothing size, allergies (e.g. no nuts), hobbies..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow placeholder:text-pine-400 text-sm"
          />
        </div>
        {fieldErrors.giftPreferences && (
          <p className="text-xs text-crimson-300">{fieldErrors.giftPreferences}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-crimson-600 via-crimson-500 to-crimson-600 hover:from-crimson-500 hover:to-crimson-500 text-white font-bold tracking-wide shadow-crimson border border-gold-400/35 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Creating Your Secret Santa Pass...</span>
          </>
        ) : (
          <>
            <Gift className="w-5 h-5 text-gold-300" />
            <span>Complete Registration</span>
          </>
        )}
      </button>

      <p className="text-center text-sm text-pine-200">
        Already joined Secret Santa 2026?{" "}
        <Link href="/login" className="text-gold-300 hover:text-gold-200 font-semibold underline underline-offset-4">
          Sign in here
        </Link>
      </p>
    </form>
  );
}
