"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  PhoneCall,
} from "lucide-react";
import type { Dictionary, Locale } from "@/i18n/dictionaries";
import { LanguageSwitcher } from "@/components/language-switcher";
import { cn } from "@/lib/utils";

export function AppShell({
  children,
  locale,
  t,
  userName,
  providerMode,
}: {
  children: React.ReactNode;
  locale: Locale;
  t: Dictionary;
  userName: string;
  providerMode: "demo" | "real";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const rtl = locale === "ur";

  const links = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/borrowers", label: t.nav.borrowers, icon: Users },
    { href: "/settings", label: t.nav.settings, icon: Settings },
  ];

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {links.map((link) => {
        const Icon = link.icon;
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
              active
                ? "bg-brand-700 text-white shadow-soft"
                : "text-ink-700 hover:bg-ink-100",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {link.label}
          </Link>
        );
      })}
      <Link
        href="/borrowers/new"
        onClick={() => setOpen(false)}
        className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-ink-900 px-3 py-2.5 text-sm font-semibold text-white"
      >
        {t.nav.addBorrower}
      </Link>
    </nav>
  );

  return (
    <div className="min-h-screen bg-mesh-light" dir={rtl ? "rtl" : "ltr"}>
      <div
        className={cn(
          "border-b px-4 py-2 text-center text-sm font-medium",
          providerMode === "demo"
            ? "border-amber-200 bg-amber-50 text-amber-950"
            : "border-brand-200 bg-brand-50 text-brand-950",
        )}
      >
        {providerMode === "demo" ? t.demoBanner : t.realBanner}
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-40px)] max-w-7xl">
        <aside className="hidden w-64 shrink-0 border-e border-ink-200/70 bg-white/70 md:flex md:flex-col">
          <div className="flex items-center gap-3 border-b border-ink-100 px-4 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-700 text-white">
              <PhoneCall className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-lg font-semibold leading-tight text-ink-950">
                {t.appName}
              </p>
              <p className="text-xs text-ink-500">{t.tagline}</p>
            </div>
          </div>
          {nav}
          <div className="mt-auto space-y-3 border-t border-ink-100 p-4">
            <LanguageSwitcher locale={locale} className="w-full justify-between" />
            <div className="rounded-xl bg-ink-50 px-3 py-2 text-sm">
              <p className="font-semibold text-ink-900">{userName}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-100"
            >
              <LogOut className="h-4 w-4" />
              {t.nav.logout}
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-ink-200/70 bg-white/80 px-4 py-3 backdrop-blur md:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="rounded-xl border border-ink-200 p-2"
                onClick={() => setOpen(true)}
                aria-label={t.nav.openMenu}
              >
                <Menu className="h-5 w-5" />
              </button>
              <p className="font-display text-base font-semibold">{t.appName}</p>
            </div>
            <LanguageSwitcher locale={locale} />
          </header>

          {open && (
            <div className="fixed inset-0 z-40 md:hidden">
              <button
                type="button"
                className="absolute inset-0 bg-ink-950/40"
                onClick={() => setOpen(false)}
                aria-label={t.nav.closeMenu}
              />
              <div
                className={cn(
                  "absolute top-0 flex h-full w-[84%] max-w-xs flex-col bg-white shadow-soft",
                  rtl ? "inset-inline-end-0 right-0" : "inset-inline-start-0 left-0",
                )}
              >
                <div className="flex items-center justify-between border-b px-4 py-4">
                  <p className="font-display text-lg font-semibold">{t.appName}</p>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={t.nav.closeMenu}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {nav}
                <div className="mt-auto border-t p-4">
                  <button
                    type="button"
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-ink-600"
                  >
                    <LogOut className="h-4 w-4" />
                    {t.nav.logout}
                  </button>
                </div>
              </div>
            </div>
          )}

          <main className="flex-1 px-4 py-5 md:px-8 md:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
