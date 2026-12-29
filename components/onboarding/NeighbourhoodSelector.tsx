"use client";
import { useState } from "react";
import { useText } from "@/app/language";
import { type AreaOption } from "@/lib/onboarding";
import { Tick } from "./ui";

const CITIES = ["Montréal", "Laval"] as const;

export function AreaTiles({
  primary,
  additional,
  areas,
  onChange,
  idPrefix = "ob-area",
}: {
  primary: string;
  additional: string[];
  areas: AreaOption[];
  onChange: (primary: string, additional: string[]) => void;
  idPrefix?: string;
}) {
  const t = useText();
  const [query, setQuery] = useState("");
  const norm = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f\s-]/g, "")
      .toLowerCase();
  const q = norm(query);
  const shown = areas.filter((a) => norm(a.name + " " + a.city).includes(q));
  function toggle(name: string) {
    if (name === primary) {
      const [next, ...rest] = additional;
      onChange(next || "", rest);
    } else if (additional.includes(name)) {
      onChange(
        primary,
        additional.filter((a) => a !== name),
      );
    } else if (!primary) {
      onChange(name, additional);
    } else if (additional.length < 5) {
      onChange(primary, [...additional, name]);
    }
  }
  return (
    <div className="ob-areas">
      <div className="ob-field ob-search">
        <label htmlFor={`${idPrefix}-search`}>
          {t("Chercher un quartier", "Find a neighbourhood")}
        </label>
        <input
          id={`${idPrefix}-search`}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Ex. Vimont, Rosemont…", "e.g. Vimont, Rosemont…")}
          autoComplete="off"
        />
      </div>
      {CITIES.map((city) => {
        const list = shown.filter((a) => a.city === city);
        if (!list.length) return null;
        return (
          <fieldset key={city} className="ob-area-group">
            <legend>{city}</legend>
            <div className="ob-tiles ob-area-tiles">
              {list.map((a) => {
                const isPrimary = primary === a.name;
                const isExtra = additional.includes(a.name);
                const selected = isPrimary || isExtra;
                return (
                  <button
                    key={a.name}
                    type="button"
                    className={
                      "ob-tile ob-area-tile" +
                      (isPrimary ? " is-primary" : isExtra ? " is-extra" : "")
                    }
                    aria-pressed={selected}
                    onClick={() => toggle(a.name)}
                  >
                    <span className="ob-tile-name">{a.name}</span>
                    {selected && (
                      <span className="ob-tile-tick" aria-hidden="true">
                        <Tick />
                      </span>
                    )}
                    {isPrimary && (
                      <span className="ob-tag">{t("Principal", "Primary")}</span>
                    )}
                    {isExtra && (
                      <span className="ob-tag ob-tag-extra">
                        {t("Aussi", "Also")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {!shown.length && (
        <p className="ob-hint" role="status">
          {t(
            "Aucun quartier trouvé. Effacez la recherche pour voir la liste complète.",
            "No neighbourhood found. Clear the search to see the full list.",
          )}
        </p>
      )}
      <p className="ob-hint">
        {t(
          "Un quartier principal est requis. Les autres sont facultatifs — touchez un quartier déjà choisi pour le retirer.",
          "One primary neighbourhood is required. Others are optional — tap a selected tile to remove it.",
        )}
      </p>
    </div>
  );
}

export function NeighbourhoodSelector({
  primary,
  additional,
  areas,
  onChange,
  onBack,
  onContinue,
}: {
  primary: string;
  additional: string[];
  areas: AreaOption[];
  onChange: (primary: string, additional: string[]) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const t = useText();
  return (
    <section className="ob-step">
      <header className="ob-step-head">
        <p className="ob-eyebrow">
          {t("Chapitre 1 · Découvrir", "Chapter 1 · Discover")}
        </p>
        <h1 className="ob-title">
          {t("Où voulez-vous explorer?", "Where do you want to explore?")}
        </h1>
        <p className="ob-lede">
          {t(
            "Choisissez les quartiers où vous aimeriez découvrir des restaurants locaux.",
            "Choose the neighbourhoods where you would love to discover local restaurants.",
          )}
        </p>
      </header>
      <AreaTiles
        primary={primary}
        additional={additional}
        areas={areas}
        onChange={onChange}
      />
      <p className="ob-note">
        {t(
          "Votre choix nous aide à prioriser les quartiers. Les restaurants ne sont pas encore participants partout.",
          "Your choice helps us prioritize neighbourhoods. Restaurants aren't participating everywhere yet.",
        )}
      </p>
      <div className="ob-actions">
        <button type="button" className="ob-btn ob-btn-ghost" onClick={onBack}>
          {t("Retour", "Back")}
        </button>
        <button
          type="button"
          className="ob-btn ob-btn-primary"
          onClick={onContinue}
          disabled={!primary}
        >
          {t("Continuer", "Continue")} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
