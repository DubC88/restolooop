"use client";
import { useState, useEffect } from "react";
import { useText, demo } from "./interface";
import { rpc } from "./counter";
export const interests = [
  ["brunch", "Brunch", "Brunch"],
  ["bowls", "Bols", "Bowls"],
  ["desserts", "Desserts", "Desserts"],
  ["coffee", "Café", "Coffee"],
  ["haitian", "Haïtienne", "Haitian"],
  ["italian", "Italienne", "Italian"],
  ["lebanese", "Libanaise", "Lebanese"],
  ["mexican", "Mexicaine", "Mexican"],
  ["vietnamese", "Vietnamienne", "Vietnamese"],
  ["quebec", "Québécoise", "Québécois"],
  ["pizza", "Pizza", "Pizza"],
  ["ramen", "Ramen", "Ramen"],
  ["sushi", "Sushi", "Sushi"],
  ["poutine", "Poutine", "Poutine"],
  ["bakery", "Boulangerie", "Bakery"],
  ["casual", "Bistro", "Casual dining"],
  ["quick", "Service rapide", "Quick service"],
  ["all", "J’aime tout", "I like everything"],
];
const areas = [
  "Villeray",
  "Rosemont",
  "Le Plateau-Mont-Royal",
  "Mile End",
  "Verdun",
  "Ahuntsic",
  "Chomedey",
  "Sainte-Dorothée",
  "Vimont",
  "Laval-des-Rapides",
  "Sainte-Rose",
  "Duvernay",
];
type Preferences = { areas: string[]; tastes: string[] };
export function Preferences({ loc }: { loc: string }) {
  const t = useText();
  const [step, go] = useState(1),
    [city, filter] = useState(""),
    [text, search] = useState(""),
    [value, set] = useState<Preferences>(),
    [failed, error] = useState(false);
  useEffect(() => {
    rpc<Preferences>("preferences", loc)
      .then((p) => {
        const selected = sessionStorage.getItem("taste");
        if (
          selected &&
          interests.some(([slug]) => slug === selected) &&
          !p.tastes.includes(selected)
        )
          p.tastes.push(selected);
        set(p);
      })
      .catch(() => error(true));
  }, [loc]);
  const norm = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f\s-]/g, "")
      .toLowerCase();
  const key = step === 1 ? "areas" : "tastes";
  function chip(id: string, label: string) {
    if (!value) return null;
    const active = value[key].includes(id);
    return (
      <button
        key={id}
        className="rl-chip"
        aria-pressed={active}
        onClick={() =>
          set({
            ...value,
            [key]: active
              ? value[key].filter((x) => x !== id)
              : id === "all"
                ? ["all"]
                : [...value[key].filter((x) => x !== "all"), id],
          })
        }
      >
        {label}
      </button>
    );
  }
  async function next(save: boolean) {
    try {
      if (save && value) {
        await rpc(
          "preferences",
          loc,
          "save",
          JSON.stringify({ [key]: value[key] }),
        );
        if (step === 2) sessionStorage.removeItem("taste");
      }
      if (step === 1) go(2);
      else window.location.replace("/me/passport");
    } catch {
      error(true);
    }
  }
  return (
    <section className="panel">
      <small>{step} / 2</small>
      <h3>
        {step === 1
          ? t("Vos quartiers préférés", "Your favourite neighbourhoods")
          : t("Qu’est-ce qui vous tente?", "What are you craving?")}
      </h3>
      {failed && (
        <p role="alert">
          {t(
            "Impossible de synchroniser. Réessayez.",
            "Could not sync. Try again.",
          )}
        </p>
      )}
      {value &&
        (step === 1 ? (
          <>
            <label>
              {t("Chercher un quartier", "Find a neighbourhood")}
              <input value={text} onChange={(e) => search(e.target.value)} />
            </label>
            <div className="row">
              {["", "Montréal", "Laval"].map((c) => (
                <button
                  key={c}
                  aria-pressed={city === c}
                  onClick={() => filter(c)}
                >
                  {c || t("Tous", "All")}
                </button>
              ))}
            </div>
            <div className="row">
              {areas.map(
                (x, i) =>
                  (value.areas.includes(x) ||
                    ((!city || city === (i < 6 ? "Montréal" : "Laval")) &&
                      norm(x).includes(norm(text)))) &&
                  chip(x, x),
              )}
            </div>
          </>
        ) : (
          <div className="row">
            {interests.map(([slug, fr, en]) => chip(slug, t(fr, en)))}
          </div>
        ))}
      <div className="row">
        {step === 2 && (
          <button onClick={() => go(1)}>{t("Retour", "Back")}</button>
        )}
        <button onClick={() => next(false)}>{t("Passer", "Skip")}</button>
        <button className="btn" disabled={!value} onClick={() => next(true)}>
          {step === 1 ? t("Continuer", "Continue") : t("Enregistrer", "Save")}
        </button>
      </div>
      {demo && (
        <small>
          {t("Choix fictifs seulement", "Fictional preferences only")}
        </small>
      )}
    </section>
  );
}
