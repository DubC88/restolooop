"use client";
import { useId, useRef, useState } from "react";
import { useText } from "@/app/language";
import { AREAS, type NominationDraft } from "@/lib/onboarding";

const CLEAN: NominationDraft = { name: "", area: "", comment: "" };

export function RestaurantNominationForm({
  value,
  onChange,
  onSubmit,
  onBack,
  onSkip,
  submitLabel,
  skipLabel,
  busy = false,
  error = "",
  status = "",
}: {
  value: NominationDraft[];
  onChange: (value: NominationDraft[]) => void;
  onSubmit: (list: NominationDraft[]) => void;
  onBack?: () => void;
  onSkip?: () => void;
  submitLabel?: string;
  skipLabel?: string;
  busy?: boolean;
  error?: string;
  status?: string;
}) {
  const t = useText();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const listId = `ob-areas-${uid}`;
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const rows = value.length ? value : [CLEAN];

  function update(index: number, patch: Partial<NominationDraft>) {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    onChange(next);
    if (rowErrors[index]) {
      setRowErrors((errors) => {
        const copy = { ...errors };
        delete copy[index];
        return copy;
      });
    }
  }
  function addRow() {
    if (rows.length >= 3) return;
    onChange([...rows, { ...CLEAN }]);
  }
  function removeRow(index: number) {
    const next = rows.filter((_, i) => i !== index);
    onChange(next.length ? next : [{ ...CLEAN }]);
    setRowErrors({});
  }
  function submit() {
    const errors: Record<number, string> = {};
    const filled = rows
      .map((row, index) => ({ row, index }))
      .filter(
        ({ row }) =>
          row.name.trim() !== "" ||
          row.area.trim() !== "" ||
          row.comment.trim() !== "",
      );
    for (const { row, index } of filled)
      if (!row.name.trim())
        errors[index] = t(
          "Indiquez le nom du restaurant ou retirez cette ligne.",
          "Enter the restaurant name or remove this row.",
        );
    setRowErrors(errors);
    const firstError = Object.keys(errors)[0];
    if (firstError !== undefined) {
      inputs.current[Number(firstError)]?.focus();
      return;
    }
    onSubmit(
      filled.map(({ row }) => ({
        name: row.name.trim(),
        area: row.area.trim(),
        comment: row.comment.trim(),
      })),
    );
  }
  return (
    <div className="ob-nominations">
      <div className="ob-nom-rows">
        {rows.map((row, i) => {
          const prefix = `ob-nom-${uid}-${i}`;
          const rowError = rowErrors[i];
          return (
            <fieldset className="ob-nom-row" key={i}>
              <legend>
                {t("Restaurant", "Restaurant")} {i + 1}
              </legend>
              <div className="ob-field">
                <label htmlFor={`${prefix}-name`}>
                  {t("Nom du restaurant", "Restaurant name")}{" "}
                  <span className="ob-optional">{t("requis", "required")}</span>
                </label>
                <input
                  id={`${prefix}-name`}
                  ref={(node) => {
                    inputs.current[i] = node;
                  }}
                  value={row.name}
                  maxLength={80}
                  autoComplete="off"
                  onChange={(e) => update(i, { name: e.target.value })}
                  aria-invalid={Boolean(rowError)}
                  aria-describedby={rowError ? `${prefix}-err` : undefined}
                  placeholder={t("Ex. Bistro du coin", "e.g. Corner Bistro")}
                />
                {rowError && (
                  <p id={`${prefix}-err`} className="ob-error" role="alert">
                    {rowError}
                  </p>
                )}
              </div>
              <div className="ob-nom-grid">
                <div className="ob-field">
                  <label htmlFor={`${prefix}-area`}>
                    {t("Quartier", "Neighbourhood")}{" "}
                    <span className="ob-optional">{t("facultatif", "optional")}</span>
                  </label>
                  <input
                    id={`${prefix}-area`}
                    list={listId}
                    value={row.area}
                    maxLength={80}
                    autoComplete="off"
                    onChange={(e) => update(i, { area: e.target.value })}
                    placeholder={t("Ex. Vimont", "e.g. Vimont")}
                  />
                </div>
                <div className="ob-field">
                  <label htmlFor={`${prefix}-comment`}>
                    {t("Commentaire", "Comment")}{" "}
                    <span className="ob-optional">{t("facultatif", "optional")}</span>
                  </label>
                  <input
                    id={`${prefix}-comment`}
                    value={row.comment}
                    maxLength={300}
                    onChange={(e) => update(i, { comment: e.target.value })}
                    placeholder={t(
                      "Un plat à essayer, une ambiance…",
                      "A dish to try, the vibe…",
                    )}
                  />
                </div>
              </div>
              {rows.length > 1 && (
                <button
                  type="button"
                  className="ob-link ob-nom-remove"
                  onClick={() => removeRow(i)}
                >
                  {t("Retirer ce restaurant", "Remove this restaurant")}
                </button>
              )}
            </fieldset>
          );
        })}
      </div>
      <datalist id={listId}>
        {AREAS.map((a) => (
          <option key={a.name} value={a.name} />
        ))}
      </datalist>
      {rows.length < 3 && (
        <button type="button" className="ob-btn ob-btn-ghost" onClick={addRow}>
          + {t("Ajouter un restaurant", "Add a restaurant")} ({rows.length}/3)
        </button>
      )}
      <p className="ob-note">
        {t(
          "Les suggestions ne créent ni partenariat ni compte restaurant. Restolooop peut les utiliser pour prioriser ses approches auprès des restaurants.",
          "Nominations are suggestions only. They don't create a partnership or restaurant account; Restolooop may use them to prioritize outreach.",
        )}
      </p>
      {error && (
        <p className="ob-error" role="alert">
          {error}
        </p>
      )}
      {status && (
        <p className="ob-success" role="status">
          {status}
        </p>
      )}
      <div className="ob-actions">
        {onBack && (
          <button type="button" className="ob-btn ob-btn-ghost" onClick={onBack}>
            {t("Retour", "Back")}
          </button>
        )}
        <div className="ob-actions-end">
          {onSkip && (
            <button
              type="button"
              className="ob-btn ob-btn-text"
              onClick={onSkip}
              disabled={busy}
            >
              {skipLabel || t("Passer pour l'instant", "Skip for now")}
            </button>
          )}
          <button
            type="button"
            className="ob-btn ob-btn-primary"
            onClick={submit}
            disabled={busy}
          >
            {busy
              ? t("Enregistrement…", "Saving…")
              : submitLabel || t("Soumettre mes suggestions", "Submit nominations")}
          </button>
        </div>
      </div>
    </div>
  );
}
