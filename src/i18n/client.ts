"use client";

import { useEffect, useState } from "react";
import { dictionaries, getDictionary, type Locale } from "@/i18n/dictionaries";

export function readClientLocale(): Locale {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/(?:^|; )locale=(en|ur)/);
  if (match?.[1] === "ur" || match?.[1] === "en") return match[1];
  if (document.documentElement.lang === "ur") return "ur";
  if (document.documentElement.dir === "rtl") return "ur";
  return "en";
}

export function useLocaleDictionary(initialLocale?: Locale) {
  const [locale, setLocale] = useState<Locale>(initialLocale || "en");

  useEffect(() => {
    setLocale(initialLocale || readClientLocale());
  }, [initialLocale]);

  useEffect(() => {
    const sync = () => setLocale(readClientLocale());
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return {
    locale,
    t: getDictionary(locale),
    dir: (locale === "ur" ? "rtl" : "ltr") as "rtl" | "ltr",
    setLocaleLocal(next: Locale) {
      document.cookie = `locale=${next};path=/;max-age=31536000;samesite=lax`;
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ur" ? "rtl" : "ltr";
      setLocale(next);
    },
  };
}

export { dictionaries, getDictionary };
