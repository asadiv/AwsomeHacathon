"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, Input, Label, Textarea } from "@/components/ui";
import { useLocaleDictionary } from "@/i18n/client";

type Borrower = {
  id: string;
  name: string;
  phoneNumber: string;
  amountBorrowed: string | number;
  outstandingAmount: string | number;
  expectedRepaymentDate: string | null;
  initialContextText: string | null;
};

export default function EditBorrowerPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { locale, t, dir } = useLocaleDictionary();
  const [borrower, setBorrower] = useState<Borrower | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void fetch(`/api/borrowers/${params.id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then((body) => setBorrower(body.borrower))
      .catch(() => setError(t.borrowers.updateFailed));
  }, [params.id, t.borrowers.updateFailed]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!borrower) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    const form = new FormData(e.currentTarget);
    const expectedRaw = String(form.get("expectedRepaymentDate") || "").trim();
    const payload = {
      name: String(form.get("name") || "").trim(),
      phoneNumber: String(form.get("phoneNumber") || "").trim(),
      amountBorrowed: Number(form.get("amountBorrowed")),
      outstandingAmount: Number(form.get("outstandingAmount")),
      expectedRepaymentDate: expectedRaw || null,
      initialContextText: String(form.get("initialContextText") || "").trim() || null,
    };

    if (!payload.name || payload.name.length < 2) {
      setLoading(false);
      setError(t.borrowers.required);
      return;
    }
    if (!payload.phoneNumber) {
      setLoading(false);
      setError(t.borrowers.invalidPhone);
      return;
    }
    if (!(payload.amountBorrowed > 0) || Number.isNaN(payload.amountBorrowed)) {
      setLoading(false);
      setError(t.borrowers.invalidAmount);
      return;
    }
    if (payload.outstandingAmount < 0 || Number.isNaN(payload.outstandingAmount)) {
      setLoading(false);
      setError(t.borrowers.invalidAmount);
      return;
    }

    const res = await fetch(`/api/borrowers/${borrower.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      if (body.error === "Invalid phone number") {
        setError(t.borrowers.invalidPhone);
      } else {
        setError(
          typeof body.error === "string" ? body.error : t.borrowers.updateFailed,
        );
      }
      return;
    }

    setSuccess(t.borrowers.updateSuccess);
    router.push(`/borrowers/${borrower.id}?updated=1`);
    router.refresh();
  }

  if (!borrower && !error) {
    return <p className="text-sm text-ink-500">{t.common.loading}</p>;
  }

  if (!borrower) {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
        {error || t.borrowers.updateFailed}
      </p>
    );
  }

  const expectedDefault = borrower.expectedRepaymentDate
    ? borrower.expectedRepaymentDate.slice(0, 10)
    : "";

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-up" dir={dir}>
      <div>
        <Link
          href={`/borrowers/${borrower.id}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700"
        >
          <span aria-hidden="true" className="rtl:rotate-180">
            ←
          </span>
          {t.common.back}
        </Link>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink-950">
          {t.borrowers.editTitle}
        </h1>
        <p className="mt-1 text-ink-600">{t.borrowers.editSubtitle}</p>
      </div>

      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">{t.borrowers.name}</Label>
            <Input
              id="name"
              name="name"
              required
              maxLength={120}
              defaultValue={borrower.name}
            />
          </div>
          <div>
            <Label htmlFor="phoneNumber">{t.borrowers.phone}</Label>
            <Input
              id="phoneNumber"
              name="phoneNumber"
              required
              defaultValue={borrower.phoneNumber}
              placeholder="+923001234567"
              dir="ltr"
              className="font-mono"
            />
            <p className="mt-1 text-xs text-ink-500">{t.borrowers.phoneHint}</p>
          </div>
          <div>
            <Label htmlFor="amountBorrowed">{t.borrowers.amountPkr}</Label>
            <Input
              id="amountBorrowed"
              name="amountBorrowed"
              type="number"
              min={1}
              step="1"
              required
              dir="ltr"
              defaultValue={Number(borrower.amountBorrowed)}
            />
          </div>
          <div>
            <Label htmlFor="outstandingAmount">{t.borrowers.outstandingAmount}</Label>
            <Input
              id="outstandingAmount"
              name="outstandingAmount"
              type="number"
              min={0}
              step="1"
              required
              dir="ltr"
              defaultValue={Number(borrower.outstandingAmount)}
            />
          </div>
          <div>
            <Label htmlFor="expectedRepaymentDate">{t.borrowers.expectedDate}</Label>
            <Input
              id="expectedRepaymentDate"
              name="expectedRepaymentDate"
              type="date"
              dir="ltr"
              defaultValue={expectedDefault}
            />
          </div>
          <div>
            <Label htmlFor="initialContextText">{t.borrowers.contextText}</Label>
            <Textarea
              id="initialContextText"
              name="initialContextText"
              rows={5}
              defaultValue={borrower.initialContextText || ""}
              placeholder={t.borrowers.contextPlaceholder}
              className={locale === "ur" ? "leading-8" : undefined}
            />
            <p className="mt-1 text-xs leading-relaxed text-ink-500">
              {t.borrowers.contextHint}
            </p>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-900">
              {success}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Button type="submit" disabled={loading}>
              {loading ? t.borrowers.saving : t.borrowers.saveChanges}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push(`/borrowers/${borrower.id}`)}
            >
              {t.borrowers.cancel}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
