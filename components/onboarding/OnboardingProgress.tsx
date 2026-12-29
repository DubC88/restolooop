"use client";
import { useText } from "@/app/language";
import { CHAPTERS } from "@/lib/onboarding";

export function OnboardingProgress({ chapter }: { chapter: number }) {
  const t = useText();
  return (
    <div className="ob-progress">
      <p className="ob-progress-count">
        {t("Chapitre", "Chapter")} {chapter + 1} / {CHAPTERS.length} ·{" "}
        <strong>{t(CHAPTERS[chapter].fr, CHAPTERS[chapter].en)}</strong>
      </p>
      <ol
        className="ob-chapters"
        aria-label={t("Progression de l'inscription", "Onboarding progress")}
      >
        {CHAPTERS.map((c, i) => (
          <li
            key={c.en}
            className={
              i < chapter ? "is-done" : i === chapter ? "is-current" : ""
            }
            aria-current={i === chapter ? "step" : undefined}
          >
            <span className="ob-chapter-dot" aria-hidden="true" />
            <span className="ob-chapter-name">{t(c.fr, c.en)}</span>
            {i < chapter && (
              <span className="sr-only">{t("(terminé)", "(completed)")}</span>
            )}
          </li>
        ))}
      </ol>
      <div className="ob-progress-bar" aria-hidden="true">
        <i style={{ width: `${((chapter + 1) / CHAPTERS.length) * 100}%` }} />
      </div>
    </div>
  );
}
