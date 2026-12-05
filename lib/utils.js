import crypto from "crypto";

export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

/**
 * Splits a multi-line or comma-separated wishlist string into clean display items.
 */
export function parseWishlistItems(wishlistText) {
  if (!wishlistText || typeof wishlistText !== "string") return [];
  return wishlistText
    .split(/\r?\n|,/)
    .map((item) => item.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter(Boolean);
}

/**
 * Computes time remaining until Christmas 2026 (Dec 25, 2026 00:00:00 local).
 */
export function getChristmasCountdown(now = new Date()) {
  const targetYear = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : 2026;
  const target = new Date(targetYear, 11, 25, 0, 0, 0);
  const diff = Math.max(0, target.getTime() - now.getTime());

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return {
    days,
    hours,
    minutes,
    seconds,
    isChristmas: diff === 0,
    targetYear,
  };
}

/**
 * Validates participant registration form payload on both client and server.
 */
export function validateRegistrationInput({
  name,
  email,
  password,
  confirmPassword,
  wishlist,
  giftPreferences = "",
}) {
  const errors = {};

  const trimmedName = (name || "").trim();
  const trimmedEmail = (email || "").trim().toLowerCase();
  const trimmedWishlist = (wishlist || "").trim();
  const trimmedPrefs = (giftPreferences || "").trim();

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    errors.name = "Full name must be between 2 and 100 characters.";
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail) || trimmedEmail.length > 255) {
    errors.email = "Please enter a valid email address.";
  }

  if (!password || password.length < 8) {
    errors.password = "Password must be at least 8 characters long.";
  }

  if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (trimmedWishlist.length < 2) {
    errors.wishlist = "Please add at least one item to your gift wishlist.";
  } else if (trimmedWishlist.length > 2000) {
    errors.wishlist = "Wishlist must be under 2,000 characters.";
  }

  if (trimmedPrefs.length > 1000) {
    errors.giftPreferences = "Gift preferences must be under 1,000 characters.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      name: trimmedName,
      email: trimmedEmail,
      password,
      wishlist: trimmedWishlist,
      gift_preferences: trimmedPrefs,
    },
  };
}

/**
 * Cryptographic Fisher-Yates uniform derangement algorithm.
 * Guarantees:
 * - No participant receives themselves
 * - Every participant gives once and receives once
 * - No duplicates
 */
export function generateSecureDerangement(participantIds) {
  if (!Array.isArray(participantIds) || participantIds.length < 2) {
    throw new Error("At least 2 participants are required for Secret Santa.");
  }

  const uniqueIds = [...new Set(participantIds)];
  if (uniqueIds.length !== participantIds.length) {
    throw new Error("Duplicate participant IDs detected.");
  }

  const n = uniqueIds.length;
  const givers = [...uniqueIds];

  // Shuffle givers cryptographically
  for (let i = n - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [givers[i], givers[j]] = [givers[j], givers[i]];
  }

  const maxAttempts = 250;
  let receivers = [...givers];
  let isDerangement = false;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    receivers = [...givers];
    for (let i = n - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
    }

    isDerangement = true;
    for (let i = 0; i < n; i++) {
      if (givers[i] === receivers[i]) {
        isDerangement = false;
        break;
      }
    }

    if (isDerangement) break;
  }

  // Guaranteed valid fallback: cyclic shift of cryptographically shuffled list
  if (!isDerangement) {
    receivers = givers.map((_, idx) => givers[(idx + 1) % n]);
  }

  return givers.map((giverId, idx) => ({
    giver_id: giverId,
    receiver_id: receivers[idx],
  }));
}

/**
 * Escapes a single CSV field safely (including formula injection protection).
 */
export function escapeCsvField(value) {
  const str = String(value ?? "");
  const safeStr = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}
