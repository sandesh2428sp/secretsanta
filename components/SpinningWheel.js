"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Volume2, VolumeX, Loader2, Lock, Gift } from "lucide-react";
import GiftCard from "@/components/GiftCard";
import { playFestiveFanfare, playWheelTick } from "@/lib/sound";

const SEGMENT_THEMES = [
  { fill: "#b91c1c", text: "#fdfbf7" }, // Christmas Red
  { fill: "#0d3e2b", text: "#fef08a" }, // Dark Pine
  { fill: "#ca8a04", text: "#041a12" }, // Festive Gold
  { fill: "#991b1b", text: "#fef08a" }, // Deep Crimson
  { fill: "#146443", text: "#fdfbf7" }, // Emerald Pine
  { fill: "#7f1d1d", text: "#fdfbf7" }, // Velvet Burgundy
];

function polarToCartesian(cx, cy, r, angleDegFromTop) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcWedge(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M",
    cx,
    cy,
    "L",
    start.x,
    start.y,
    "A",
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    "Z",
  ].join(" ");
}

function easeOutQuint(t) {
  return 1 - Math.pow(1 - t, 5);
}

export default function SpinningWheel({
  participants = [],
  initialAssignment = null,
  assignmentsGenerated = false,
}) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pointerKick, setPointerKick] = useState(false);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");
  const [revealedAssignment, setRevealedAssignment] = useState(
    initialAssignment?.revealed_at ? initialAssignment : null
  );

  const rotationRef = useRef(0);
  const animFrameRef = useRef(null);

  // Ensure wheel segments include everyone cleanly (fallback placeholder segments only if < 2)
  const segments = useMemo(() => {
    if (participants.length >= 2) return participants;
    return [
      { id: "p1", name: "Santa's Elf 1" },
      { id: "p2", name: "Santa's Elf 2" },
    ];
  }, [participants]);

  const segCount = segments.length;
  const segAngle = 360 / segCount;

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const triggerConfetti = () => {
    const colors = ["#dc2626", "#146443", "#facc15", "#fdfbf7"];
    confetti({
      particleCount: 110,
      spread: 85,
      origin: { y: 0.55 },
      colors,
    });
    setTimeout(() => {
      confetti({
        particleCount: 65,
        angle: 60,
        spread: 60,
        origin: { x: 0.1, y: 0.6 },
        colors,
      });
      confetti({
        particleCount: 65,
        angle: 120,
        spread: 60,
        origin: { x: 0.9, y: 0.6 },
        colors,
      });
    }, 260);
  };

  const handleSpin = async () => {
    if (spinning) return;
    setError("");
    setSpinning(true);

    try {
      // 1. Trigger secure backend request to retrieve/mark the predetermined assignment
      const res = await fetch("/api/assignment/reveal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();

      if (!res.ok || !data.assignment) {
        setError(data.error || "Assignments are not ready yet.");
        setSpinning(false);
        return;
      }

      const assignment = data.assignment;

      // 2. Locate the predetermined recipient's segment on the wheel
      let targetIndex = segments.findIndex(
        (p) => p.id === assignment.receiver_id || p.name === assignment.receiver_name
      );
      if (targetIndex === -1) {
        targetIndex = 0;
      }

      // 3. Calculate exact target rotation so targetIndex lands under the 12 o'clock pointer
      const centerDeg = (targetIndex + 0.5) * segAngle;
      const desiredMod = (360 - (centerDeg % 360)) % 360;
      const startRot = rotationRef.current;
      const currentMod = ((startRot % 360) + 360) % 360;
      const deltaMod = (desiredMod - currentMod + 360) % 360;
      const jitter = (Math.random() - 0.5) * (segAngle * 0.42);
      const extraSpins = 7 * 360;
      const finalRot = startRot + extraSpins + deltaMod + jitter;

      const durationMs = 5600;
      const startTime = performance.now();
      let lastSegmentBoundary = Math.floor(startRot / segAngle);

      const animateFrame = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = easeOutQuint(progress);
        const currentRot = startRot + (finalRot - startRot) * eased;

        rotationRef.current = currentRot;
        setRotation(currentRot);

        const currentBoundary = Math.floor(currentRot / segAngle);
        if (currentBoundary !== lastSegmentBoundary) {
          lastSegmentBoundary = currentBoundary;
          playWheelTick(muted);
          setPointerKick(true);
          setTimeout(() => setPointerKick(false), 75);
        }

        if (progress < 1) {
          animFrameRef.current = requestAnimationFrame(animateFrame);
        } else {
          setSpinning(false);
          setRevealedAssignment(assignment);
          playFestiveFanfare(muted);
          triggerConfetti();
        }
      };

      animFrameRef.current = requestAnimationFrame(animateFrame);
    } catch {
      setError("Could not connect to the Secret Santa server. Please try again.");
      setSpinning(false);
    }
  };

  // Light bulbs around the wheel rim
  const bulbs = useMemo(() => {
    return Array.from({ length: 24 }, (_, idx) => {
      const angle = (idx * 360) / 24;
      const pos = polarToCartesian(250, 250, 234, angle);
      return { idx, ...pos, isGold: idx % 2 === 0 };
    });
  }, []);

  if (!assignmentsGenerated) {
    return (
      <div className="glass-festive rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-crimson-600/30 border border-gold-400/30 flex items-center justify-center text-gold-300">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-display font-bold text-snow">
          Your Christmas Surprise Is Waiting!
        </h2>
        <p className="text-pine-100 leading-relaxed text-sm sm:text-base">
          The Secret Santa wheel unlocks as soon as the organizer closes registration and generates the official assignments. Check back soon!
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Wheel Column */}
      <div className="lg:col-span-7 flex flex-col items-center">
        <div className="relative w-full max-w-[490px] aspect-square flex items-center justify-center">
          {/* Outer festive glow */}
          <div className="absolute inset-6 rounded-full bg-gold-400/15 blur-3xl pointer-events-none" />

          {/* Animated Pointer at 12 o'clock */}
          <motion.div
            animate={{ rotate: pointerKick ? -16 : 0 }}
            transition={{ type: "spring", stiffness: 600, damping: 18 }}
            className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 origin-top drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
          >
            <svg width="48" height="58" viewBox="0 0 48 58" fill="none" aria-hidden="true">
              <path
                d="M24 56 L6 18 C3 10 10 2 24 2 C38 2 45 10 42 18 Z"
                fill="#facc15"
                stroke="#7f1d1d"
                strokeWidth="3"
              />
              <circle cx="24" cy="17" r="6" fill="#b91c1c" stroke="#fef08a" strokeWidth="2" />
            </svg>
          </motion.div>

          {/* Main SVG Wheel */}
          <svg
            viewBox="0 0 500 500"
            className="w-full h-full drop-shadow-[0_25px_45px_rgba(0,0,0,0.65)] select-none"
          >
            {/* Outer Wooden/Gold Rim */}
            <circle cx="250" cy="250" r="245" fill="#08291d" stroke="#facc15" strokeWidth="5" />
            <circle cx="250" cy="250" r="224" fill="#041a12" stroke="#ca8a04" strokeWidth="2" />

            {/* Marquee Bulbs */}
            {bulbs.map((b) => (
              <circle
                key={b.idx}
                cx={b.x}
                cy={b.y}
                r="4.2"
                fill={b.isGold ? "#fef08a" : "#f87171"}
                className={spinning ? "animate-pulse" : ""}
              />
            ))}

            {/* Rotating Wheel Group */}
            <g transform={`rotate(${rotation} 250 250)`}>
              {segments.map((participant, index) => {
                const startAngle = index * segAngle;
                const endAngle = (index + 1) * segAngle;
                const midAngle = startAngle + segAngle / 2;
                const theme = SEGMENT_THEMES[index % SEGMENT_THEMES.length];
                const pathData = describeArcWedge(250, 250, 218, startAngle, endAngle);

                const displayName =
                  participant.name.length > 13
                    ? `${participant.name.slice(0, 12)}…`
                    : participant.name;

                const fontSize = segCount > 16 ? 11 : segCount > 10 ? 13 : 15;

                return (
                  <g key={participant.id || index}>
                    <path
                      d={pathData}
                      fill={theme.fill}
                      stroke="#fde047"
                      strokeWidth="1.5"
                    />
                    <g transform={`rotate(${midAngle} 250 250)`}>
                      <text
                        x="250"
                        y="74"
                        fill={theme.text}
                        fontSize={fontSize}
                        fontWeight="700"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform="rotate(-90 250 120)"
                        style={{
                          fontFamily: "var(--font-plus-jakarta), sans-serif",
                          letterSpacing: "0.03em",
                        }}
                      >
                        {displayName}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* Center Hub */}
            <circle cx="250" cy="250" r="42" fill="#041a12" stroke="#facc15" strokeWidth="4" />
            <circle cx="250" cy="250" r="32" fill="#b91c1c" />
            <text
              x="250"
              y="251"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#fef08a"
              fontSize="24"
            >
              🎅
            </text>
          </svg>
        </div>

        {/* Wheel Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning}
            className="px-8 py-4 rounded-2xl bg-gradient-to-r from-crimson-600 via-crimson-500 to-crimson-600 hover:from-crimson-500 hover:to-crimson-500 text-white font-display font-bold text-lg tracking-wider shadow-crimson border-2 border-gold-300/60 flex items-center gap-3 transition-all hover:scale-[1.02] active:scale-[0.99] disabled:opacity-65 disabled:cursor-not-allowed"
          >
            {spinning ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-gold-300" />
                <span>SPINNING THE SLEIGH WHEEL...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-gold-300" />
                <span>{revealedAssignment ? "SPIN AGAIN" : "SPIN TO FIND YOUR SANTA"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="p-4 rounded-2xl glass-festive text-gold-300 hover:bg-white/10 transition-colors"
            title={muted ? "Sound muted" : "Sound enabled"}
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>

        {error && (
          <div className="mt-4 px-4 py-3 rounded-xl bg-crimson-900/70 border border-crimson-400/40 text-crimson-100 text-sm text-center max-w-md">
            {error}
          </div>
        )}
      </div>

      {/* Reveal Card Column */}
      <div className="lg:col-span-5">
        <AnimatePresence mode="wait">
          {revealedAssignment ? (
            <motion.div
              key="revealed"
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              <GiftCard
                recipientName={revealedAssignment.receiver_name}
                wishlist={revealedAssignment.receiver_wishlist}
                giftPreferences={revealedAssignment.receiver_gift_preferences}
              />
            </motion.div>
          ) : (
            <motion.div
              key="waiting"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-festive rounded-3xl p-8 text-center space-y-4"
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gold-400/15 border border-gold-400/35 flex items-center justify-center text-gold-300">
                <Gift className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-display font-bold text-snow">
                Ready to Discover Your Match?
              </h3>
              <p className="text-sm text-pine-100 leading-relaxed">
                Your Secret Santa match has already been securely assigned in the vault. Click{" "}
                <span className="text-gold-300 font-semibold">SPIN TO FIND YOUR SANTA</span> to
                reveal who you&apos;ll be gifting this Christmas!
              </p>
              <div className="pt-2 text-xs text-pine-300 border-t border-white/10">
                Only your personal assignment is retrieved — nobody else&apos;s match is ever visible.
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
