"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Gift,
  LayoutDashboard,
  Sparkles,
  ShieldCheck,
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
} from "lucide-react";
import { createClient, isSupabaseClientConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function Navbar({ user, participantName, isAdmin }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      if (isSupabaseClientConfigured()) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const navLinks = [
    { href: "/", label: "Home", icon: Gift },
    ...(user
      ? [
          { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
          { href: "/find-santa", label: "Find Santa", icon: Sparkles },
        ]
      : []),
    ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-gold-400/15 bg-pine-950/75 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-crimson-600 to-crimson-700 border border-gold-400/40 flex items-center justify-center shadow-crimson group-hover:scale-105 transition-transform">
            <Gift className="w-5 h-5 text-gold-300" />
          </div>
          <div>
            <span className="font-display font-bold text-lg tracking-wide text-snow block leading-none">
              SECRET SANTA
            </span>
            <span className="text-[10px] tracking-[0.25em] text-gold-300 font-semibold">
              2026 EDITION
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all",
                  active
                    ? "bg-crimson-600/90 text-white shadow-crimson border border-gold-400/30"
                    : "text-pine-100 hover:text-gold-300 hover:bg-white/5"
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Auth Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <>
              <div className="text-right mr-1">
                <p className="text-xs text-pine-200 leading-tight">Signed in as</p>
                <p className="text-sm font-semibold text-gold-300 leading-tight max-w-[160px] truncate">
                  {participantName || user.email}
                </p>
              </div>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/10 hover:bg-crimson-700/80 border border-white/15 text-snow transition-all disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                <span>{loggingOut ? "Signing out..." : "Logout"}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-pine-100 hover:text-gold-300 hover:bg-white/5 transition-all"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-crimson-600 to-crimson-500 hover:from-crimson-500 hover:to-crimson-600 text-white shadow-crimson border border-gold-400/30 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>Join Now</span>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-xl bg-white/10 border border-white/15 text-snow"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gold-400/15 bg-pine-950/95 backdrop-blur-xl px-4 py-4 space-y-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium",
                  active
                    ? "bg-crimson-600 text-white"
                    : "text-pine-100 hover:bg-white/5"
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-2 border-t border-white/10 space-y-2">
            {user ? (
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 text-snow text-sm font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>{loggingOut ? "Signing out..." : "Logout"}</span>
              </button>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 text-snow text-sm font-medium"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-crimson-600 text-white text-sm font-semibold"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Join Secret Santa</span>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
