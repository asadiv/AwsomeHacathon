import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getI18n } from "@/lib/locale";
import { borrowerStatusLabels } from "@/lib/status";
import { formatDate, formatPkr } from "@/lib/utils";
import { redirect } from "next/navigation";

export default async function BorrowersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  if (!user) redirect("/login");
  const { locale, t } = await getI18n();
  const { q } = await searchParams;

  const borrowers = await prisma.borrower.findMany({
    where: {
      userId: user.id,
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { phoneNumber: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { calls: true } } },
  });

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">{t.borrowers.title}</h1>
          <p className="mt-1 text-ink-600">{t.borrowers.subtitle}</p>
        </div>
        <Link
          href="/borrowers/new"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-soft"
        >
          <Plus className="h-4 w-4" />
          {t.borrowers.create}
        </Link>
      </div>

      <form className="max-w-md">
        <input
          name="q"
          defaultValue={q || ""}
          placeholder={t.borrowers.search}
          className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20"
        />
      </form>

      {borrowers.length === 0 ? (
        <Card className="text-center">
          <p className="font-display text-xl font-semibold">{t.borrowers.empty}</p>
          <p className="mt-2 text-sm text-ink-600">{t.borrowers.emptyHint}</p>
          <Link
            href="/borrowers/new"
            className="mt-4 inline-flex rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white"
          >
            {t.borrowers.create}
          </Link>
        </Card>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-ink-100 bg-white/90 shadow-card md:block">
            <table className="min-w-full text-sm">
              <thead className="bg-ink-50/90 text-start text-ink-500">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">{t.borrowers.name}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.borrowers.phone}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.borrowers.outstanding}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.borrowers.status}</th>
                  <th className="px-4 py-3.5 font-semibold">{t.borrowers.lastCalled}</th>
                </tr>
              </thead>
              <tbody>
                {borrowers.map((b) => (
                  <tr key={b.id} className="border-t border-ink-100 hover:bg-brand-50/40">
                    <td className="px-4 py-3.5">
                      <Link href={`/borrowers/${b.id}`} className="font-semibold text-brand-800">
                        {b.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs" dir="ltr">
                      {b.phoneNumber}
                    </td>
                    <td className="px-4 py-3.5" dir="ltr">
                      {formatPkr(Number(b.outstandingAmount), locale)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="info">
                        {borrowerStatusLabels[b.currentStatus][locale]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-ink-500">
                      {formatDate(b.lastCalledAt, locale, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 md:hidden">
            {borrowers.map((b) => (
              <Link key={b.id} href={`/borrowers/${b.id}`}>
                <Card className="space-y-2 !p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-ink-950">{b.name}</p>
                    <Badge tone="info">
                      {borrowerStatusLabels[b.currentStatus][locale]}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-ink-600" dir="ltr">
                    {b.phoneNumber}
                  </p>
                  <div className="flex justify-between text-sm">
                    <span className="text-ink-500">{t.borrowers.outstanding}</span>
                    <span className="font-semibold">
                      {formatPkr(Number(b.outstandingAmount), locale)}
                    </span>
                  </div>
                  <p className="text-xs text-ink-400">
                    {t.borrowers.lastCalled}: {formatDate(b.lastCalledAt, locale, true)}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
