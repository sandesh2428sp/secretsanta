"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, LogIn, Eye, EyeOff, AlertCircle, Loader2, Sparkles } from "lucide-react";
import { createClient, isSupabaseClientConfigured } from "@/lib/supabase/client";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isSupabaseClientConfigured()) {
      setError("Supabase credentials are not configured in .env.local yet.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        setError(signInError.message || "Invalid email or password.");
        return;
      }

      const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-crimson-700/50 border border-gold-400/35 text-gold-200 text-xs font-bold uppercase tracking-[0.2em]">
          <Sparkles className="w-3.5 h-3.5 text-gold-300" />
          <span>Welcome Back</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-gold-gradient">
          Sign In to Secret Santa
        </h1>
        <p className="text-sm text-pine-200">
          Access your dashboard, update your wishlist, or spin the wheel.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-festive rounded-3xl p-6 sm:p-8 space-y-5">
        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-crimson-900/60 border border-crimson-400/40 text-crimson-100 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 text-crimson-300 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-sm font-medium text-pine-100">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-pine-300 absolute left-3.5 top-3.5" />
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-pine-950/70 border border-white/15 focus:border-gold-400 focus:outline-none text-snow placeholder:text-pine-400 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="block text-sm font-medium text-pine-100">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-pine-300 absolute left-3.5 top-3.5" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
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
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-crimson-600 to-crimson-500 hover:from-crimson-500 hover:to-crimson-500 text-white font-bold shadow-crimson border border-gold-400/35 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Signing In...</span>
            </>
          ) : (
            <>
              <LogIn className="w-5 h-5 text-gold-300" />
              <span>Sign In</span>
            </>
          )}
        </button>

        <p className="text-center text-sm text-pine-200 pt-1">
          New to Secret Santa 2026?{" "}
          <Link href="/register" className="text-gold-300 hover:text-gold-200 font-semibold underline underline-offset-4">
            Register here
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-20 text-center text-pine-200">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
