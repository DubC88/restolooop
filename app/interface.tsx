"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import Counter from "./counter";
const Pilot = dynamic(() => import("./pilot").then((m) => m.Pilot), {
  ssr: false,
});
const Login = dynamic(() => import("./login"), { ssr: false });
export const demo = process.env.NEXT_PUBLIC_RESTO_MODE === "demo";
export const Language = createContext(false);
export function useText() {
  const en = useContext(Language);
  return (fr: string, english: string) => (en ? english : fr);
}
export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <Image
      src={
        "/brand/" +
        (name === "ribbon" ? "logos/ribbon-green" : "icons/" + name) +
        ".svg"
      }
      width={size}
      height={size}
      alt=""
    />
  );
}
export function Cover({ gold = false }: { gold?: boolean }) {
  const t = useText();
  return (
    <span className={"cover " + (gold ? "gold" : "")}>
      <span className="foil">
        <span>Restolooop</span>
        <small>{t("Passeport", "Passport")}</small>
        <Image
          width={180}
          height={64}
          src={"/brand/logos/ribbon-" + (gold ? "green" : "gold") + ".svg"}
          alt=""
        />
        <b>{gold ? t("Membre fondateur", "Founding member") : "Standard"}</b>
      </span>
    </span>
  );
}
export default function Interface({
  ready,
  origin,
}: {
  ready: boolean;
  origin: string;
}) {
  const path = usePathname();
  const [en, setEn] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const english = localStorage.getItem("language") === "en";
    document.documentElement.lang = english ? "en-CA" : "fr-CA";
    if (english) queueMicrotask(() => setEn(true));
  }, []);
  const t = (fr: string, english: string) => (en ? english : fr);
  const content = <Counter key={path} path={path} origin={origin} />;
  const home = path === "/" || path === "/restaurants";
  const start = demo ? "/demo" : "/join";
  return (
    <Language.Provider value={en}>
      {demo && (
        <div className="notice">
          {t("Démo seulement · données fictives", "Demo only · fictional data")}
          <Link href="/demo">{t("Essayer la démo", "Try the demo")} ↗</Link>
        </div>
      )}
      <header>
        <div className="wrap bar">
          <Link href="/" aria-label="Restolooop">
            <Image
              className="logo"
              src="/brand/logos/wordmark-green.svg"
              width={194}
              height={40}
              alt="Restolooop"
              priority
            />
          </Link>
          {home && (
            <nav
              className={menu ? "expanded" : ""}
              onClick={() => setMenu(false)}
            >
              <Link href="/#guide">
                {t("Comment ça marche", "How it works")}
              </Link>
              <Link href="/#gold">
                {t("Membres fondateurs", "Founding members")}
              </Link>
              <Link href="/restaurants">Restaurants</Link>
            </nav>
          )}
          <div className="row">
            <button
              className="locale"
              onClick={() => {
                localStorage.setItem("language", en ? "fr" : "en");
                document.documentElement.lang = en ? "fr-CA" : "en-CA";
                setEn(!en);
              }}
            >
              {en ? "FR" : "EN"}
            </button>
            {home ? (
              <>
                <Link className="btn wide" href={start}>
                  {t("Inscription gratuite", "Join free")}
                </Link>
                <button
                  className="mobile"
                  aria-expanded={menu}
                  onClick={() => setMenu(!menu)}
                >
                  Menu
                </button>
              </>
            ) : demo ? (
              <Link href="/demo">{t("Comptoir", "Counter")}</Link>
            ) : ready ? (
              <Link href="/sign-in">{t("Connexion", "Sign in")}</Link>
            ) : null}
          </div>
        </div>
      </header>
      {home ? (
        <Landing merchant={path === "/restaurants"} />
      ) : !demo && !ready ? (
        <main className="wrap narrow">
          <h2>{t("Pilote en attente", "Pilot on hold")}</h2>
          <p>
            {t(
              "La connexion sécurisée et la base de données doivent être configurées.",
              "Secure sign-in and the database still need configuration.",
            )}
          </p>
          <code>RL-SETUP</code>
          <Link className="btn" href={path}>
            {t("Réessayer", "Retry")}
          </Link>
        </main>
      ) : !demo && path.startsWith("/sign-in") ? (
        <Login en={en} />
      ) : demo ? (
        content
      ) : (
        <Pilot en={en}>{content}</Pilot>
      )}
    </Language.Provider>
  );
}
function Landing({ merchant }: { merchant: boolean }) {
  const t = useText();
  const start = merchant
    ? demo
      ? "/dashboard"
      : "/restaurants/start"
    : demo
      ? "/demo"
      : "/join";
  const [taste, choose] = useState("");
  return (
    <main>
      <section className="wrap hero">
        <div className="intro">
          <div className="eyebrow">
            <i /> Montréal & Laval
          </div>
          <h1 className={merchant ? "merchant" : ""}>
            {merchant ? (
              t(
                "Transformez vos clients de passage en habitués.",
                "Turn first-time visitors into regulars.",
              )
            ) : (
              <>
                {" "}
                {t("Votre ville a", "Your city tastes better")}{" "}
                <em>{t("du goût.", "with a Passport.")}</em>
              </>
            )}
          </h1>
          <p>
            {merchant
              ? t(
                  "Une carte de fidélité locale. Validez les achats à la caisse et suivez les retours.",
                  "A local loyalty card. Verify purchases at the counter and track repeat visits.",
                )
              : t(
                  "Découvrez les restos de Montréal et de Laval. Faites valider vos achats et accumulez des étampes chez les restos participants.",
                  "Discover restaurants in Montréal and Laval. Collect stamps on eligible purchases at participating spots.",
                )}
          </p>
          <Link className="btn primary" href={start}>
            {merchant
              ? t("Espace restaurant", "Restaurant workspace")
              : t("Obtenir mon passeport gratuit", "Get my free Passport")}{" "}
            <span>→</span>
          </Link>
          <div className="reassure">
            <Icon name="check-circle" size={19} />
            {merchant
              ? t(
                  "Pilote sans frais. Aucune carte requise.",
                  "Unbilled pilot. No card required.",
                )
              : t(
                  "Gratuit. Aucune carte de crédit requise.",
                  "Free to join. No credit card needed.",
                )}
          </div>
        </div>
        <div className="art" aria-hidden="true">
          <svg className="trail" viewBox="0 0 600 550">
            <path
              d="M5 405C-32 211 231 27 444 66S656 472 407 487Q258 501 235 419"
              stroke="#B99138"
              strokeWidth="2"
              fill="none"
              strokeDasharray="6 7"
            />
          </svg>
          {demo && (
            <>
              <div className="print pasta" />
              <div className="print dessert" />
            </>
          )}
          <div className="tilt">
            <Cover />
          </div>
          <svg className="seal" viewBox="0 0 130 130">
            <defs>
              <path id="ring" d="M15,65a50,50 0 1,1 100,0a50,50 0 1,1 -100,0" />
            </defs>
            <circle cx="65" cy="65" r="62" />
            <circle cx="65" cy="65" r="43" />
            <text>
              <textPath href="#ring" textLength="311">
                {" "}
                MONTRÉAL ✦ LAVAL ✦ MONTRÉAL ✦ LAVAL ✦
              </textPath>
            </text>
            <path d="M37 57h48v8q0 23-24 23T37 65zM85 59q24-3 10 13l-12 3M47 49q5-5 0-11M60 49q5-5 0-11M73 49q5-5 0-11M33 91h58" />
          </svg>
        </div>
      </section>
      <div className="strip">
        {[
          "Villeray",
          "Mile End",
          "Chomedey",
          "Rosemont",
          "Verdun",
          "Sainte-Rose",
          "Le Plateau",
        ].map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      <section className="wrap block" id="guide">
        <h2>{t("Comment ça marche", "How it works")}</h2>
        <div className="thirds">
          {[
            t("Découvrez.", "Discover."),
            t("Savourez.", "Dine."),
            t("Recommencez.", "Repeat."),
          ].map((s, i) => (
            <article key={s}>
              {demo && (
                <Image
                  width={450}
                  height={270}
                  alt=""
                  src={"/brand/" + ["06", "04", "07"][i] + ".jpg"}
                />
              )}
              <h3>{s}</h3>
              <p>
                {
                  [
                    t(
                      "Ouvrez votre passeport et choisissez un resto.",
                      "Open your Passport and choose a spot.",
                    ),
                    t(
                      "Montrez votre code à la caisse après un achat admissible.",
                      "Show your code at checkout after an eligible purchase.",
                    ),
                    t(
                      "Remplissez votre carte pour obtenir une récompense locale.",
                      "Fill your card for a local reward.",
                    ),
                  ][i]
                }
              </p>
            </article>
          ))}
        </div>
        {merchant ? (
          <p>
            {t(
              "Tarifs proposés après le pilote",
              "Proposed pricing after pilot",
            )}{" "}
            · 29 $ CA / {t("mois au lancement, puis", "month at launch, then")}{" "}
            39 $ CA · 0 % commission
          </p>
        ) : (
          <p>
            {t(
              "L’inscription réserve votre place sur la liste d’attente. Votre passeport s’ouvre dès votre inscription.",
              "Signup reserves your waitlist place. Your Passport opens immediately.",
            )}
          </p>
        )}
      </section>
      {!merchant && (
        <section className="wrap cravings">
          <h2>{t("Qu’est-ce qui vous tente?", "What are you craving?")}</h2>
          <div className="thirds">
            {["brunch", "bowls", "desserts"].map((x, j) => (
              <button
                key={x}
                aria-pressed={taste === x}
                onClick={() => {
                  if (taste === x) {
                    choose("");
                    sessionStorage.removeItem("taste");
                  } else {
                    choose(x);
                    sessionStorage.setItem("taste", x);
                  }
                }}
              >
                {demo && (
                  <Image
                    src={"/brand/" + ["06", "16", "07"][j] + ".jpg"}
                    alt=""
                    width={400}
                    height={440}
                  />
                )}
                <h3>
                  {taste === x ? "✓ " : ""}
                  {["Brunch", t("Bols", "Bowls"), "Desserts"][j]}
                </h3>
              </button>
            ))}
          </div>
          {taste && (
            <Link className="btn" href={demo ? "/onboarding" : "/join"}>
              {t("Modifier mes choix", "Edit my choices")} →
            </Link>
          )}
        </section>
      )}
      <section className="ticket" id="gold">
        <div className="wrap">
          <div>
            <h2>
              {t(
                "Un ami, deux passeports or.",
                "Two friends. Two Gold Passports.",
              )}
            </h2>
            <p>
              {t(
                "Pendant la campagne, invitez un nouvel ami avec votre lien. Vos deux inscriptions doivent être vérifiées.",
                "During the campaign, invite a new friend through your link. Both signups must be verified.",
              )}
            </p>
            <Link className="btn light" href={start}>
              {t("Ouvrir mon passeport", "Open my Passport")} →
            </Link>
          </div>
          <Cover gold />
        </div>
      </section>
      <footer className="wrap block">
        <h2>{t("Questions fréquentes", "Common questions")}</h2>
        {[
          [
            t("Est-ce gratuit?", "Is it free?"),
            t(
              "Oui, aucune carte de crédit requise.",
              "Yes, no credit card needed.",
            ),
          ],
          [
            t("Où puis-je l’utiliser?", "Where can I use it?"),
            t(
              "Chez les participants de Montréal et de Laval.",
              "At participating Montréal and Laval locations.",
            ),
          ],
          [
            t("Comment obtenir une étampe?", "How do I get a stamp?"),
            t(
              "Le personnel doit confirmer votre achat.",
              "Staff must confirm your purchase.",
            ),
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            {a}
          </details>
        ))}
        <Link href="/restaurants">
          {t("Vous avez un restaurant?", "Own a restaurant?")} →
        </Link>
      </footer>
    </main>
  );
}
