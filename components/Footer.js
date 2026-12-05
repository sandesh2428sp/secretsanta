import Link from "next/link";
import { Gift, ShieldCheck, Sparkles } from "lucide-react";

export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-gold-400/15 bg-pine-950/80 backdrop-blur-lg mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-pine-200">
        <div className="flex items-center gap-2">
          <Gift className="w-4 h-4 text-gold-400" />
          <span className="font-display font-semibold text-snow">SECRET SANTA 2026</span>
          <span className="text-pine-400">•</span>
          <span>Spreading joy, one secret gift at a time.</span>
        </div>

        <div className="flex items-center gap-5 text-xs sm:text-sm">
          <Link href="/register" className="hover:text-gold-300 transition-colors">
            Join Exchange
          </Link>
          <Link href="/find-santa" className="inline-flex items-center gap-1 hover:text-gold-300 transition-colors">
            <Sparkles className="w-3.5 h-3.5 text-gold-400" />
            Spin Wheel
          </Link>
          <Link href="/dashboard" className="hover:text-gold-300 transition-colors">
            Dashboard
          </Link>
          <span className="inline-flex items-center gap-1 text-pine-300">
            <ShieldCheck className="w-3.5 h-3.5 text-pine-400" />
            RLS Secured
          </span>
        </div>
      </div>
    </footer>
  );
}
