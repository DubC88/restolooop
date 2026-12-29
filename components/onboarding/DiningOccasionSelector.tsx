"use client";
import { useText } from "@/app/language";
import { DINING } from "@/lib/onboarding";
import { Tick } from "./ui";

export function DiningOccasionSelector({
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
      aria-labelledby="ob-dining-label"
    >
      <h3 id="ob-dining-label" className="ob-subtitle">
        {t("Occasions de sortie", "Dining occasions")}{" "}
        <span className="ob-optional">{t("facultatif", "optional")}</span>
      </h3>
      <div className="ob-chips">
        {DINING.map((d) => {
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
      </div>
    </div>
  );
}
