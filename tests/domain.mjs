import test from "node:test";
import assert from "node:assert/strict";
import { seed, apply } from "../projects/domain.js";
import { run } from "../app/store.js";
const command = {
  ...{ type: "move", label: "Lunch", amount: 1000 },
  version: 0,
};
test("Apply a valid change without mutating the original", () => {
  const state = seed("oak");
  const next = apply(state, command);
  assert.equal(next.balance, 48350);
  assert.equal(state.version, 0);
  assert.equal(next.version, 1);
});
test("Reject invalid input", () =>
  assert.throws(() => apply(seed("oak"), { ...command, amount: 999999 })));
test("Serialize competing updates and isolate schools", async () => {
  const id = crypto.randomUUID();
  const outcomes = await Promise.allSettled([
    run(id, "oak", command),
    run(id, "oak", command),
  ]);
  assert.equal(outcomes.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal((await run(id, "bay")).version, 0);
  const db = await globalThis.portfolioDB;
  await (db.close ? db.close() : db.end());
});
test("Additional workflow and state changes", () => {
  const state = seed("oak");
  const n = apply(state, { type: "refund", index: 0, version: 0 });
  assert.equal(n.balance, 53750);
  assert.throws(() => apply(n, { type: "refund", index: 1, version: 1 }));
});

test("shortcut lifecycle and stale writes", () => {
  let s = seed("oak");
  const data = { amount: 345 };
  function send(type, label, id) {
    s = apply(s, { type, label, id, ...data, version: s.version });
  }
  send("create", "One");
  const rows = () => s.shortcuts;
  const id = rows().find((x) => x.label === "One").id;
  send("update", "Two", id);
  assert.ok(rows().some((x) => x.id === id && x.label === "Two"));
  assert.throws(() => send("update", "  ", id));
  assert.throws(() => apply(s, { type: "delete", id, version: 0 }));
  send("delete", "", id);
  assert.ok(!rows().some((x) => x.id === id));
  send("create", "Next");
  assert.throws(() => send("delete", "", id));
});
