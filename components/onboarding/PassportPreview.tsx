"use client";
import Image from "next/image";
import { useLocale, useText } from "@/app/language";
import { Stamp } from "@/app/stamp";
import { formatDay, type OnboardingState } from "@/lib/onboarding";
import { WelcomeStamp } from "./WelcomeStamp";

export function PassportCover({ gold = false }: { gold?: boolean }) {
  const t = useText();
  return (
    <span className={"cover ob-cover" + (gold ? " gold" : "")}>
      <span className="foil">
        <span>Restolooop</span>
        <small>{t("Passeport", "Passport")}</small>
        <Image
          width={180}
          height={64}
          src={"/brand/logos/ribbon-" + (gold ? "green" : "gold") + ".svg"}
          alt=""
        />
        <b>
          {gold ? t("Membre fondateur", "Founding member") : t("Standard", "Standard")}
        </b>
      </span>
    </span>
  );
}

export function PassportPreview({
  state,
  reveal = false,
}: {
  state: OnboardingState;
  reveal?: boolean;
}) {
  const t = useText();
  const { en } = useLocale();
  const name = state.firstName?.trim() || t("Membre", "Member");
  const primary = state.primary || t("À définir", "To set");
  const status = state.gold
    ? t("Membre fondateur", "Founding member")
    : t("Membre", "Member");
  const visits = state.visits.slice(0, 11);
  const slots = Math.max(8, Math.ceil((visits.length + 1) / 4) * 4);
  const empties = Math.max(0, slots - 1 - visits.length);
  return (
    <article
      className={
        "ob-passport" +
        (state.gold ? " is-gold" : "") +
        (reveal ? " is-revealing" : "")
      }
      aria-label={t(
        `Passeport gourmand de ${name}`,
        `Gourmand passport of ${name}`,
      )}
    >
      <div className="ob-passport-cover" aria-hidden="true">
        <span className="ob-passport-cover-inner">
          <Image
            src="/brand/logos/wordmark-bone.svg"
            width={156}
            height={32}
            alt=""
          />
          <Image
            className="ob-passport-cover-ribbon"
            src={
              "/brand/logos/ribbon-" + (state.gold ? "green" : "gold") + ".svg"
            }
            width={140}
            height={50}
            alt=""
          />
          <strong>{t("Passeport gourmand", "Gourmand passport")}</strong>
        </span>
      </div>
      <div className="ob-passport-page">
        <header className="ob-passport-head">
          <Image
            className="ob-passport-mark"
            src="/brand/logos/wordmark-green.svg"
            width={124}
            height={26}
            alt="Restolooop"
          />
          <span className="ob-passport-type">
            {t("Passeport gourmand", "Gourmand passport")}
          </span>
        </header>
        <dl className="ob-passport-fields">
          <div className="ob-passport-holder">
            <dt>{t("Titulaire", "Holder")}</dt>
            <dd>{name}</dd>
          </div>
          <div>
            <dt>{t("N° de membre", "Member no.")}</dt>
            <dd className="ob-serial">{state.memberNo || "RL-—"}</dd>
          </div>
          <div>
            <dt>{t("Quartier", "Neighbourhood")}</dt>
            <dd>{primary}</dd>
          </div>
          <div>
            <dt>{t("Statut", "Status")}</dt>
            <dd>{status}</dd>
          </div>
        </dl>
        <div className="ob-passport-stamps">
          <figure className="ob-stamp-slot ob-stamp-welcome">
            <WelcomeStamp animate={reveal} />
            <figcaption>
              {t("Étampe de bienvenue", "Welcome stamp")}
              <span>
                {t("Ne compte pas comme une visite", "Not a restaurant visit")}
              </span>
            </figcaption>
          </figure>
          {visits.map((v) => (
            <figure className="ob-stamp-slot" key={v.id}>
              <Stamp name={v.name} area={v.area} date={v.date} />
              <figcaption>
                {v.name}
                <span>{formatDay(v.date, en)}</span>
              </figcaption>
            </figure>
          ))}
          {Array.from({ length: empties }, (_, i) => (
            <span className="ob-stamp-empty" key={"empty-" + i} aria-hidden="true" />
          ))}
        </div>
        <footer className="ob-passport-foot">
          <span>
            {t("Délivré le", "Issued")} {formatDay(state.issued, en) || "—"}
          </span>
          <span>
            {t("Étampes de visite vérifiées", "Verified visit stamps")} :{" "}
            {state.verified}
          </span>
        </footer>
      </div>
    </article>
  );
}
