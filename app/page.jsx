"use client";
import React, { useState, useEffect } from "react";
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Wallet } from "lucide-react";
import { seed, apply } from "../projects/domain.js";
const config = [
  "Pico",
  "School wallet",
  "Fund a student account and trace each debit back to its balance.",
  Wallet,
  "#ccfb79",
];
const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n / 100,
  );
const sum = (rows) => rows.reduce((t, b) => t + b.amount, 0);
const sample = "4101,3250\n4102,7500\n4104,1000";
function Art({ i }) {
  return (
    <svg className="art" viewBox="0 0 300 220" aria-hidden="true">
      {Array.from({ length: 24 }, (_, j) => {
        const t = j * 4;
        return (
          <g
            key={j}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            transform="translate(150 110)"
          >
            {i === 0 ? (
              <ellipse
                rx="103"
                ry="47"
                transform={"rotate(" + j * 7.5 + ") translate(25 0)"}
              />
            ) : i === 1 ? (
              <rect
                x="-70"
                y="-65"
                width="140"
                height="130"
                rx="12"
                transform={
                  "translate(" +
                  (j * 3 - 34) +
                  " " +
                  (36 - j * 3) +
                  ") rotate(" +
                  (j * 2 - 24) +
                  ")"
                }
              />
            ) : i === 2 ? (
              <ellipse
                rx={100 - t * 0.65}
                ry="80"
                transform={"rotate(" + t + ") translate(0 " + (j - 11) + ")"}
              />
            ) : i === 3 ? (
              <path
                d={
                  "M-145 " +
                  (t - 60) +
                  " Q-70 -90 -42 " +
                  (t - 30) +
                  " T20 " +
                  (45 - t * 1.6) +
                  " T80 " +
                  (65 - t) +
                  " L145 " +
                  (t - 50)
                }
              />
            ) : (
              <polygon
                points="-95,-40 0,-88 95,-40 95,40 0,88 -95,40"
                transform={
                  "scale(" + (1 - j * 0.034) + ") rotate(" + j * 3 + ")"
                }
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
function Summary({ i, title, value, caption }) {
  return (
    <div className="hero">
      <Art i={i} />
      <small>{title}</small>
      <strong>{value}</strong>
      {caption}
    </div>
  );
}
function Fields({ invoice = false }) {
  return (
    <>
      <label>
        {invoice ? "Fee description" : "Memo"}
        <input
          name="label"
          placeholder={invoice ? "Music class" : "Lunch"}
          required
          maxLength="70"
        />
      </label>
      <label>
        Amount in USD
        <input
          type="number"
          name="amount"
          min="0.01"
          max="10000"
          step="0.01"
          placeholder="25.00"
          required
        />
      </label>
    </>
  );
}
function WalletView({ s, send }) {
  return (
    <div className="split">
      <div>
        <Summary
          i={0}
          title="AVAILABLE CREDIT"
          value={money(s.balance)}
          caption="Student account  •  0084"
        />
        <form onSubmit={send("move")}>
          <h3>New transaction</h3>
          <select aria-label="Transaction type" name="direction">
            <option>Spend</option>
            <option>Add credit</option>
          </select>
          <Fields />
          <button>Post transaction</button>
        </form>
      </div>
      <article>
        <h3>Account activity</h3>
        {s.entries.map((e, k) => (
          <div key={k} className="row">
            <i>{e.delta > 0 ? <ArrowDownLeft /> : <ArrowUpRight />}</i>
            <div>
              {e.label}
              <p>Balance {money(e.balance)}</p>
            </div>
            <b>{money(e.delta)}</b>
          </div>
        ))}
      </article>
    </div>
  );
}
function Workspace({ i, school, setSchool, offline }) {
  const [s, set] = useState(null),
    [busy, lock] = useState(false),
    [msg, note] = useState("");
  async function act(action) {
    lock(true);
    note("");
    try {
      const command = action && { ...action, version: s.version };
      let result;
      if (offline) {
        const key = "pico-school-wallet-" + school;
        const current = JSON.parse(localStorage.getItem(key)) || seed(school);
        result = command ? apply(current, command) : current;
        localStorage.setItem(key, JSON.stringify(result));
      } else {
        const res = await fetch("/api/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ school, action: command }),
        });
        result = await res.json();
        if (!res.ok) throw Error(result.error);
      }
      set(result);
      if (action) note("Saved successfully");
      return true;
    } catch (e) {
      note(e.message);
      return false;
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    act();
  }, []);
  function send(type, extra = {}) {
    return async (event) => {
      event.preventDefault();
      const form = event.currentTarget,
        data = new FormData(form);
      const ok = await act({
        type,
        ...extra,
        label: data.get("label"),
        amount: Math.round(Number(data.get("amount")) * 100),
        credit: data.get("direction") === "Add credit",
        level: data.get("level"),
        text: data.get("text"),
        checks: [0, 1, 2].map((j) => data.has("check" + j)),
      });
      if (ok && type !== "match") form.reset();
    };
  }
  const [name, title, desc, Icon, color] = config,
    View = WalletView;
  return (
    <div style={{ "--accent": color }}>
      <header>
        <a href="https://github.com/fernando-bravox">
          <ArrowLeft /> All projects
        </a>
        <select
          aria-label="Demo school"
          disabled={busy}
          value={school}
          onChange={(e) => setSchool(e.target.value)}
        >
          <option value="oak">Oak Academy</option>
          <option value="bay">Bay School</option>
        </select>
      </header>
      <div className="heading">
        <h2>
          <Icon />
          {name}
        </h2>
        <small>{title.toUpperCase()}</small>
      </div>
      <div role="status">
        {busy ? "Syncing…" : msg || "Sandbox · fictional data"}
        {msg && msg !== "Saved successfully" && (
          <button onClick={() => act()}>Refresh</button>
        )}
      </div>
      <fieldset disabled={busy}>
        {s && <View s={s} send={send} act={act} />}
      </fieldset>
    </div>
  );
}
export default function Page({ offline = false }) {
  const [school, setSchool] = useState("oak");
  return (
    <main>
      <Workspace
        key={school}
        school={school}
        setSchool={setSchool}
        offline={offline}
      />
      <footer>
        {offline ? "Offline demo · browser storage" : "API demo · PostgreSQL"}
      </footer>
    </main>
  );
}
