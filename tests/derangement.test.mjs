import assert from "node:assert/strict";
import {
  generateSecureDerangement,
  validateRegistrationInput,
  parseWishlistItems,
  escapeCsvField,
} from "../lib/utils.js";

console.log("Running Secret Santa 2026 unit tests...\n");

// 1. Test 10 named participants across 200 independent randomized runs
const sample10 = [
  "Sandesh",
  "Alex",
  "Rahul",
  "Priya",
  "John",
  "Sarah",
  "David",
  "Monica",
  "Kevin",
  "Ananya",
];

for (let run = 0; run < 200; run++) {
  const pairs = generateSecureDerangement(sample10);
  assert.equal(pairs.length, sample10.length, "Every participant must have 1 assignment");

  const givers = new Set();
  const receivers = new Set();

  for (const { giver_id, receiver_id } of pairs) {
    assert.notEqual(giver_id, receiver_id, `Self-assignment detected for ${giver_id}`);
    givers.add(giver_id);
    receivers.add(receiver_id);
  }

  assert.equal(givers.size, sample10.length, "Duplicate giver detected");
  assert.equal(receivers.size, sample10.length, "Duplicate receiver detected");
}
console.log("PASS: 200 randomized 10-participant derangement runs (zero self-matches, zero duplicates)");

// 2. Test minimum valid size (2 participants)
const pairs2 = generateSecureDerangement(["Alex", "Priya"]);
assert.deepEqual(
  new Set(pairs2.map((p) => `${p.giver_id}->${p.receiver_id}`)),
  new Set(["Alex->Priya", "Priya->Alex"])
);
console.log("PASS: 2-participant derangement always swaps cleanly");

// 3. Test < 2 participants rejection
assert.throws(() => generateSecureDerangement(["Solo"]), /At least 2 participants/);
assert.throws(() => generateSecureDerangement([]), /At least 2 participants/);
console.log("PASS: Rejects fewer than 2 participants");

// 4. Test registration validation
const validReg = validateRegistrationInput({
  name: "Alex Johnson",
  email: "ALEX@Example.com",
  password: "StrongPassword123",
  confirmPassword: "StrongPassword123",
  wishlist: "Watch\nPerfume\nHoodie",
  giftPreferences: "Dark colors preferred",
});
assert.equal(validReg.valid, true);
assert.equal(validReg.sanitized.email, "alex@example.com");

const invalidReg = validateRegistrationInput({
  name: "A",
  email: "not-an-email",
  password: "short",
  confirmPassword: "mismatch",
  wishlist: "",
});
assert.equal(invalidReg.valid, false);
assert.ok(invalidReg.errors.name);
assert.ok(invalidReg.errors.email);
assert.ok(invalidReg.errors.password);
assert.ok(invalidReg.errors.confirmPassword);
assert.ok(invalidReg.errors.wishlist);
console.log("PASS: Registration validation catches invalid inputs and normalizes email");

// 5. Test wishlist parsing & CSV formula neutralization
assert.deepEqual(parseWishlistItems("- Watch\n* Perfume, Hoodie"), ["Watch", "Perfume", "Hoodie"]);
assert.equal(escapeCsvField("=CMD('calc')"), "'=CMD('calc')");
assert.equal(escapeCsvField('Hello, "Santa"'), '"Hello, ""Santa"""');
console.log("PASS: Wishlist parser and CSV injection protection");

console.log("\nAll Secret Santa 2026 unit tests passed!");
