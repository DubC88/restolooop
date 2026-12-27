"use client";
import { Preferences } from "./preferences";
import { Stamp } from "./stamp";
import dynamic from "next/dynamic";
import { LiveContext, type Live } from "./signals";
const Listener = dynamic(() => import("./pilot").then((m) => m.Listener), {
  ssr: false,
});
import Management from "./management";
import Link from "next/link";
import { useEffect, useState, useRef, useContext, useCallback } from "react";
import Image from "next/image";
import { Cover, Language, Icon, useText, demo } from "./interface";
type Venue = {
  id: string;
  name: string;
  area: string;
  city: string;
  photo?: string;
  code: string;
  role?: string;
};
type Space = {
  live?: Live;
  venues: Venue[];
  pair?: string;
  member?: number;
  admin?: boolean;
};
type RequestRow = {
  id: string;
  ref: string;
  status: string;
  purpose: string;
  expires: string;
  terms: string[];
  reward: string[];
};
type Visit = {
  id: string;
  date: string;
  name: string;
  area: string;
  reversed: string;
  cycle: number;
};
type Card = RequestRow & {
  brands: number;
  serial: number;
  gold: boolean;
  saved: boolean;
  enrolled: boolean;
  version: number;
  token?: string;
  progress: number;
  target: number;
  history: Visit[];
  wallet: RequestRow[];
};
type Cohort = { eligible: number; excluded: number; returned: number };
type Report = {
  repeat: number;
  retention: Cohort;
  retention30: Cohort;
  visits: number;
  diners: number;
  today: number;
  issued: number;
  used: number;
};
export async function rpc<T>(
  op: string,
  loc = "",
  arg = "",
  detail = "",
  payload: Record<string, string> = {},
): Promise<T> {
  const res = await fetch("/api/counter", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ op, loc, arg, detail, payload }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error + " · " + data.incident);
  return data;
}
function Code({ text }: { text: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    import("qrcode").then((q) => {
      if (active && canvas.current)
        q.toCanvas(canvas.current, text, { width: 960, margin: 4 });
    });
    return () => {
      active = false;
    };
  }, [text]);
  return <canvas ref={canvas} className="qr" aria-label="QR" />;
}
function Camera({
  scan,
  close,
}: {
  scan: (v: string) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const t = useText();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true,
      stop: undefined | (() => void);
    import("@zxing/browser")
      .then(async ({ BrowserQRCodeReader }) => {
        if (!active) return;
        const control = await new BrowserQRCodeReader().decodeFromVideoDevice(
          undefined,
          ref.current!,
          (result) => {
            if (active && result) {
              active = false;
              scan(result.getText());
              close();
            }
          },
        );
        stop = () => control.stop();
        if (!active) stop();
      })
      .catch(() => setFailed(true));
    return () => {
      active = false;
      stop?.();
    };
  }, [close, scan]);
  return (
    <div>
      {failed ? (
        <p>
          {t(
            "Caméra indisponible. Utilisez la liste.",
            "Camera unavailable. Use the queue.",
          )}
        </p>
      ) : (
        <video muted playsInline ref={ref} />
      )}
      <button onClick={close}>{t("Fermer", "Close")}</button>
    </div>
  );
}
export default function Counter({
  path,
  origin,
}: {
  path: string;
  origin: string;
}) {
  const t = useText();
  const [space, setSpace] = useState<Space>(),
    [index, setIndex] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [page, setPage] = useState(path),
    [pair, setPair] = useState(false);
  const first = useRef(false);
  const handle = useCallback(
    (err: Error) => {
      if (err.message.startsWith("login")) {
        window.location.replace("/sign-in?next=" + encodeURIComponent(path));
        return;
      }
      setError(err.message);
    },
    [path],
  );
  useEffect(() => {
    if (first.current) return;
    first.current = true;
    const key = location.hash.slice(1);
    const pairing = demo && path === "/pair" && key;

    rpc<Space>(pairing ? "pair" : "init", "", pairing || "")
      .then((s) => {
        const idx = s.venues.findIndex((v) => v.code === path.split("/")[2]);
        if (path.startsWith("/q/") && idx < 0) throw Error("expired");
        const roleIdx =
          path === "/dashboard"
            ? s.venues.findIndex((v) => v.role === "owner")
            : path === "/staff"
              ? s.venues.findIndex((v) => v.role)
              : -1;
        setIndex(Math.max(0, idx, roleIdx));
        setSpace(s);
        if (pairing) {
          setPage("/staff");
          history.replaceState(null, "", "/staff");
        }
      })
      .catch(handle);
  }, [handle, path]);
  const v = space?.venues[index];
  const reset = async (arg: string) => {
    if (
      !confirm(
        t(
          "Recommencer cette démo pour tous les appareils jumelés?",
          "Restart this demo for all paired devices?",
        ),
      )
    )
      return;
    setBusy(true);
    try {
      await rpc("reset", "", arg);
      location.replace("/demo");
    } catch (e) {
      handle(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const roles = [
    ["/me/passport", t("Client", "Diner")],
    ["/staff", t("Caisse", "Cashier")],
    ["/dashboard", t("Propriétaire", "Owner")],
    ["/admin", t("Révision", "Review")],
    ["/demo", t("Vue double", "Split view")],
  ];
  const diner =
    page === "/onboarding" ||
    page.startsWith("/invite/") ||
    page.startsWith("/me") ||
    page.startsWith("/q/") ||
    page === "/explore";
  const links = [
    ["/explore", "compass", t("Explorer", "Explore")],
    ["/me/saved", "bookmark", t("Favoris", "Saved")],
    ["/me/passport", "ribbon", t("Passeport", "Passport")],
    ["/me/rewards", "gift", t("Récompenses", "Rewards")],
    ["/me", "user", t("Profil", "Profile")],
  ];
  const split = demo && page === "/demo";
  return (
    <main className="wrap workspace">
      {demo && (
        <div className="toolbar">
          <div className="row">
            {roles.map(([url, label]) => (
              <a
                key={url}
                className={page === url ? "selected" : ""}
                href={url}
              >
                {label}
              </a>
            ))}
          </div>
          <div className="row">
            <button onClick={() => setPair(!pair)}>
              {t("Jumeler", "Pair")} ↗
            </button>
            <select
              disabled={busy}
              aria-label={t("Scénario", "Scenario")}
              value=""
              onChange={(e) => reset(e.target.value)}
            >
              <option disabled value="">
                {t("Rejouer", "Restart")}
              </option>
              <option value="four">4 / 5</option>
              <option value="zero">0 / 5</option>
              <option value="gold">Gold</option>
            </select>
          </div>
        </div>
      )}
      {pair && space?.pair && (
        <div className="panel center">
          <h3>
            {t(
              "Ouvrez la caisse sur un autre appareil",
              "Open checkout on another device",
            )}
          </h3>
          <Code text={origin + "/pair#" + space.pair} />
          <a href={origin + "/pair#" + space.pair}>
            {t("Lien de jumelage", "Pairing link")}
          </a>
        </div>
      )}
      {!demo && space && (
        <div className="row">
          <Link href="/restaurants/start">
            {t("Configurer mon restaurant", "Set up my restaurant")}
          </Link>
          {space.venues.some((v) => v.role) && (
            <Link href="/staff">{t("Caisse", "Checkout")}</Link>
          )}
          {space.venues.some((v) => v.role === "owner") && (
            <Link href="/dashboard">{t("Tableau de bord", "Dashboard")}</Link>
          )}
          {space.admin && <Link href="/admin">Admin</Link>}
        </div>
      )}
      {!demo &&
        space &&
        (page === "/restaurants/start" ||
          (page === "/admin" && space.admin)) && (
          <Management admin={page === "/admin"} />
        )}
      {diner && (
        <nav className="tabs">
          {links.map(([url, icon, label]) => (
            <a
              key={url}
              aria-current={page === url ? "page" : undefined}
              href={url}
            >
              <Icon name={icon} />
              {label}
            </a>
          ))}
        </nav>
      )}
      {error && (
        <div role="alert" className="alert">
          {error.startsWith("expired")
            ? t("Lien expiré.", "Expired link.")
            : t(
                "Accès indisponible. Vérifiez votre connexion.",
                "Access unavailable. Check your connection.",
              )}{" "}
          <code>{error.slice(-8)}</code>{" "}
          <button onClick={() => location.reload()}>
            {t("Réessayer", "Retry")}
          </button>
        </div>
      )}
      {!space && !error && (
        <p role="status">{t("Ouverture du passeport…", "Opening Passport…")}</p>
      )}
      {space && !demo && !space.member && (diner || page === "/join") ? (
        <div className="panel">
          <h2>{t("Créer mon passeport", "Create my Passport")}</h2>
          <button
            className="btn"
            onClick={() =>
              rpc<Space>(
                "join",
                "",
                path.startsWith("/invite/") ? path.split("/")[2] : "",
              )
                .then((s) => {
                  setSpace(s);
                  setPage(
                    path.startsWith("/q/") ? "/me/passport" : "/onboarding",
                  );
                })
                .catch(handle)
            }
          >
            {t(
              "Accepter les conditions et rejoindre la liste",
              "Accept terms and join waitlist",
            )}
          </button>
        </div>
      ) : space && !v ? (
        <h3>
          {t("Aucun restaurant actif", "No active restaurants")} ·{" "}
          {space.member}
        </h3>
      ) : (
        v &&
        space && (
          <>
            {page === "/explore" ? (
              <Explore
                venues={space.venues}
                open={(idx) => {
                  setIndex(idx);
                  setPage("/me/passport");
                }}
              />
            ) : (
              <>
                <div className="heading">
                  <div>
                    <div className="eyebrow">
                      {v.area} · {v.city}
                    </div>
                    <h2>{v.name}</h2>
                  </div>
                  {space.venues.length > 1 && (
                    <select
                      value={index}
                      aria-label="Restaurant"
                      onChange={(e) => setIndex(+e.target.value)}
                    >
                      {space.venues.map((item, idx) => (
                        <option key={item.id} value={idx}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <LiveContext.Provider value={space.live ?? null}>
                  <div key={v.id} className={split ? "split" : "single"}>
                    {page === "/onboarding" ? (
                      <Preferences loc={v.id} />
                    ) : (
                      (split || diner || page === "/join") && (
                        <Diner v={v} page={page} origin={origin} />
                      )
                    )}
                    {(split || page === "/staff") && <Staff v={v} />}
                    {page === "/dashboard" && <Owner v={v} origin={origin} />}
                    {page === "/admin" && <Review v={v} />}
                    {!diner &&
                      !split &&
                      !["/staff", "/dashboard", "/admin", "/join"].includes(
                        page,
                      ) && (
                        <Link href="/">
                          {t("Retour à l’accueil", "Return home")}
                        </Link>
                      )}
                  </div>
                </LiveContext.Provider>
              </>
            )}
          </>
        )
      )}
    </main>
  );
}
function Explore({
  venues,
  open,
}: {
  venues: Venue[];
  open: (i: number) => void;
}) {
  const [q, setQ] = useState(""),
    t = useText();
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f-]/g, "")
      .toLowerCase();
  const list = venues.filter((v) =>
    clean(v.name + v.area + v.city).includes(clean(q)),
  );
  return (
    <section className="block">
      <h2>{t("Explorer", "Explore")}</h2>
      <label>
        {t("Restaurant ou quartier", "Restaurant or neighbourhood")}
        <input value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="thirds">
        {list.map((v) => (
          <button key={v.id} onClick={() => open(venues.indexOf(v))}>
            {demo && v.photo && (
              <Image
                width={400}
                height={250}
                src={"/brand/" + v.photo + ".jpg"}
                alt=""
              />
            )}
            <h3>{v.name}</h3>
            {v.area} · {v.city}
          </button>
        ))}
      </div>
      {!list.length && (
        <button onClick={() => setQ("")}>
          {t("Aucun résultat. Effacer", "No results. Clear")}
        </button>
      )}
    </section>
  );
}
function useOperation() {
  const [busy, set] = useState(false),
    [error, fail] = useState("");
  const lock = useRef(false);
  const t = useText();
  const run = useCallback(async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    set(true);
    try {
      await fn();
      fail("");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      set(false);
      lock.current = false;
    }
  }, []);
  const message = error && (
    <div className="alert" role="alert">
      {error.startsWith("repeat")
        ? t(
            "Visite récente. Vérifiez avec le responsable.",
            "Recent visit. Check with a manager.",
          )
        : error.startsWith("denied")
          ? t("Accès refusé", "Access denied")
          : t(
              "Résultat inconnu. Vérifiez la connexion et le reçu avant de réessayer.",
              "Unknown outcome. Check connection and receipt before retrying.",
            )}{" "}
      <code>{error.includes(" · ") ? error.slice(-8) : "RL-OFFLINE"}</code>
    </div>
  );
  return { busy, run, message };
}
function useRefresh(refresh: () => void, poll: boolean) {
  useEffect(() => {
    const id = setTimeout(refresh, 0);
    const timer = poll ? setInterval(refresh, 3000) : undefined;
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      clearInterval(timer);
      clearTimeout(id);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [refresh, poll]);
}
function Receipt({ r }: { r: RequestRow }) {
  const t = useText();
  const labels: Record<string, string> = {
    approved:
      r.purpose === "visit"
        ? t("Visite confirmée", "Visit confirmed")
        : t("Récompense utilisée", "Reward redeemed"),
    cancelled: t("Annulée", "Cancelled"),
    rejected: t("Refusée", "Rejected"),
    expired: t("Code expiré", "Code expired"),
  };
  return (
    <p className="receipt" role="status">
      {labels[r.status]} · <code>{r.ref}</code>
    </p>
  );
}
function Diner({
  v,
  page,
  origin,
}: {
  v: Venue;
  page: string;
  origin: string;
}) {
  const { run, message, busy } = useOperation(),
    t = useText(),
    i = Number(useContext(Language));
  const [c, set] = useState<Card>(),
    [book, flip] = useState(false),
    [invite, link] = useState("");
  const [now, tick] = useState(0);
  const first = useRef(true);
  const action = useCallback(
    (op: string, arg = "") =>
      run(async () => {
        const data = await rpc<Card>(op, v.id, arg);
        set((old) => ({
          ...data,
          token: data.token || (old?.id === data.id ? old?.token : undefined),
        }));
        first.current = false;
        tick(Date.now());
      }),
    [run, v.id],
  );
  const refresh = useCallback(
    () =>
      action(
        first.current && demo && ["/demo", "/me/passport"].includes(page)
          ? "open"
          : "card",
      ),
    [page, action],
  );
  const pending = c?.status === "pending";
  const live = useContext(LiveContext);
  useRefresh(refresh, pending);
  useEffect(() => {
    if (pending) {
      const id = setInterval(() => tick(Date.now()), 1000);
      return () => clearInterval(id);
    }
  }, [pending]);
  if (!c)
    return (
      <div className="panel">
        {message || "…"}
        <button onClick={refresh}>{t("Actualiser", "Refresh")}</button>
      </div>
    );
  const remaining = Math.max(
    0,
    Math.ceil((Date.parse(c.expires) - now) / 1000),
  );
  const valid = c.history.filter((x) => !x.reversed);
  const reward = c.wallet.find((w) => w.status === "available");
  const latest = valid.at(-1);
  const wallet = page === "/me/rewards";
  if (page === "/me" || page === "/me/invites")
    return (
      <section className="panel">
        <h3>
          {t("Mon profil", "My profile")} · #{c.serial}
        </h3>
        <Cover gold={c.gold} />
        <Link className="btn" href="/onboarding">
          {t("Modifier mes préférences", "Edit preferences")}
        </Link>
        <h3>
          {t("Un ami, deux passeports or.", "Two friends. Two Gold Passports.")}
        </h3>
        {demo ? (
          <p>
            {t(
              "Utilisez le scénario Gold pour voir une invitation qualifiée.",
              "Use the Gold scenario to see a qualified referral.",
            )}
          </p>
        ) : (
          <>
            <button
              className="btn"
              onClick={() =>
                run(async () =>
                  link(
                    origin +
                      "/invite/" +
                      (await rpc<{ invite: string }>("invite", v.id)).invite,
                  ),
                )
              }
            >
              {t("Créer un lien", "Create link")}
            </button>
            {invite && (
              <input
                readOnly
                value={invite}
                onFocus={(e) => e.target.select()}
              />
            )}
          </>
        )}
        {message}
      </section>
    );
  if (page === "/me/saved" && !c.saved)
    return (
      <div className="panel">
        <p>
          {t(
            "Ce resto ne figure pas dans vos favoris.",
            "This spot isn’t saved.",
          )}
        </p>
        <button className="btn" onClick={() => action("save", "yes")}>
          {t("Ajouter aux favoris", "Save restaurant")}
        </button>
      </div>
    );
  return (
    <section className="panel diner">
      {live && pending && (
        <Listener
          live={live}
          topic={"member:" + live.actor}
          refresh={refresh}
        />
      )}
      <div className="between">
        <small>
          {t("Mon passeport", "My Passport")} · #
          {String(c.serial).padStart(5, "0")}
        </small>
        <button
          aria-pressed={c.saved}
          aria-label={t("Favoris", "Saved")}
          onClick={() => action("save", c.saved ? "no" : "yes")}
        >
          <Icon name="bookmark" />
          {c.saved ? "✓" : ""}
        </button>
      </div>
      {message}
      {page === "/me/passport" && (
        <button className="link" onClick={() => flip(!book)}>
          {book
            ? t("Voir la carte", "Show card")
            : t("Voir la couverture", "See cover")}
        </button>
      )}
      {book && (
        <button className="book" onClick={() => flip(false)}>
          <Cover gold={c.gold} />
        </button>
      )}
      {!wallet && (
        <>
          <div className="between">
            <h3>{c.reward[i]}</h3>
            <strong>
              {c.progress}/{c.target}
            </strong>
          </div>
          <div className="stamps">
            {Array.from({ length: Math.min(c.target, 12) }, (_, j) => (
              <span className={j < c.progress ? "earned" : ""} key={j}>
                {j < c.progress ? "✓" : j + 1}
              </span>
            ))}
          </div>
          <p>{c.terms[i]}</p>
        </>
      )}
      {c.status && !pending && <Receipt r={c} />}
      {latest && c.wallet.length > 0 && <Stamp {...latest} />}
      {c.wallet.length > 0 && (
        <div className="reward">
          <Icon name="gift" />
          <b>
            {t("Carte complétée", "Completed card")} · {c.target}/{c.target}
          </b>
        </div>
      )}
      {c.wallet.map((w) => (
        <div key={w.id} className="benefit">
          <h3>{w.reward[i]}</h3>
          <p>
            {
              (
                {
                  available: t("Disponible", "Available"),
                  used: t("Utilisée", "Used"),
                  expired: t("Expirée", "Expired"),
                  revoked: t("Révoquée", "Revoked"),
                } as Record<string, string>
              )[w.status]
            }{" "}
            ·{" "}
            {new Date(Date.parse(w.expires) - 1).toLocaleDateString(
              i ? "en-CA" : "fr-CA",
              { timeZone: "America/Toronto" },
            )}
          </p>
          {!pending && w.status === "available" && (
            <button
              className="btn"
              disabled={busy}
              onClick={() => action("redeem", w.id)}
            >
              {t("Présenter le code", "Show code")}
            </button>
          )}
        </div>
      ))}
      {wallet && !c.wallet.length && (
        <p>{t("Aucune récompense pour le moment.", "No rewards yet.")}</p>
      )}
      {pending ? (
        <div className="present">
          <div>
            {c.token && remaining > 0 ? (
              <Code text={c.token} />
            ) : (
              <button
                className="link"
                onClick={() =>
                  action(c.purpose, c.purpose === "redeem" ? reward?.id : "")
                }
              >
                {t("Renouveler le code", "Refresh code")}
              </button>
            )}
          </div>
          <div>
            <b>
              {c.purpose === "visit"
                ? t("Validation de visite", "Visit validation")
                : t("Utiliser la récompense", "Redeem reward")}
            </b>
            <code>{c.ref}</code>
            <p>
              {remaining} s · {t("En attente", "Waiting")}
            </p>
            <button
              className="link"
              disabled={busy}
              onClick={() => action("cancel", c.id)}
            >
              {t("Annuler", "Cancel")}
            </button>
          </div>
        </div>
      ) : (
        !wallet && (
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              action(c.enrolled ? "visit" : "enroll", String(c.version))
            }
          >
            {c.enrolled
              ? t("Faire valider ma visite", "Validate my visit")
              : t("Accepter les conditions", "Accept terms")}
          </button>
        )
      )}
      <details>
        <summary>
          {t("Étampes vérifiées", "Verified stamps")} · {valid.length}
        </summary>
        {c.history.map((h) => (
          <div className="dated" key={h.id}>
            <Stamp {...h} />
            <b>{h.name}</b> · {h.area} · {h.date}{" "}
            {h.reversed ? t("Annulée", "Reversed") : ""}
          </div>
        ))}
      </details>
      <details>
        <summary>{t("Découvertes", "Discovery")}</summary>
        <div className="badges">
          {[1, 3, 5, 10, 25, 50].map((n, j) => (
            <div key={n} className={n <= c.brands ? "" : "locked"}>
              <Image
                src={"/brand/achievements/" + n + ".svg"}
                width={80}
                height={80}
                alt={String(n)}
              />
              {
                [
                  t("Première bouchée", "First Bite"),
                  t("Exploration locale", "Local Explorer"),
                  t("Chasse aux saveurs", "Food Hunter"),
                  t("Expert du quartier", "Neighbourhood Expert"),
                  t("Initié gourmand", "Culinary Insider"),
                  t("Légende de la ville", "City Legend"),
                ][j]
              }
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
function Staff({ v }: { v: Venue }) {
  const { run, busy, message } = useOperation(),
    t = useText(),
    i = Number(useContext(Language));
  const live = useContext(LiveContext);
  const [queue, list] = useState<RequestRow[]>([]),
    [r, show] = useState<RequestRow>(),
    [camera, set] = useState(false);
  const refresh = useCallback(
    () =>
      run(async () =>
        list((await rpc<{ queue: RequestRow[] }>("queue", v.id)).queue),
      ),
    [run, v.id],
  );
  useRefresh(refresh, !r);
  const action = useCallback(
    (op: string, arg: string) =>
      run(async () => show(await rpc<RequestRow>(op, v.id, arg))),
    [v.id, run],
  );
  const close = useCallback(() => set(false), []),
    scan = useCallback((s: string) => action("scan", s), [action]);
  return (
    <section className="panel staff">
      {live && !r && (
        <Listener live={live} topic={"queue:" + v.id} refresh={refresh} />
      )}
      <small>
        {t("Mode caisse", "Counter mode")} · {v.name}
      </small>
      {message}
      {r ? (
        r.status === "pending" ? (
          <>
            <h3>{t("Comparez le code", "Match the code")}</h3>
            <code className="big">{r.ref}</code>
            <p>{r.purpose === "visit" ? r.terms[i] : r.reward[i]}</p>
            <button
              className="btn"
              disabled={busy}
              onClick={() => action("approve", r.id)}
            >
              {r.purpose === "visit"
                ? t("Confirmer la visite", "Confirm visit")
                : t("Confirmer l’utilisation", "Confirm redemption")}
            </button>
            <div className="between">
              <button disabled={busy} onClick={() => show(undefined)}>
                {t("Retour", "Back")}
              </button>
              <button disabled={busy} onClick={() => action("reject", r.id)}>
                {t("Refuser", "Reject")}
              </button>
            </div>
          </>
        ) : (
          <>
            <Receipt r={r} />
            <button className="btn" onClick={() => show(undefined)}>
              {t("Prochain client", "Next customer")}
            </button>
          </>
        )
      ) : (
        <>
          <h3>{t("Valider un achat", "Verify a purchase")}</h3>
          {camera ? (
            <Camera scan={scan} close={close} />
          ) : (
            <button className="btn" onClick={() => set(true)}>
              <Icon name="scan" size={28} />
              {t("Scanner le code", "Scan code")}
            </button>
          )}
          <div className="between">
            <b>{t("Demandes en attente", "Pending requests")}</b>
            <button onClick={refresh}>{t("Actualiser", "Refresh")}</button>
          </div>
          {!queue.length && (
            <p>{t("Aucune demande active.", "No active requests.")}</p>
          )}
          {queue.map((q) => (
            <button
              className="queue"
              disabled={busy}
              key={q.id}
              onClick={() => action("view", q.id)}
            >
              <code>{q.ref}</code>{" "}
              {q.purpose === "visit"
                ? t("Visite", "Visit")
                : t("Récompense", "Reward")}{" "}
              →
            </button>
          ))}
          <p>
            {t(
              "Comparez le code. Vérifiez l’achat. Confirmez une seule fois.",
              "Match the code. Check the purchase. Confirm once.",
            )}
          </p>
        </>
      )}
    </section>
  );
}
async function downloadQR(url: string, format: "svg" | "png", label: string) {
  const q = await import("qrcode");
  const a = document.createElement("a");
  a.download = label + "." + format;
  if (format === "svg")
    a.href =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(await q.toString(url, { type: "svg", margin: 4 }));
  else a.href = await q.toDataURL(url, { width: 1800, margin: 4 });
  a.click();
}
function Owner({ v, origin }: { v: Venue; origin: string }) {
  const t = useText(),
    { run, message } = useOperation();
  const [staffId, identify] = useState("");
  const [days, period] = useState("30"),
    [report, set] = useState<Report>(),
    [sign, print] = useState(false);
  const refresh = useCallback(
    () => run(async () => set(await rpc<Report>("report", v.id, days))),
    [days, run, v.id],
  );
  useRefresh(refresh, false);
  const [size, resize] = useState("4in 6in");
  const url = origin + "/q/" + v.code;
  const retention = (c: Cohort) =>
    (c.eligible
      ? Math.round((100 * c.returned) / c.eligible) +
        "% (" +
        c.returned +
        "/" +
        c.eligible +
        ")"
      : t("Données insuffisantes", "Insufficient data")) +
    " · " +
    c.excluded +
    t(" exclus", " excluded");
  const rows = report && [
    [t("Visites aujourd’hui", "Visits today"), report.today],
    [t("Visites", "Visits"), report.visits],
    [t("Clients distincts", "Distinct diners"), report.diners],
    [t("Récompenses émises", "Rewards issued"), report.issued],
    [t("Utilisées", "Redeemed"), report.used],
    [
      t(
        "Clients avec au moins deux visites",
        "Diners with at least two visits",
      ),
      report.repeat,
    ],
    [t("Retour à 7 jours", "7-day return"), retention(report.retention)],
    [
      t(
        "Retour à 30 jours · cohorte élargie de 30 jours",
        "30-day return · cohort extended by 30 days",
      ),
      retention(report.retention30),
    ],
  ];
  return (
    <section className="panel">
      {message}
      <div className="between">
        <h3>{t("Activité", "Activity")}</h3>
        <select
          aria-label={t("Période", "Period")}
          onChange={(e) => period(e.target.value)}
          value={days}
        >
          {[7, 30].map((n) => (
            <option key={n} value={n}>
              {n} {t("jours", "days")}
            </option>
          ))}
        </select>
      </div>
      {rows && (
        <>
          <div className="metrics">
            {rows.map(([label, value]) => (
              <p key={label}>
                {label}
                <strong className={typeof value === "string" ? "rate" : ""}>
                  {value}
                </strong>
              </p>
            ))}
          </div>
          <div className="row">
            <Link className="btn" href="/staff">
              {t("Ouvrir la caisse", "Start checkout")}
            </Link>
            <button onClick={refresh}>{t("Actualiser", "Refresh")}</button>
            <a
              download="rapport.csv"
              href={
                "data:text/csv;charset=utf-8," +
                encodeURIComponent(
                  (demo
                    ? t(
                        "Démo seulement · données fictives",
                        "Demo only · fictional data",
                      ) + "\n"
                    : "") +
                    days +
                    " " +
                    t("jours", "days") +
                    "\n" +
                    rows.map((row) => row.join(",")).join("\n"),
                )
              }
            >
              CSV ↓
            </a>
            {v.code && (
              <button onClick={() => print(!sign)}>
                {t("Affiche QR", "QR sign")}
              </button>
            )}
          </div>
          {!demo && (
            <details>
              <summary>{t("Accès et carte", "Access and card")}</summary>
              <label>
                {t(
                  "Identifiant interne du profil vérifié",
                  "Verified internal profile ID",
                )}
                <input
                  value={staffId}
                  onChange={(e) => identify(e.target.value)}
                />
              </label>
              <div className="row">
                {[
                  ["staff_grant", t("Autoriser", "Grant staff access")],
                  ["staff_revoke", t("Révoquer", "Revoke staff access")],
                  [
                    "pause",
                    t("Suspendre les nouvelles cartes", "Pause new cards"),
                  ],
                  ["resume", t("Reprendre", "Resume")],
                  [
                    "rotate",
                    t(
                      "Remplacer le QR et invalider l’ancien",
                      "Rotate QR and invalidate previous sign",
                    ),
                  ],
                  ["disable", t("Désactiver le QR", "Disable QR")],
                ].map(([op, label]) => (
                  <button
                    key={op}
                    onClick={() => {
                      if (confirm(label + "?"))
                        run(async () => {
                          await rpc("manage", v.id, op, "", {
                            profile: staffId,
                          });
                          location.reload();
                        });
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </details>
          )}
          {sign && (
            <>
              <div className="sign">
                <Image
                  src="/brand/logos/wordmark-green.svg"
                  alt="Restolooop"
                  width={180}
                  height={38}
                />
                <h3>{v.name}</h3>
                {demo && (
                  <b>
                    {t(
                      "Démo seulement · données fictives",
                      "Demo only · fictional data",
                    )}
                  </b>
                )}
                <Code text={url} />
                <p>
                  {t(
                    "Scannez pour ouvrir votre carte. Faites valider votre achat à la caisse.",
                    "Scan to open your card. Ask staff to confirm your purchase.",
                  )}
                </p>
                <small>{url}</small>
              </div>
              <style>{"@media print{@page{size:" + size + ";margin:0}}"}</style>
              <div className="row">
                <select
                  value={size}
                  aria-label={t("Papier", "Paper")}
                  onChange={(e) => resize(e.target.value)}
                >
                  <option value="4in 6in">4 × 6</option>
                  <option value="letter">Letter</option>
                  <option value="A4">A4</option>
                </select>
                {!demo &&
                  (["svg", "png"] as const).map((f) => (
                    <button key={f} onClick={() => downloadQR(url, f, "qr")}>
                      {f.toUpperCase()} ↓
                    </button>
                  ))}
              </div>
              <button className="btn" onClick={() => window.print()}>
                {t("Imprimer", "Print")}
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
function Review({ v }: { v: Venue }) {
  const [visits, set] = useState<Visit[]>([]),
    t = useText(),
    { run, message } = useOperation();
  const refresh = useCallback(
    () =>
      run(async () =>
        set((await rpc<{ history: Visit[] }>("review", v.id)).history || []),
      ),
    [run, v.id],
  );
  useRefresh(refresh, false);
  return (
    <section className="panel">
      <h3>{t("Révision des visites", "Review visits")}</h3>
      {message}
      {visits.map((h) => (
        <div key={h.id} className="between">
          <code>
            {h.id.slice(0, 8)} · {h.date}
          </code>
          {h.reversed ? (
            t("Annulée", "Reversed")
          ) : (
            <button
              onClick={() => {
                const reason = prompt(
                  t("Motif de correction", "Reason for correction"),
                );
                if (
                  reason &&
                  confirm(
                    t(
                      "Retirer une étampe et réviser la récompense?",
                      "Remove one stamp and review the reward?",
                    ),
                  )
                )
                  run(async () => {
                    await rpc("reverse", v.id, h.id, reason);
                    location.reload();
                  });
              }}
            >
              {t("Corriger", "Reverse")}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
