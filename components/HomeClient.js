"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Gift,
  Sparkles,
  Users,
  CheckCircle2,
  UserPlus,
  Wand2,
  PartyPopper,
  ShieldCheck,
} from "lucide-react";
import { ChristmasTreeSvg, CountdownTimer, GiftBoxSvg } from "@/components/ChristmasDecor";

export default function HomeClient({ stats, isAuthenticated }) {
  const steps = [
    {
      num: "01",
      title: "Register & Add Wishlist",
      desc: "Create your Secret Santa 2026 pass with your gift ideas and preferences before registration closes.",
      icon: UserPlus,
    },
    {
      num: "02",
      title: "Secure Secret Matching",
      desc: "Our atomic PostgreSQL derangement engine pairs everyone fairly — nobody ever gets themselves.",
      icon: ShieldCheck,
    },
    {
      num: "03",
      title: "Spin the Holiday Wheel",
      desc: "Head to Find Your Santa, spin the glowing wheel, and unveil your recipient's wishlist in style.",
      icon: Wand2,
    },
    {
      num: "04",
      title: "Keep It Secret & Gift!",
      desc: "Shop thoughtfully from their wishlist, keep your identity under wraps, and celebrate together!",
      icon: PartyPopper,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-20">
      {/* HERO SECTION */}
      <section className="relative rounded-[2rem] glass-festive p-6 sm:p-12 lg:p-14 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-crimson-600/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-gold-400/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-crimson-700/60 border border-gold-400/35 text-gold-200 text-xs font-bold uppercase tracking-[0.2em]"
            >
              <Sparkles className="w-3.5 h-3.5 text-gold-300" />
              <span>North Pole Official Exchange</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold tracking-tight text-gold-gradient leading-[1.05]"
            >
              SECRET SANTA 2026
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14 }}
              className="text-xl sm:text-2xl text-snow/90 font-medium"
            >
              The magic of giving starts here!
            </motion.p>

            {/* Primary CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2"
            >
              <Link
                href={isAuthenticated ? "/dashboard" : "/register"}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-crimson-600 via-crimson-500 to-crimson-600 hover:from-crimson-500 hover:to-crimson-500 text-white font-bold tracking-wide shadow-crimson border border-gold-400/40 flex items-center justify-center gap-2.5 transition-all hover:scale-[1.02]"
              >
                <Gift className="w-5 h-5 text-gold-300" />
                <span>JOIN SECRET SANTA</span>
              </Link>

              <Link
                href={isAuthenticated ? "/find-santa" : "/login?next=/find-santa"}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gold-400 hover:bg-gold-300 text-pine-950 font-bold tracking-wide shadow-gold border border-gold-200 flex items-center justify-center gap-2.5 transition-all hover:scale-[1.02]"
              >
                <Sparkles className="w-5 h-5 text-crimson-700" />
                <span>FIND YOUR SANTA</span>
              </Link>
            </motion.div>

            {/* Live Event Stats */}
            <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-xl mx-auto lg:mx-0">
              <div className="rounded-2xl bg-pine-950/65 border border-white/10 p-3.5 text-center lg:text-left">
                <div className="flex items-center justify-center lg:justify-start gap-1.5 text-xs text-pine-200 font-medium">
                  <Users className="w-3.5 h-3.5 text-gold-300" />
                  <span>Participants</span>
                </div>
                <p className="mt-1 text-2xl font-display font-bold text-snow tabular-nums">
                  {stats.participant_count}
                </p>
              </div>

              <div className="rounded-2xl bg-pine-950/65 border border-white/10 p-3.5 text-center lg:text-left">
                <div className="flex items-center justify-center lg:justify-start gap-1.5 text-xs text-pine-200 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-pine-300" />
                  <span>Assignments</span>
                </div>
                <p className="mt-1 text-2xl font-display font-bold text-snow tabular-nums">
                  {stats.assignments_count}
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-2xl bg-pine-950/65 border border-white/10 p-3.5 text-center lg:text-left">
                <div className="text-xs text-pine-200 font-medium">Registration</div>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      stats.registration_open ? "bg-pine-400 animate-pulse" : "bg-crimson-400"
                    }`}
                  />
                  <span className={stats.registration_open ? "text-pine-200" : "text-crimson-200"}>
                    {stats.registration_open ? "Open Now" : "Closed"}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Festive Illustration Cluster */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center gap-6">
            <div className="relative flex items-end justify-center">
              <GiftBoxSvg className="w-24 h-24 -mr-4 mb-2 hidden sm:block" color="#146443" ribbon="#facc15" />
              <ChristmasTreeSvg className="w-52 h-64 sm:w-60 sm:h-72 drop-shadow-[0_20px_35px_rgba(0,0,0,0.6)]" />
              <GiftBoxSvg className="w-24 h-24 -ml-5 mb-1" color="#dc2626" ribbon="#fef08a" />
            </div>
            <CountdownTimer />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-300">
            Simple &amp; Magical
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-snow">
            How Secret Santa Works
          </h2>
          <p className="text-pine-200 text-sm sm:text-base">
            Four effortless steps from signing up to unwrapping the holiday surprise.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="glass-festive rounded-2xl p-6 space-y-4 hover:border-gold-400/45 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-crimson-600/35 border border-gold-400/30 flex items-center justify-center text-gold-300">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-display font-bold text-2xl text-gold-400/45">
                    {step.num}
                  </span>
                </div>
                <h3 className="text-lg font-display font-bold text-snow">{step.title}</h3>
                <p className="text-sm text-pine-200 leading-relaxed">{step.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
