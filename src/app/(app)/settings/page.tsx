"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Input, Label } from "@/components/ui";
import { getDictionary, type Locale } from "@/i18n/dictionaries";

type Voice = {
  id: string;
  name: string;
  description: string;
  gender: string;
  language: string;
};

type SettingsPayload = {
  settings: {
    selectedLanguage: string;
    selectedVoiceId: string;
    businessName: string | null;
  };
  voices: Voice[];
  providerMode: "demo" | "real";
  realModeConfigured: boolean;
};

const voiceCopyUr: Record<string, { name: string; description: string }> = {
  "helpdesk-agent": {
    name: "ہیلپ ڈیسک ایجنٹ",
    description: "نرم خاتون کسٹمر سروس آواز — صبر اور ہمدردی والی۔",
  },
  v_meklc281: {
    name: "معلومات / تعلیم وی ۲",
    description: "واضح اور فصیح اردو آواز، وضاحتوں کے لیے موزوں۔",
  },
  v_8eelc901: {
    name: "معلومات / تعلیم",
    description: "قدرتی معلوماتی اردو آواز۔",
  },
  v_30s70t3a: {
    name: "نوسٹالجک نیوز",
    description: "کلاسیکی نشریاتی انداز۔",
  },
  v_yypgzenx: {
    name: "دادا جی",
    description: "گرم جوسلی بزرگ آواز۔",
  },
};

export default function SettingsPage() {
  const router = useRouter();
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/settings")
      .then((r) => r.json())
      .then(setData);
  }, []);

  const locale = (data?.settings.selectedLanguage === "ur" ? "ur" : "en") as Locale;
  const t = getDictionary(locale);

  if (!data) {
    return <p className="text-sm text-ink-500">{getDictionary("en").common.loading}</p>;
  }

  function genderLabel(gender: string) {
    if (gender.toLowerCase().includes("female")) return t.settings.genderFemale;
    if (gender.toLowerCase().includes("male")) return t.settings.genderMale;
    return gender;
  }

  function languageLabel(language: string) {
    if (language.toLowerCase().includes("standard")) return t.settings.langStandard;
    return language;
  }

  async function save(patch: Record<string, unknown>) {
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const body = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMessage(t.settings.saveFailed);
      return;
    }
    setData((prev) =>
      prev
        ? {
            ...prev,
            settings: body.settings,
          }
        : prev,
    );
    if (typeof patch.selectedLanguage === "string") {
      document.cookie = `locale=${patch.selectedLanguage};path=/;max-age=31536000;samesite=lax`;
      document.documentElement.lang = String(patch.selectedLanguage);
      document.documentElement.dir =
        patch.selectedLanguage === "ur" ? "rtl" : "ltr";
    }
    const nextT = getDictionary(
      (body.settings?.selectedLanguage === "ur" ? "ur" : "en") as Locale,
    );
    setMessage(
      body.voiceSyncError
        ? `${nextT.settings.voiceSyncPartial} ${body.voiceSyncError}`
        : nextT.settings.saved,
    );
    router.refresh();
  }

  async function preview(voiceId: string) {
    setPreviewing(voiceId);
    setMessage(null);
    const res = await fetch("/api/voices/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voiceId }),
    });
    setPreviewing(null);
    if (!res.ok) {
      setMessage(t.settings.noPreview);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    void audio.play();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up" dir={locale === "ur" ? "rtl" : "ltr"}>
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink-950">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-ink-600">{t.settings.subtitle}</p>
      </div>

      <Card className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-ink-900">{t.settings.provider}</p>
          <Badge tone={data.providerMode === "demo" ? "warn" : "success"}>
            {data.providerMode === "demo" ? t.settings.modeDemo : t.settings.modeReal}
          </Badge>
          {!data.realModeConfigured && (
            <span className="text-xs leading-relaxed text-ink-500">
              {t.settings.realModeHint}
            </span>
          )}
        </div>

        <div>
          <Label>{t.settings.businessName}</Label>
          <Input
            defaultValue={data.settings.businessName || ""}
            onBlur={(e) => void save({ businessName: e.target.value || null })}
          />
        </div>

        <div>
          <Label>{t.settings.language}</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["en", "ur"] as const).map((code) => (
              <Button
                key={code}
                type="button"
                variant={data.settings.selectedLanguage === code ? "primary" : "secondary"}
                disabled={saving}
                onClick={() => void save({ selectedLanguage: code })}
              >
                {code === "en" ? t.settings.english : t.settings.urdu}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink-950">
            {t.settings.voice}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-600">
            {t.settings.voiceHint}
          </p>
        </div>
        <div className="space-y-3">
          {data.voices.map((voice) => {
            const selected = data.settings.selectedVoiceId === voice.id;
            const localized =
              locale === "ur" ? voiceCopyUr[voice.id] : undefined;
            return (
              <div
                key={voice.id}
                className="flex flex-col gap-3 rounded-2xl border border-ink-100 bg-white/80 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink-950">
                      {localized?.name || voice.name}
                    </p>
                    {selected && (
                      <Badge tone="success">{t.settings.selected}</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-600">
                    {localized?.description || voice.description}
                  </p>
                  <p className="mt-1 text-xs text-ink-400" dir="ltr">
                    {genderLabel(voice.gender)} · {languageLabel(voice.language)} ·{" "}
                    <span className="font-mono">{voice.id}</span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={previewing === voice.id}
                    onClick={() => void preview(voice.id)}
                  >
                    {t.settings.preview}
                  </Button>
                  <Button
                    type="button"
                    disabled={saving || selected}
                    onClick={() =>
                      void save({
                        selectedVoiceId: voice.id,
                        applyVoiceToUplift: true,
                      })
                    }
                  >
                    {t.settings.useVoice}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {message && (
        <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-900">
          {message}
        </p>
      )}
    </div>
  );
}
