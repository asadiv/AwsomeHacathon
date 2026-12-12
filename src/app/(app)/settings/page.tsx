"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Input, Label } from "@/components/ui";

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

  if (!data) {
    return <p className="text-sm text-ink-500">Loading…</p>;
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
      setMessage(body.error || "Save failed");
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
    setMessage(
      body.voiceSyncError
        ? `Saved locally. Uplift voice sync: ${body.voiceSyncError}`
        : "Settings saved",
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
      const body = await res.json().catch(() => ({}));
      setMessage(body.error || "Preview unavailable without UPLIFT_API_KEY");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    void audio.play();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-3xl font-semibold">Settings / ترتیبات</h1>
        <p className="mt-1 text-ink-600">Voice, language, and provider mode</p>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">Calling provider</p>
          <Badge tone={data.providerMode === "demo" ? "warn" : "success"}>
            {data.providerMode.toUpperCase()}
          </Badge>
          {!data.realModeConfigured && (
            <span className="text-xs text-ink-500">
              Set UPLIFT_API_KEY + UPLIFT_AGENT_ID and CALL_PROVIDER_MODE=real
            </span>
          )}
        </div>

        <div>
          <Label>Business name</Label>
          <Input
            defaultValue={data.settings.businessName || ""}
            onBlur={(e) => void save({ businessName: e.target.value || null })}
          />
        </div>

        <div>
          <Label>Interface language</Label>
          <div className="mt-2 flex gap-2">
            {(["en", "ur"] as const).map((code) => (
              <Button
                key={code}
                type="button"
                variant={data.settings.selectedLanguage === code ? "primary" : "secondary"}
                disabled={saving}
                onClick={() => void save({ selectedLanguage: code })}
              >
                {code === "en" ? "English" : "اردو"}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-xl font-semibold">AI agent voice</h2>
        <p className="text-sm text-ink-600">
          Selection is stored in the database. In live mode, saving also updates your Uplift
          assistant TTS voice via the documented update API.
        </p>
        <div className="space-y-3">
          {data.voices.map((voice) => {
            const selected = data.settings.selectedVoiceId === voice.id;
            return (
              <div
                key={voice.id}
                className="flex flex-col gap-3 rounded-2xl border border-ink-100 bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{voice.name}</p>
                    {selected && <Badge tone="success">Selected</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-ink-600">{voice.description}</p>
                  <p className="mt-1 text-xs text-ink-400">
                    {voice.gender} · {voice.language} · {voice.id}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={previewing === voice.id}
                    onClick={() => void preview(voice.id)}
                  >
                    Preview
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
                    Use voice
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {message && (
        <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-900">{message}</p>
      )}
    </div>
  );
}
