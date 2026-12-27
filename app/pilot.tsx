"use client";
import { ClerkProvider, UserButton, useAuth } from "@clerk/nextjs";
import { frFR, enUS } from "@clerk/localizations";
import { createClient } from "@supabase/supabase-js";
import { useEffect } from "react";

import type { Live } from "./signals";
export function Pilot({
  en,
  children,
}: {
  en: boolean;
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider localization={en ? enUS : frFR} afterSignOutUrl="/">
      <div className="wrap account">
        <UserButton />
      </div>
      {children}
    </ClerkProvider>
  );
}
export function Listener({
  live,
  topic,
  refresh,
}: {
  live: Live;
  topic: string;
  refresh: () => void;
}) {
  const { getToken, isSignedIn } = useAuth();
  useEffect(() => {
    if (!isSignedIn || !topic) return;
    const db = createClient(live.url, live.key, {
      accessToken: () => getToken(),
    });
    let active = true;
    const channel = db.channel(topic, { config: { private: true } });
    async function start() {
      await db.realtime.setAuth();
      if (active)
        channel
          .on("broadcast", { event: "refresh" }, () => refresh())
          .subscribe((status) => {
            if (status === "SUBSCRIBED" && active) refresh();
          });
    }
    start().catch(() => {});
    const id = setInterval(() => db.realtime.setAuth().catch(() => {}), 45000);
    return () => {
      active = false;
      clearInterval(id);
      void db.removeChannel(channel);
    };
  }, [topic, live, refresh, getToken, isSignedIn]);
  return null;
}
