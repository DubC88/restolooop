"use client";
import Image from "next/image";
import { useText } from "@/app/language";

export function FoundingMemberCard({ gold }: { gold: boolean }) {
  const t = useText();
  return (
    <section
      className={"ob-founding" + (gold ? " is-gold" : "")}
      aria-labelledby="ob-founding-title"
    >
      <div className="ob-founding-copy">
        <p className="ob-eyebrow">{t("Membre fondateur", "Founding member")}</p>
        <h2 id="ob-founding-title" className="ob-subtitle">
          {gold
            ? t("Votre passeport est or.", "Your passport is gold.")
            : t(
                "Le statut de membre fondateur n'est pas encore attribué.",
                "Founding member status hasn't been assigned yet.",
              )}
        </h2>
        <p className="ob-body">
          {gold
            ? t(
                "Selon les données de votre compte, vous faites partie des premiers membres qui font vivre la boucle à Montréal et à Laval.",
                "Based on your account data, you're one of the first members bringing the loop to life in Montréal and Laval.",
              )
            : t(
                "Le statut est accordé pendant la campagne de lancement, selon les données réelles de votre compte : invitez un ami, et si son inscription est vérifiée, vos deux passeports passent à l'or.",
                "The status is granted during the launch campaign based on your real account data: invite a friend, and once their signup is verified, both passports turn gold.",
              )}
        </p>
      </div>
      {gold && (
        <span className="ob-founding-badge" aria-hidden="true">
          <Image
            src="/brand/logos/ribbon-green.svg"
            width={132}
            height={48}
            alt=""
          />
        </span>
      )}
    </section>
  );
}
