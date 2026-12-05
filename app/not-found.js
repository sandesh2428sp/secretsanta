import Link from "next/link";
import { Compass, Gift } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6">
      <div className="glass-festive rounded-3xl p-8 sm:p-12 space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-crimson-600/35 border border-gold-400/35 flex items-center justify-center text-gold-300">
          <Compass className="w-8 h-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-300">404 • Off the Sleigh Route</p>
        <h1 className="text-4xl sm:text-5xl font-display font-bold text-snow">
          Lost in the Snowstorm!
        </h1>
        <p className="text-pine-200 text-sm sm:text-base leading-relaxed">
          Rudolph checked the map twice, but this North Pole page doesn&apos;t exist. Let&apos;s get you back to the celebration!
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-crimson-600 to-crimson-500 text-white font-semibold shadow-crimson border border-gold-400/30"
          >
            <Gift className="w-4 h-4 text-gold-300" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
