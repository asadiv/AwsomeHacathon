"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AudioRecorder } from "@/components/audio-recorder";
import { Button, Card, Input, Label, Textarea } from "@/components/ui";
import { useLocaleDictionary } from "@/i18n/client";

export default function NewBorrowerPage() {
  const router = useRouter();
  const { locale, t, dir } = useLocaleDictionary();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = e.currentTarget;
    const data = new FormData(form);
    if (audioBlob) {
      data.set("contextAudio", audioBlob, "context.webm");
    }

    const res = await fetch("/api/borrowers", { method: "POST", body: data });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const msg =
        typeof body.error === "string"
          ? body.error
          : t.borrowers.saveFailed;
      setError(msg);
      return;
    }
    const body = await res.json();
    router.push(`/borrowers/${body.borrower.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-up" dir={dir}>
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink-950">
          {t.borrowers.createTitle}
        </h1>
        <p className="mt-1 text-ink-600">{t.borrowers.createSubtitle}</p>
      </div>

      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">{t.borrowers.name}</Label>
            <Input id="name" name="name" required maxLength={120} />
          </div>
          <div>
            <Label htmlFor="phoneNumber">{t.borrowers.phone}</Label>
            <Input
              id="phoneNumber"
              name="phoneNumber"
              required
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
            />
          </div>
          <div>
            <Label htmlFor="expectedRepaymentDate">{t.borrowers.expectedDate}</Label>
            <Input
              id="expectedRepaymentDate"
              name="expectedRepaymentDate"
              type="date"
              dir="ltr"
            />
          </div>
          <div>
            <Label htmlFor="initialContextText">{t.borrowers.contextText}</Label>
            <Textarea
              id="initialContextText"
              name="initialContextText"
              rows={5}
              placeholder={t.borrowers.contextPlaceholder}
              className={locale === "ur" ? "leading-8" : undefined}
            />
            <p className="mt-1 text-xs leading-relaxed text-ink-500">
              {t.borrowers.contextHint}
            </p>
          </div>
          <AudioRecorder
            labels={{
              record: t.borrowers.record,
              stop: t.borrowers.stop,
              reRecord: t.borrowers.reRecord,
              removeRecording: t.borrowers.removeRecording,
              preview: t.borrowers.preview,
              duration: t.borrowers.duration,
            }}
            onBlobChange={setAudioBlob}
          />
          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <Button type="submit" disabled={loading}>
              {loading ? t.borrowers.saving : t.borrowers.save}
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              {t.borrowers.cancel}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
