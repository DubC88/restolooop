"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

export const Language = createContext(false);

type Locale = {
  en: boolean;
  toggle: () => void;
};

const LocaleContext = createContext<Locale>({ en: false, toggle: () => {} });

export function useLocale() {
  return useContext(LocaleContext);
}

export function useText() {
  const en = useContext(Language);
  return (fr: string, english: string) => (en ? english : fr);
}

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [en, setEn] = useState(false);
  useEffect(() => {
    const english = localStorage.getItem("language") === "en";
    document.documentElement.lang = english ? "en-CA" : "fr-CA";
    if (english) queueMicrotask(() => setEn(true));
  }, []);
  const value = useMemo<Locale>(
    () => ({
      en,
      toggle: () => {
        const next = !en;
        localStorage.setItem("language", next ? "en" : "fr");
        document.documentElement.lang = next ? "en-CA" : "fr-CA";
        setEn(next);
      },
    }),
    [en],
  );
  return (
    <LocaleContext.Provider value={value}>
      <Language.Provider value={en}>{children}</Language.Provider>
    </LocaleContext.Provider>
  );
}
