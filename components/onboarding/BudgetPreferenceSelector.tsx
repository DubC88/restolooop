"use client";
import { useText } from "@/app/language";
import { BUDGET } from "@/lib/onboarding";
import { Tick } from "./ui";

export function BudgetPreferenceSelector({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useText();
  return (
    <div className="ob-fieldset" role="group" aria-labelledby="ob-budget-label">
      <h3 id="ob-budget-label" className="ob-subtitle">
        {t("Budget", "Budget")}{" "}
        <span className="ob-optional">{t("facultatif", "optional")}</span>
      </h3>
      <div className="ob-chips">
        {BUDGET.map((b) => {
          const active = value === b.id;
          return (
            <button
              key={b.id}
              type="button"
              className={"ob-chip" + (active ? " is-selected" : "")}
              aria-pressed={active}
              onClick={() => onChange(active ? "" : b.id)}
            >
              {active && <Tick className="ob-chip-tick" />}
              {t(b.fr, b.en)}
            </button>
          );
        })}
        <button
          type="button"
          className={"ob-chip" + (value === "" ? " is-selected" : "")}
          aria-pressed={value === ""}
          onClick={() => onChange("")}
        >
          {value === "" && <Tick className="ob-chip-tick" />}
          {t("Aucune préférence", "No preference")}
        </button>
      </div>
    </div>
  );
}
