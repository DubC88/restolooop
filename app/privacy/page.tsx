"use client";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useText } from "../language";

export default function PrivacyPage() {
  const t = useText();
  const { en, toggle } = useLocale();
  const sections: { title: string; body: string[]; list?: string[] }[] = [
    {
      title: t("Ce que nous recueillons", "What we collect"),
      body: [
        t(
          "Pour créer votre passeport, Restolooop enregistre votre prénom et votre adresse courriel, qui servent aussi à vous connecter.",
          "To create your passport, Restolooop stores your first name and email address, which you also use to sign in.",
        ),
      ],
      list: [
        t(
          "Vos choix d'inscription : quartiers, types de restaurants, occasions de sortie, préférences alimentaires et budget.",
          "Your onboarding choices: neighbourhoods, restaurant types, dining occasions, dietary preferences and budget.",
        ),
        t(
          "Les restaurants que vous suggérez, avec le quartier et le commentaire facultatifs.",
          "Restaurants you nominate, with the optional neighbourhood and comment.",
        ),
        t(
          "Votre décision sur les nouvelles et découvertes (consentement facultatif), enregistrée séparément de votre compte.",
          "Your choice about news and discoveries (optional consent), stored separately from your account.",
        ),
        t(
          "Votre numéro de membre et les visites confirmées par un restaurant participant.",
          "Your member number and visits confirmed by a participating restaurant.",
        ),
      ],
    },
    {
      title: t("Ce que nous ne demandons pas", "What we don't ask for"),
      body: [
        t(
          "L'inscription ne demande ni numéro de téléphone, ni date de naissance, ni carte de crédit. L'étampe de bienvenue offerte à la création de votre passeport n'est pas une visite de restaurant et n'est jamais comptée comme telle.",
          "Signing up doesn't ask for a phone number, birthday or credit card. The welcome stamp given when your passport opens is not a restaurant visit and is never counted as one.",
        ),
      ],
    },
    {
      title: t("Pourquoi ces informations", "Why we use this information"),
      body: [
        t(
          "Vos préférences personnalisent votre passeport. Vos quartiers et vos suggestions aident l'équipe à prioriser les secteurs et les restaurants à approcher. Une suggestion ne crée ni partenariat ni compte restaurant.",
          "Your preferences personalize your passport. Your neighbourhoods and suggestions help the team prioritize which areas and restaurants to approach. A suggestion doesn't create a partnership or a restaurant account.",
        ),
        t(
          "Les visites servent uniquement à ajouter une étampe vérifiée lorsque le personnel d'un restaurant participant confirme votre achat admissible.",
          "Visits are only used to add a verified stamp when staff at a participating restaurant confirm your eligible purchase.",
        ),
      ],
    },
    {
      title: t("Vos choix", "Your choices"),
      body: [
        t(
          "Le consentement aux nouvelles est facultatif et séparé. Vous pouvez le retirer en tout temps depuis votre profil, et les invitations ne comptent que lorsqu'un ami crée un compte vérifié.",
          "Consent to news is optional and separate. You can withdraw it anytime from your profile, and referrals only count when a friend creates a verified account.",
        ),
        t(
          "Avant la création de votre compte, vos réponses restent dans votre navigateur (stockage local) et sont effacées une fois votre passeport créé. Votre choix de langue y est aussi conservé.",
          "Before your account is created, your answers stay in your browser (local storage) and are cleared once your passport is created. Your language choice is kept there too.",
        ),
      ],
    },
    {
      title: t("Vos renseignements", "Your information"),
      body: [
        t(
          "Votre compte est géré par Clerk et vos données de passeport sont hébergées par Supabase. Nous ne vendons pas vos renseignements personnels. Pour demander l'accès, la correction ou la suppression de vos données, contactez l'équipe Restolooop.",
          "Your account is managed with Clerk and your passport data is hosted with Supabase. We don't sell your personal information. To request access, correction or deletion of your data, contact the Restolooop team.",
        ),
      ],
    },
  ];
  return (
    <main className="ob-legal-page">
      <div className="ob-legal-frame">
        <div className="ob-legal-top">
          <Link href="/" aria-label="Restolooop">
            <Image
              src="/brand/logos/wordmark-green.svg"
              width={170}
              height={35}
              alt="Restolooop"
            />
          </Link>
          <div className="row">
            <button type="button" className="locale" onClick={toggle}>
              {en ? "FR" : "EN"}
            </button>
            <Link className="ob-link" href="/">
              {t("Retour", "Back")}
            </Link>
          </div>
        </div>
        <p className="ob-eyebrow">{t("Confidentialité", "Privacy")}</p>
        <h1 className="ob-title">
          {t("Politique de confidentialité", "Privacy notice")}
        </h1>
        <p className="ob-lede">
          {t(
            "Ce que Restolooop recueille pour votre passeport gourmand, et pourquoi.",
            "What Restolooop collects for your gourmand passport, and why.",
          )}
        </p>
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="ob-subtitle">{section.title}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {section.list && (
              <ul>
                {section.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
