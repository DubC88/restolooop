"use client";
import Link from "next/link";
import { useText } from "@/app/language";

const LINKS: { href: string; fr: string; en: string }[] = [
  { href: "/me/passport", fr: "Mon passeport", en: "My Passport" },
  { href: "/explore", fr: "Explorer", en: "Explore" },
  { href: "/me/preferences", fr: "Mes préférences", en: "My Preferences" },
  { href: "/me/nominations", fr: "Mes suggestions", en: "My Nominations" },
  { href: "/me/invite", fr: "Inviter des amis", en: "Invite Friends" },
  { href: "/me/profile", fr: "Profil", en: "Profile" },
];

export function MemberNav({ path }: { path: string }) {
  const t = useText();
  return (
    <nav
      className="mb-nav"
      aria-label={t("Navigation du passeport", "Passport navigation")}
    >
      <Link
        className="mb-nav-home"
        href="/me"
        aria-current={path === "/me" ? "page" : undefined}
      >
        {t("Accueil", "Home")}
      </Link>
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={path === link.href ? "page" : undefined}
        >
          {t(link.fr, link.en)}
        </Link>
      ))}
    </nav>
  );
}
