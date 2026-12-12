"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AudioRecorder } from "@/components/audio-recorder";
import { Button, Card, Input, Label, Textarea } from "@/components/ui";

const labels = {
  en: {
    title: "New borrower",
    subtitle: "Save contact details and optional Urdu context for the AI agent.",
    name: "Full name",
    phone: "Phone number",
    phoneHint: "Pakistani numbers: +92… or 03…",
    amount: "Amount borrowed (PKR)",
    expected: "Expected repayment date (optional)",
    context: "Written context / instructions",
    contextHint:
      "Uplift AI receives text instructions per call. Keep the recording for your records and provide a transcription the agent can use.",
    save: "Save borrower",
    saving: "Saving…",
    cancel: "Cancel",
    record: "Record Urdu context",
    stop: "Stop",
    reRecord: "Re-record",
    removeRecording: "Remove recording",
    preview: "Preview",
    duration: "Duration",
  },
  ur: {
    title: "نیا قرض دار",
    subtitle: "تفصیلات اور اے آئی ایجنٹ کے لیے اختیاری اردو سیاق محفوظ کریں۔",
    name: "پورا نام",
    phone: "فون نمبر",
    phoneHint: "پاکستانی نمبر: +92… یا 03…",
    amount: "ادھار رقم (روپے)",
    expected: "متوقع ادائیگی کی تاریخ (اختیاری)",
    context: "تحریری سیاق / ہدایات",
    contextHint:
      "Uplift AI ہر کال پر متنی ہدایات قبول کرتا ہے۔ آڈیو اپنے ریکارڈ کے لیے رکھیں اور ایجنٹ کے لیے ٹرانسکرپشن فراہم کریں۔",
    save: "قرض دار محفوظ کریں",
    saving: "محفوظ ہو رہا ہے…",
    cancel: "منسوخ",
    record: "اردو سیاق ریکارڈ کریں",
    stop: "روکیں",
    reRecord: "دوبارہ ریکارڈ",
    removeRecording: "ریکارڈنگ ہٹائیں",
    preview: "سنیں",
    duration: "مدت",
  },
};

function readLocale(): "en" | "ur" {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/(?:^|; )locale=(en|ur)/);
  return (match?.[1] as "en" | "ur") || "en";
}

export default function NewBorrowerPage() {
  const router = useRouter();
  const [locale] = useState<"en" | "ur">(readLocale);
  const t = useMemo(() => labels[locale], [locale]);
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
      setError(body.error?.toString?.() || body.error || "Failed to save");
      return;
    }
    const body = await res.json();
    router.push(`/borrowers/${body.borrower.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-up" dir={locale === "ur" ? "rtl" : "ltr"}>
      <div>
        <h1 className="font-display text-3xl font-semibold">{t.title}</h1>
        <p className="mt-1 text-ink-600">{t.subtitle}</p>
      </div>

      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">{t.name}</Label>
            <Input id="name" name="name" required maxLength={120} />
          </div>
          <div>
            <Label htmlFor="phoneNumber">{t.phone}</Label>
            <Input
              id="phoneNumber"
              name="phoneNumber"
              required
              placeholder="+923001234567"
              dir="ltr"
              className="font-mono"
            />
            <p className="mt-1 text-xs text-ink-500">{t.phoneHint}</p>
          </div>
          <div>
            <Label htmlFor="amountBorrowed">{t.amount}</Label>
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
            <Label htmlFor="expectedRepaymentDate">{t.expected}</Label>
            <Input id="expectedRepaymentDate" name="expectedRepaymentDate" type="date" dir="ltr" />
          </div>
          <div>
            <Label htmlFor="initialContextText">{t.context}</Label>
            <Textarea
              id="initialContextText"
              name="initialContextText"
              rows={5}
              placeholder="یہ احمد ہیں۔ انہوں نے پچیس ہزار روپے ادھار لیے تھے…"
            />
            <p className="mt-1 text-xs text-ink-500">{t.contextHint}</p>
          </div>
          <AudioRecorder
            labels={{
              record: t.record,
              stop: t.stop,
              reRecord: t.reRecord,
              removeRecording: t.removeRecording,
              preview: t.preview,
              duration: t.duration,
            }}
            onBlobChange={setAudioBlob}
          />
          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {typeof error === "string" ? error : "Failed to save"}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={loading}>
              {loading ? t.saving : t.save}
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              {t.cancel}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
