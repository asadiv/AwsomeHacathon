"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Locale } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  locale,
  className,
}: {
  locale: Locale;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function setLocale(next: Locale) {
    startTransition(async () => {
      document.cookie = `locale=${next};path=/;max-age=31536000;samesite=lax`;
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ur" ? "rtl" : "ltr";
      // Persist for signed-in users; ignore failures on the login page.
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedLanguage: next }),
      }).catch(() => undefined);
      router.refresh();
    });
  }

  return (
    <div
      className={cn(
        "inline-flex rounded-xl border border-ink-200 bg-white p-1 text-sm shadow-sm",
        className,
      )}
      role="group"
      aria-label="Language"
    >
      {(["en", "ur"] as Locale[]).map((code) => (
        <button
          key={code}
          type="button"
          disabled={pending}
          onClick={() => setLocale(code)}
          className={cn(
            "rounded-lg px-3 py-1.5 font-semibold transition",
            locale === code
              ? "bg-brand-700 text-white"
              : "text-ink-600 hover:bg-ink-50",
          )}
        >
          {code === "en" ? "EN" : "اردو"}
        </button>
      ))}
    </div>
  );
}
