"use client";
import { useEffect, useState, useRef } from "react";
import { useText } from "./interface";
import { rpc } from "./counter";
type Application = {
  name: string;
  id: string;
  address: string;
  status: string;
  state: string;
  owner: boolean;
  terms: string[];
  reward: string[];
  target: number;
  days: number;
};
export default function Management({ admin = false }: { admin?: boolean }) {
  const t = useText(),
    [list, set] = useState<Application[]>([]),
    [busy, lock] = useState(false),
    [error, fail] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const fields = [
    ["name", t("Restaurant", "Restaurant")],
    ["address", t("Adresse", "Address")],
    ["area", t("Quartier", "Neighbourhood")],
    ["terms_fr", "Conditions · FR"],
    ["terms_en", "Terms · EN"],
    ["reward_fr", "Récompense · FR"],
    ["reward_en", "Reward · EN"],
    ["target", t("Achats requis", "Purchases required")],
    [
      "days",
      t(
        "Jours de validité, jour d’émission inclus",
        "Valid days, including issue date",
      ),
    ],
  ];
  async function load() {
    const result = await rpc<{ applications: Application[] }>(
      "manage",
      "",
      "applications",
    );
    set(result.applications);
  }
  useEffect(() => {
    queueMicrotask(() => load().catch(() => fail(true)));
    const saved = sessionStorage.getItem("application");
    if (saved && form.current)
      for (const [key, value] of Object.entries(JSON.parse(saved))) {
        const input = form.current.elements.namedItem(key);
        if (
          input instanceof HTMLInputElement ||
          input instanceof HTMLSelectElement
        )
          input.value = String(value);
      }
  }, []);
  async function action(
    op: string,
    id = "",
    payload: Record<string, string> = {},
  ) {
    if (!confirm(t("Confirmer cette action?", "Confirm this action?"))) return;
    lock(true);
    fail(false);
    try {
      await rpc("manage", id, op, "", payload);
      if (op === "submit") {
        sessionStorage.removeItem("application");
        form.current?.reset();
      }
      await load();
    } catch {
      fail(true);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="panel narrow">
      <h3>
        {admin
          ? t("Demandes à examiner", "Application review")
          : t("Configurer mon restaurant", "Set up my restaurant")}
      </h3>
      {error && (
        <p role="alert">
          {t(
            "Impossible de vérifier le résultat. Actualisez avant de réessayer.",
            "Could not verify result. Refresh before retrying.",
          )}
        </p>
      )}
      {!admin && (
        <form
          ref={form}
          onInput={(e) =>
            sessionStorage.setItem(
              "application",
              JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
            )
          }
          onSubmit={(e) => {
            e.preventDefault();
            action(
              "submit",
              "",
              Object.fromEntries(new FormData(e.currentTarget)) as Record<
                string,
                string
              >,
            );
          }}
        >
          <label>
            {t("Ville", "City")}{" "}
            <select name="city">
              <option>Montréal</option>
              <option>Laval</option>
            </select>
          </label>
          {fields.map(([name, label]) => (
            <label key={name}>
              {label}
              <input
                name={name}
                required
                maxLength={name.startsWith("terms") ? 240 : 80}
                type={["target", "days"].includes(name) ? "number" : "text"}
                min={1}
                max={name === "days" ? 365 : 100}
              />
            </label>
          ))}
          <button disabled={busy} className="btn">
            {t("Soumettre pour examen", "Submit for review")}
          </button>
        </form>
      )}
      {list.map((x) => (
        <article key={x.id}>
          <h3>{x.name}</h3>
          <p>
            {x.address} · {x.status} · {x.state}
          </p>
          <p>
            {x.target} → {x.reward.join(" / ")} · {x.days} {t("jours", "days")}
          </p>
          {x.terms.map((value, i) => (
            <p key={i}>{value}</p>
          ))}
          <div className="row">
            {admin && !x.owner && x.status === "submitted" && (
              <>
                <button
                  disabled={busy}
                  onClick={() => action("approve_application", x.id)}
                >
                  {t("Approuver", "Approve")}
                </button>
                <button
                  disabled={busy}
                  onClick={() => action("reject_application", x.id)}
                >
                  {t("Refuser", "Reject")}
                </button>
              </>
            )}
            {admin && x.state === "active" && (
              <button disabled={busy} onClick={() => action("suspend", x.id)}>
                {t("Suspendre", "Suspend")}
              </button>
            )}
            {x.owner && x.status === "approved" && x.state === "draft" && (
              <button
                disabled={busy}
                className="btn"
                onClick={() => action("publish", x.id, { accept: "yes" })}
              >
                {t(
                  "Accepter la durée, jour d’émission inclus, et publier",
                  "Accept validity including issue day and publish",
                )}
              </button>
            )}
          </div>
        </article>
      ))}
      {admin && (
        <button disabled={busy} onClick={() => action("close")}>
          {t(
            "Fermer définitivement la campagne Or",
            "Permanently close Gold campaign",
          )}
        </button>
      )}
    </section>
  );
}
