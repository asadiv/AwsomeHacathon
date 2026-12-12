import { cookies } from "next/headers";
import type { Locale } from "@/i18n/dictionaries";
import { getDictionary } from "@/i18n/dictionaries";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function getLocale(): Promise<Locale> {
  const session = await getSession();
  if (session) {
    const settings = await prisma.settings.findUnique({
      where: { userId: session.id },
    });
    if (settings?.selectedLanguage === "ur" || settings?.selectedLanguage === "en") {
      return settings.selectedLanguage;
    }
  }

  const cookieStore = await cookies();
  const fromCookie = cookieStore.get("locale")?.value;
  if (fromCookie === "ur" || fromCookie === "en") return fromCookie;
  return "en";
}

export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: getDictionary(locale), dir: locale === "ur" ? "rtl" : "ltr" as const };
}
