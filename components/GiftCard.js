"use client";

import { useState } from "react";
import { Gift, Copy, Check, Heart, Sparkles } from "lucide-react";
import { parseWishlistItems } from "@/lib/utils";

export default function GiftCard({
  recipientName,
  wishlist,
  giftPreferences,
  showSecretBanner = true,
  titlePrefix = "YOU GOT:",
  allowCopy = true,
}) {
  const [copied, setCopied] = useState(false);
  const items = parseWishlistItems(wishlist);

  const handleCopy = async () => {
    const textLines = [
      `🎅 SECRET SANTA 2026 ASSIGNMENT`,
      `Recipient: ${recipientName}`,
      ``,
      `Wishlist:`,
      ...(items.length > 0 ? items.map((i) => `- ${i}`) : ["- Surprise me!"]),
      ...(giftPreferences ? ["", `Preferences / Notes: ${giftPreferences}`] : []),
    ];

    try {
      await navigator.clipboard.writeText(textLines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="glass-festive rounded-3xl p-6 sm:p-8 border border-gold-400/35 shadow-gold relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-gold-400/10 blur-2xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-36 h-36 rounded-full bg-crimson-500/15 blur-2xl pointer-events-none" />

      <div className="relative z-10 space-y-5">
        {showSecretBanner && (
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-crimson-600/85 border border-gold-400/40 text-gold-200 text-xs font-bold tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>HO HO HO! 🎅</span>
            </div>
            <h3 className="text-2xl sm:text-4xl font-display font-bold text-gold-gradient tracking-wide">
              {titlePrefix} {recipientName?.toUpperCase()}!
            </h3>
          </div>
        )}

        <div className="rounded-2xl bg-pine-950/65 border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-gold-300 font-semibold text-sm">
              <Gift className="w-4 h-4" />
              <span>Here is {recipientName}&apos;s wishlist:</span>
            </div>
            {allowCopy && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-snow transition-colors border border-white/10"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-pine-300" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-gold-300" />
                    <span>Copy Result</span>
                  </>
                )}
              </button>
            )}
          </div>

          {items.length > 0 ? (
            <ul className="space-y-2 pt-1">
              {items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-snow/95 text-sm sm:text-base">
                  <span className="mt-1.5 w-2 h-2 rounded-full bg-gold-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-pine-200 italic">No specific wishlist items listed — surprise them!</p>
          )}

          {giftPreferences && (
            <div className="pt-3 mt-3 border-t border-white/10">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pine-200 mb-1">
                <Heart className="w-3.5 h-3.5 text-crimson-400" />
                <span>Additional Gift Preferences</span>
              </div>
              <p className="text-sm text-pine-100 leading-relaxed">{giftPreferences}</p>
            </div>
          )}
        </div>

        {showSecretBanner && (
          <p className="text-center text-sm font-medium text-gold-200/95 bg-crimson-900/40 border border-crimson-500/30 rounded-xl py-2.5 px-4">
            🤫 Keep it a secret! Don&apos;t reveal your identity!
          </p>
        )}
      </div>
    </div>
  );
}
