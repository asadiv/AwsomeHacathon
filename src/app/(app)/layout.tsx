import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
import { getProviderMode } from "@/lib/uplift";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (!user) redirect("/login");
  const { locale, t } = await getI18n();

  return (
    <AppShell
      locale={locale}
      t={t}
      userName={user.name}
      providerMode={getProviderMode()}
    >
      {children}
    </AppShell>
  );
}
