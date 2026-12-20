"use client";
import AccountGate from "./account.jsx";
import React, { useState, useEffect } from "react";
import { LanguageProvider, Languages, useLocale } from "./locale.jsx";
import { seed, apply } from "../projects/domain.js";
import { Wallet as Logo } from "lucide-react";
function exportCsv(rows) {
  const cell = (x) => {
    let v = String(x);
    if (typeof x === "string" && /^\s*[=+@-]/.test(v)) v = "'" + v;
    return '"' + v.replaceAll('"', '""') + '"';
  };
  const blob = new Blob(
    ["\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "pico" + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function Workspace({ i, school, setSchool, offline }) {
  const { t, lang } = useLocale();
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
        const res = await fetch("/api/workspace", {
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

  const L = (en, es) => (lang === "es" ? es : en);
  const money = (n) =>
    new Intl.NumberFormat(lang === "es" ? "es-EC" : "en-US", {
      style: "currency",
      currency: "USD",
    }).format(n / 100);
  const [editing, edit] = useState(null),
    [query, search] = useState(""),
    [tab, select] = useState("all");
  const contains = (v) => v.toLowerCase().includes(query.toLowerCase().trim());
  async function remove(row) {
    if (
      confirm(L("Delete this record?", "¿Eliminar este registro?")) &&
      (await act({ type: "delete", id: row.id }))
    )
      edit(null);
  }
  function tools(row, canDelete = true) {
    return (
      <div className="tools">
        <button className="lite edit" onClick={() => edit(row)}>
          {L("Edit", "Editar")}
        </button>
        {canDelete && (
          <button className="danger" onClick={() => remove(row)}>
            {L("Delete", "Eliminar")}
          </button>
        )}
      </div>
    );
  }
  function submit(type, extra = {}, after = () => {}) {
    return async (e) => {
      e.preventDefault();
      const f = e.currentTarget,
        v = Object.fromEntries(new FormData(f));
      if (v.amount) v.amount = Math.round(Number(v.amount) * 100);
      if (await act({ ...v, ...extra, type })) {
        f.reset();
        after();
      }
    };
  }
  const entry = (
    <input
      aria-label={L("Description", "Descripción")}
      name="label"
      required
      maxLength={70}
      pattern=".*\S.*"
      defaultValue={editing?.label}
      placeholder={L("Payment name", "Nombre del pago")}
    />
  );
  const amount = (
    <input
      name="amount"
      aria-label={L("Amount in USD", "Monto en USD")}
      type="number"
      required
      min="0.01"
      max="10000"
      step=".01"
      placeholder="USD 0.00"
      defaultValue={editing?.amount / 100 || ""}
    />
  );
  const cancel = editing && (
    <button type="button" className="lite" onClick={() => edit(null)}>
      {L("Cancel", "Cancelar")}
    </button>
  );
  const editor = submit(
    editing ? "update" : "create",
    { id: editing?.id },
    () => edit(null),
  );
  const find = (
    <input
      type="search"
      aria-label={L("Search", "Buscar")}
      value={query}
      placeholder={L("Search…", "Buscar…")}
      onChange={(e) => search(e.target.value)}
    />
  );
  const empty = <p>{L("No records found", "Sin registros")}</p>;
  const brand = (
    <b className="brand">
      <Logo />
      Pico
    </b>
  );
  const nav = (
    <header>
      {brand}
      <a href="https://fernando-bravox.github.io/fernando-bravox/">
        {L("Portfolio", "Portafolio")} ↗
      </a>
      <Languages />
      <select
        aria-label={L("Workspace", "Espacio")}
        value={school}
        disabled={busy}
        onChange={(e) => setSchool(e.target.value)}
      >
        <option value="oak">Oak Academy</option>
        <option value="bay">Bay School</option>
      </select>
    </header>
  );
  const status = (
    <div role="status">
      {t(busy ? "Syncing…" : msg)}
      {msg && msg !== "Saved successfully" && (
        <button onClick={() => act()}>{t("Refresh")}</button>
      )}
    </div>
  );
  if (!s)
    return (
      <>
        {nav}
        {status}
      </>
    );
  const csv = (rows) => (
    <button className="lite" onClick={() => exportCsv(rows)}>
      {t("Export CSV")} ↓
    </button>
  );
  const footer = (
    <footer>
      {L("Sample records", "Datos de ejemplo")} ·{" "}
      {offline
        ? L("Saved on this device", "Guardado en este dispositivo")
        : "PostgreSQL"}
    </footer>
  );
  const links = s.shortcuts || [],
    moves = s.entries
      .map((v, i) => ({ ...v, i }))
      .filter(
        (v) =>
          contains(t(v.label)) &&
          (tab === "all" || (tab === "in" ? v.delta > 0 : v.delta < 0)),
      );
  return (
    <>
      {nav}
      {status}
      <fieldset disabled={busy}>
        <div className="grid">
          <div className="stack">
            <section>
              <small>{L("SPENDING ACCOUNT", "CUENTA DE GASTOS")}</small>
              <strong>{money(s.balance)}</strong>
              <b>••••　••••　{school === "oak" ? "8734" : "2018"}</b>
            </section>
            <article>
              <form
                className="editor"
                onSubmit={(e) =>
                  submit("move", {
                    credit: e.currentTarget.direction.value === "in",
                  })(e)
                }
              >
                <h2>{L("Move money", "Mover dinero")}</h2>
                <select
                  name="direction"
                  aria-label={L("Movement", "Movimiento")}
                >
                  <option value="out">{L("Pay", "Pagar")}</option>
                  <option value="in">{t("Add credit")}</option>
                </select>
                <input
                  name="label"
                  placeholder={t("Memo")}
                  required
                  maxLength="70"
                  aria-label={t("Memo")}
                />
                <input
                  name="amount"
                  type="number"
                  min=".01"
                  max="10000"
                  step=".01"
                  required
                  placeholder="USD 0.00"
                  aria-label="USD"
                />
                <button>
                  {L("Confirm transaction", "Confirmar movimiento")} ↗
                </button>
              </form>
            </article>
          </div>
          <div className="stack">
            <aside>
              <div className="bar">
                <h2>{L("Quick payments", "Pagos frecuentes")}</h2>
              </div>
              <form
                className="bar editor"
                key={editing?.id || 0}
                onSubmit={editor}
              >
                {entry}
                {amount}
                <button>{L("Save shortcut", "Guardar acceso")}</button>
                {cancel}
              </form>
              {links.map((x) => (
                <div key={x.id} className="row">
                  <b className="grow">{x.label}</b>
                  {tools(x)}
                  <button
                    onClick={() =>
                      confirm(
                        t("Pay") +
                          " " +
                          money(x.amount) +
                          " · " +
                          x.label +
                          "?",
                      ) &&
                      act({
                        type: "move",
                        label: x.label,
                        amount: x.amount,
                        credit: false,
                      })
                    }
                  >
                    {t("Pay")} {money(x.amount)}
                  </button>
                </div>
              ))}
            </aside>
            <article>
              <div className="bar">
                <h2>{L("Account activity", "Movimientos")}</h2>
                {csv([
                  [t("Memo"), t("Cents"), L("Balance", "Saldo")],
                  ...moves.map((x) => [x.label, x.delta, x.balance]),
                ])}
              </div>
              <div className="bar">
                <div className="tabs">
                  {[
                    ["all", "All", "Todos"],
                    ["in", "In", "Ingresos"],
                    ["out", "Out", "Gastos"],
                  ].map(([x, a, b]) => (
                    <button
                      key={x}
                      aria-pressed={tab === x}
                      className="lite"
                      onClick={() => select(x)}
                    >
                      {L(a, b)}
                    </button>
                  ))}
                </div>
                {find}
              </div>
              {!moves.length && empty}
              {moves.map((x) => (
                <div className="row" key={x.i}>
                  <span className={x.delta > 0 ? "paid" : "out"}>
                    {x.delta > 0 ? "↙" : "↗"}
                  </span>
                  <div className="grow">
                    <b>{t(x.label)}</b>
                    <small>
                      {L("Balance", "Saldo")} · {money(x.balance)}
                    </small>
                  </div>
                  <b>
                    {x.delta > 0 ? "+" : ""}
                    {money(x.delta)}
                  </b>
                  {x.delta < 0 &&
                    (x.refunded ? (
                      <em>{t("Refunded")}</em>
                    ) : (
                      <button
                        className="lite"
                        onClick={() =>
                          confirm(t("Return this payment to the wallet?")) &&
                          act({ type: "refund", index: x.i })
                        }
                      >
                        {t("Refund")}
                      </button>
                    ))}
                </div>
              ))}
            </article>
          </div>
        </div>
      </fieldset>
      {footer}
    </>
  );
}
export default function Page(props) {
  return (
    <LanguageProvider>
      {props.offline ? <Screen {...props} /> : <AccountGate><Screen {...props} /></AccountGate>}
    </LanguageProvider>
  );
}
function Screen({ offline = false }) {
  const { t, lang } = useLocale();
  const [school, setSchool] = useState("oak");
  return (
    <main>
      <Workspace
        key={school}
        school={school}
        setSchool={setSchool}
        offline={offline}
      />
    </main>
  );
}
