import { NextResponse } from "next/server";
import { applySessionToCall } from "@/lib/calls";
import { prisma } from "@/lib/db";
import { getSessionDetail, verifyWebhookSignature } from "@/lib/uplift";

export async function POST(req: Request) {
  const rawBody = await req.text();

  // Portal "Test" ping has no event envelope.
  try {
    const maybePing = JSON.parse(rawBody) as { type?: string };
    if (maybePing.type === "ping") {
      return NextResponse.json({ ok: true });
    }
  } catch {
    // continue
  }

  const secret = process.env.UPLIFT_WEBHOOK_SECRET || "";
  const signature = req.headers.get("x-uplift-ai-signature");

  if (secret) {
    const valid = verifyWebhookSignature(rawBody, signature, secret);
    if (!valid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  let payload: {
    eventId?: string;
    eventType?: string;
    data?: { callId?: string; sessionId?: string };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const eventId = payload.eventId || `anon_${Date.now()}`;
  const existing = await prisma.webhookEvent.findUnique({ where: { eventId } });
  if (existing?.processed) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  await prisma.webhookEvent.upsert({
    where: { eventId },
    update: {},
    create: {
      eventId,
      eventType: payload.eventType || "unknown",
      payload: rawBody,
    },
  });

  if (payload.eventType === "call.completed") {
    const callId = payload.data?.callId || payload.data?.sessionId;
    if (callId) {
      try {
        const detail = await getSessionDetail(callId, true);
        await applySessionToCall(callId, detail);
      } catch (error) {
        console.error("Webhook call sync failed", error);
        // Still 200 so Uplift does not permanently fail on transient issues after retries.
      }
    }
  }

  await prisma.webhookEvent.update({
    where: { eventId },
    data: { processed: true },
  });

  return NextResponse.json({ ok: true });
}
