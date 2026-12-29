"use client";
import { MemberExplore } from "@/components/member/MemberExplore";
import { MemberHome } from "@/components/member/MemberHome";
import { MemberInvite } from "@/components/member/MemberInvite";
import { MemberNav } from "@/components/member/MemberNav";
import { MemberNominations } from "@/components/member/MemberNominations";
import { MemberPassport } from "@/components/member/MemberPassport";
import { MemberPreferences } from "@/components/member/MemberPreferences";
import { MemberProfile } from "@/components/member/MemberProfile";
import { useMemberState } from "@/components/member/use-member-state";
import { useText } from "./language";

export default function MemberApp({
  path,
  origin,
}: {
  path: string;
  origin: string;
}) {
  const t = useText();
  const { state, setState, error, loading } = useMemberState(path);
  return (
    <main className="wrap mb">
      {loading && (
        <p role="status" className="mb-loading">
          {t("Ouverture de votre passeport…", "Opening your passport…")}
        </p>
      )}
      {!loading && error && (
        <div role="alert" className="ob-alert mb-alert">
          {t(
            "Impossible d'ouvrir votre passeport pour le moment.",
            "We couldn't open your passport right now.",
          )}{" "}
          <code>{error}</code>{" "}
          <button
            type="button"
            className="ob-link"
            onClick={() => window.location.reload()}
          >
            {t("Réessayer", "Try again")}
          </button>
        </div>
      )}
      {state && (
        <>
          <MemberNav path={path} />
          {path === "/me" && <MemberHome state={state} />}
          {path === "/me/passport" && <MemberPassport state={state} />}
          {path === "/explore" && <MemberExplore state={state} />}
          {path === "/me/preferences" && (
            <MemberPreferences state={state} setState={setState} />
          )}
          {path === "/me/nominations" && (
            <MemberNominations state={state} setState={setState} />
          )}
          {path === "/me/invite" && (
            <MemberInvite state={state} setState={setState} origin={origin} />
          )}
          {path === "/me/profile" && (
            <MemberProfile state={state} setState={setState} />
          )}
        </>
      )}
    </main>
  );
}
