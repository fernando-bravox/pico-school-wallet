export function transfer(s, { amount, label, credit = false }) {
  if (
    typeof credit !== "boolean" ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > 1000000
  )
    throw Error("Enter $0.01 to $10,000.");
  const delta = credit ? amount : -amount;
  if (s.balance + delta < 0)
    throw Error("Insufficient funds. Add demo credit first.");
  s.balance += delta;
  s.entries.unshift({ label, delta, balance: s.balance });
}
