"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function DashboardStats({ stats }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.06 }}
            className={cn(
              "glass-festive rounded-2xl p-5 flex items-start justify-between gap-3 relative overflow-hidden",
              stat.accent === "crimson" && "border-crimson-400/30",
              stat.accent === "gold" && "border-gold-400/35"
            )}
          >
            <div>
              <p className="text-xs uppercase tracking-wider text-pine-200 font-semibold">
                {stat.label}
              </p>
              <p className="mt-2 text-3xl font-bold font-display text-snow tabular-nums">
                {stat.value}
              </p>
              {stat.sublabel && (
                <p className="mt-1 text-xs text-pine-200/90">{stat.sublabel}</p>
              )}
            </div>
            {Icon && (
              <div
                className={cn(
                  "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border",
                  stat.accent === "crimson"
                    ? "bg-crimson-600/30 border-crimson-400/30 text-crimson-200"
                    : stat.accent === "gold"
                    ? "bg-gold-500/20 border-gold-400/35 text-gold-300"
                    : "bg-pine-600/40 border-pine-300/25 text-pine-100"
                )}
              >
                <Icon className="w-5 h-5" />
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
