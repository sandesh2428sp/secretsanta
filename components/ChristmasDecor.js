"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { getChristmasCountdown } from "@/lib/utils";

export function ChristmasTreeSvg({ className = "w-44 h-56" }) {
  return (
    <svg viewBox="0 0 220 280" fill="none" className={className} aria-hidden="true">
      {/* Glow behind star */}
      <circle cx="110" cy="28" r="24" fill="url(#starGlow)" />
      {/* Top Star */}
      <path
        d="M110 10 L115.5 22 L128 23.5 L118.5 32 L121 44.5 L110 38.2 L99 44.5 L101.5 32 L92 23.5 L104.5 22 Z"
        fill="#facc15"
        stroke="#fef08a"
        strokeWidth="1.5"
      />
      {/* Tree Tiers */}
      <path d="M110 42 L152 104 H68 Z" fill="#146443" stroke="#207f56" strokeWidth="2" strokeLinejoin="round" />
      <path d="M110 82 L168 158 H52 Z" fill="#105037" stroke="#207f56" strokeWidth="2" strokeLinejoin="round" />
      <path d="M110 124 L186 218 H34 Z" fill="#0d3e2b" stroke="#207f56" strokeWidth="2" strokeLinejoin="round" />
      {/* Gold Garland */}
      <path d="M78 96 Q110 116 142 96" stroke="#facc15" strokeWidth="2.5" strokeDasharray="4 4" fill="none" />
      <path d="M62 148 Q110 174 158 148" stroke="#facc15" strokeWidth="2.5" strokeDasharray="4 4" fill="none" />
      <path d="M46 202 Q110 232 174 202" stroke="#facc15" strokeWidth="2.5" strokeDasharray="4 4" fill="none" />
      {/* Ornaments */}
      <circle cx="102" cy="80" r="5" fill="#dc2626" />
      <circle cx="126" cy="92" r="4.5" fill="#facc15" />
      <circle cx="88" cy="134" r="5.5" fill="#facc15" />
      <circle cx="116" cy="144" r="6" fill="#dc2626" />
      <circle cx="142" cy="138" r="4.5" fill="#fdfbf7" />
      <circle cx="72" cy="190" r="6" fill="#dc2626" />
      <circle cx="104" cy="184" r="5" fill="#facc15" />
      <circle cx="136" cy="194" r="6" fill="#dc2626" />
      <circle cx="158" cy="204" r="4.5" fill="#facc15" />
      {/* Trunk */}
      <rect x="94" y="218" width="32" height="36" rx="4" fill="#78350f" />
      {/* Gift boxes beneath tree */}
      <rect x="44" y="230" width="34" height="28" rx="4" fill="#b91c1c" />
      <rect x="58" y="230" width="6" height="28" fill="#facc15" />
      <rect x="44" y="241" width="34" height="6" fill="#facc15" />
      <rect x="142" y="226" width="38" height="32" rx="4" fill="#146443" stroke="#facc15" strokeWidth="1.5" />
      <rect x="158" y="226" width="6" height="32" fill="#dc2626" />
      <rect x="142" y="239" width="38" height="6" fill="#dc2626" />
      <defs>
        <radialGradient id="starGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function GiftBoxSvg({ className = "w-24 h-24", color = "#dc2626", ribbon = "#facc15" }) {
  return (
    <motion.svg
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      aria-hidden="true"
    >
      {/* Box body */}
      <rect x="20" y="46" width="80" height="58" rx="8" fill={color} />
      <rect x="14" y="34" width="92" height="16" rx="5" fill={color} stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      {/* Ribbon */}
      <rect x="54" y="34" width="12" height="70" fill={ribbon} />
      <rect x="20" y="68" width="80" height="10" fill={ribbon} />
      {/* Bow */}
      <path d="M60 34 C44 12, 26 24, 42 34 Z" fill={ribbon} />
      <path d="M60 34 C76 12, 94 24, 78 34 Z" fill={ribbon} />
      <circle cx="60" cy="34" r="5" fill="#fef08a" />
      {/* Sparkles */}
      <circle cx="16" cy="20" r="2.5" fill="#fef08a" />
      <circle cx="104" cy="22" r="2" fill="#fef08a" />
    </motion.svg>
  );
}

export function CountdownTimer() {
  const [timeLeft, setTimeLeft] = useState(() => getChristmasCountdown());

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(getChristmasCountdown());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (timeLeft.isChristmas) {
    return (
      <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass-crimson text-gold-300 font-semibold text-sm">
        <span>🎄</span>
        <span>Merry Christmas! Let the gift exchange begin!</span>
      </div>
    );
  }

  const units = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Mins", value: timeLeft.minutes },
    { label: "Secs", value: timeLeft.seconds },
  ];

  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-xs uppercase tracking-[0.22em] text-gold-300/90 font-semibold">
        Countdown to Christmas {timeLeft.targetYear}
      </p>
      <div className="flex items-center gap-2.5 sm:gap-3">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="glass-festive rounded-xl px-3 py-2 sm:px-4 sm:py-2.5 min-w-[60px] sm:min-w-[70px] text-center"
          >
            <div className="text-xl sm:text-2xl font-bold text-gold-300 font-display tabular-nums">
              {String(unit.value).padStart(2, "0")}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-pine-200">{unit.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
