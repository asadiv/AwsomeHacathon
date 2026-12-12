"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Phone } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";

export function BorrowerActions({
  borrowerId,
  labels,
  nextFollowUpAt,
}: {
  borrowerId: string;
  nextFollowUpAt?: string | null;
  labels: {
    callNow: string;
    calling: string;
    followUp: string;
    saveFollowUp: string;
    markPaid: string;
    delete: string;
    confirmDelete: string;
    callFailed: string;
    demoCallDone: string;
    callDispatched: string;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [followUp, setFollowUp] = useState(
    nextFollowUpAt ? nextFollowUpAt.slice(0, 10) : "",
  );

  async function callNow() {
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/borrowers/${borrowerId}/call`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage(
        typeof body.error === "string" ? body.error : labels.callFailed,
      );
    } else if (body.mode === "demo") {
      setMessage(labels.demoCallDone);
    } else {
      setMessage(labels.callDispatched);
    }
    router.refresh();
  }

  async function saveFollowUp() {
    setBusy(true);
    await fetch(`/api/borrowers/${borrowerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nextFollowUpAt: followUp || null }),
    });
    setBusy(false);
    router.refresh();
  }

  async function markPaid() {
    setBusy(true);
    await fetch(`/api/borrowers/${borrowerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentStatus: "REPAYMENT_COMPLETED",
        outstandingAmount: 0,
        nextFollowUpAt: null,
      }),
    });
    setBusy(false);
    router.refresh();
  }

  async function archive() {
    if (!confirm(labels.confirmDelete)) return;
    setBusy(true);
    await fetch(`/api/borrowers/${borrowerId}`, { method: "DELETE" });
    setBusy(false);
    router.push("/borrowers");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Button onClick={callNow} disabled={busy} className="w-full sm:w-auto">
        <Phone className="h-4 w-4" />
        {busy ? labels.calling : labels.callNow}
      </Button>
      {message && (
        <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-900">
          {message}
        </p>
      )}

      <div className="rounded-2xl border border-ink-100 bg-white/80 p-4">
        <Label htmlFor="followUp">{labels.followUp}</Label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Input
            id="followUp"
            type="date"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            dir="ltr"
            className="sm:min-w-[11rem]"
          />
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={saveFollowUp}
            className="sm:shrink-0"
          >
            {labels.saveFollowUp}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled={busy} onClick={markPaid}>
          {labels.markPaid}
        </Button>
        <Button type="button" variant="danger" disabled={busy} onClick={archive}>
          {labels.delete}
        </Button>
      </div>
    </div>
  );
}
