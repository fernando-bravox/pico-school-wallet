import { transfer } from "./wallet.js";
export function seed(school) {
  const s = { version: 0, balance: 0, entries: [] };
  transfer(s, {
    amount: school === "oak" ? 65000 : 92500,
    label: "Opening credit",
    credit: true,
  });
  for (const [label, amount] of [
    ["Art supplies", 3250],
    ["Bus pass", 8000],
    ["Swim club", 4400],
  ])
    transfer(s, { label, amount });
  return s;
}
export function apply(source, a) {
  if (a.version !== source.version)
    throw Error("Workspace changed. Refresh and try again.");
  if (
    ["move", "issue", "alert", "advance"].includes(a.type) &&
    (typeof a.label !== "string" || !a.label.trim() || a.label.length > 70)
  )
    throw Error("Enter a short description.");
  const s = structuredClone(source);
  switch (a.type) {
    case "refund": {
      const e = s.entries[a.index];
      if (!Number.isInteger(a.index) || !e || e.delta >= 0 || e.refunded)
        throw Error("Invalid refund.");
      transfer(s, {
        credit: true,
        amount: -e.delta,
        label: "Refund · " + e.label,
      });
      e.refunded = true;
      break;
    }
    case "move":
      transfer(s, a);
      break;
    default:
      throw Error("Unknown operation.");
  }
  s.version++;
  return s;
}
