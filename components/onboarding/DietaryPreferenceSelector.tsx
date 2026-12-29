"use client";
import { useText } from "@/app/language";
import { DIETARY } from "@/lib/onboarding";
import { Tick } from "./ui";

export function DietaryPreferenceSelector({
  value,
  onChange,
}: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const t = useText();
  function toggle(id: string) {
    onChange(
      value.includes(id) ? value.filter((x) => x !== id) : [...value, id],
    );
  }
  return (
    <div
      className="ob-fieldset"
      role="group"
      aria-labelledby="ob-dietary-label"
    >
      <h3 id="ob-dietary-label" className="ob-subtitle">
        {t("Préférences alimentaires", "Dietary preferences")}{" "}
        <span className="ob-optional">{t("facultatif", "optional")}</span>
      </h3>
      <div className="ob-chips">
        {DIETARY.map((d) => {
          const active = value.includes(d.id);
          return (
            <button
              key={d.id}
              type="button"
              className={"ob-chip" + (active ? " is-selected" : "")}
              aria-pressed={active}
              onClick={() => toggle(d.id)}
            >
              {active && <Tick className="ob-chip-tick" />}
              {t(d.fr, d.en)}
            </button>
          );
        })}
        <button
          type="button"
          className={"ob-chip" + (value.length === 0 ? " is-selected" : "")}
          aria-pressed={value.length === 0}
          onClick={() => onChange([])}
        >
          {value.length === 0 && <Tick className="ob-chip-tick" />}
          {t("Aucune préférence", "No preference")}
        </button>
      </div>
      <p className="ob-hint">
        {t(
          "Ces préférences servent à personnaliser votre passeport. Elles ne sont pas des garanties alimentaires des restaurants.",
          "These preferences help personalize your passport. They are not verified dietary assurances from restaurants.",
        )}
      </p>
    </div>
  );
}
