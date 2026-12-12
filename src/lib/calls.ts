import { BorrowerStatus, CallOutcome, CallStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { inferOutcomeFromText, mapOutcomeToBorrowerStatus } from "@/lib/status";
import {
  buildBorrowerInstructions,
  dispatchOutboundCall,
  getProviderMode,
  getSessionDetail,
  type UpliftSessionDetail,
} from "@/lib/uplift";

function decimalToString(value: Prisma.Decimal | number | string) {
  return value.toString();
}

export async function initiateBorrowerCall(userId: string, borrowerId: string) {
  const borrower = await prisma.borrower.findFirst({
    where: { id: borrowerId, userId, deletedAt: null },
    include: {
      calls: {
        orderBy: { createdAt: "desc" },
        take: 8,
        where: {
          status: { in: ["COMPLETED", "DEMO_COMPLETED", "ANSWERED"] },
        },
      },
      user: { include: { settings: true } },
    },
  });

  if (!borrower) {
    throw new Error("Borrower not found");
  }

  if (borrower.currentStatus === "REPAYMENT_COMPLETED") {
    throw new Error("Borrower has already completed repayment");
  }

  const previousSummaries = borrower.calls
    .map((c) => c.summary)
    .filter((s): s is string => Boolean(s))
    .reverse();

  const instructions = buildBorrowerInstructions({
    borrowerName: borrower.name,
    phoneNumber: borrower.phoneNumber,
    outstandingAmount: decimalToString(borrower.outstandingAmount),
    amountBorrowed: decimalToString(borrower.amountBorrowed),
    expectedRepaymentDate: borrower.expectedRepaymentDate
      ? borrower.expectedRepaymentDate.toISOString().slice(0, 10)
      : null,
    initialContextText: borrower.initialContextText,
    currentStatus: borrower.currentStatus,
    previousSummaries,
    businessName: borrower.user.settings?.businessName,
  });

  const variables = {
    borrowerName: borrower.name,
    outstandingAmount: decimalToString(borrower.outstandingAmount),
    amountBorrowed: decimalToString(borrower.amountBorrowed),
    phoneNumber: borrower.phoneNumber,
    status: borrower.currentStatus,
  };

  const mode = getProviderMode();

  if (mode === "demo") {
    return createDemoCall({
      borrowerId: borrower.id,
      instructions,
      variables,
    });
  }

  try {
    const response = await dispatchOutboundCall({
      toNumber: borrower.phoneNumber,
      variables,
      additionalInstructions: instructions,
      idempotencyKey: `borrower-${borrower.id}-${Date.now()}`,
    });

    const call = await prisma.call.create({
      data: {
        borrowerId: borrower.id,
        providerCallId: response.callId,
        externalRef: response.externalRef,
        status: "DISPATCHED",
        isDemo: false,
        contextSnapshot: instructions,
      },
    });

    await prisma.borrower.update({
      where: { id: borrower.id },
      data: { lastCalledAt: new Date() },
    });

    return { call, mode: "real" as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Call failed";
    const failed = await prisma.call.create({
      data: {
        borrowerId: borrower.id,
        status: "FAILED",
        outcome: "FAILED",
        failureReason: message,
        endedAt: new Date(),
        isDemo: false,
        contextSnapshot: instructions,
      },
    });
    return { call: failed, mode: "real" as const, error: message };
  }
}

async function createDemoCall(input: {
  borrowerId: string;
  instructions: string;
  variables: Record<string, string>;
}) {
  const startedAt = new Date();
  const duration = 95 + Math.floor(Math.random() * 40);
  const endedAt = new Date(startedAt.getTime() + duration * 1000);
  const promiseDate = new Date();
  promiseDate.setDate(promiseDate.getDate() + 5);

  const summary = `${input.variables.borrowerName} confirmed the outstanding amount of PKR ${input.variables.outstandingAmount} and politely asked for a few more days. They promised to repay by ${promiseDate.toISOString().slice(0, 10)}.`;
  const borrowerResponse =
    "میں واجب الادا رقم ادا کروں گا، مجھے چند دن اور چاہییں۔ ان شاء اللہ اس تاریخ تک ادائیگی کر دوں گا۔";
  const transcript = [
    {
      speaker: "agent",
      text: `السلام علیکم، کیا میری بات ${input.variables.borrowerName} سے ہو رہی ہے؟`,
    },
    { speaker: "caller", text: "جی ہاں، بولیں۔" },
    {
      speaker: "agent",
      text: `میں قرض کی بقایا رقم PKR ${input.variables.outstandingAmount} کے حوالے سے رابطہ کر رہی ہوں۔ کیا آپ بتائیں گے کہ کب تک ادا کر سکیں گے؟`,
    },
    { speaker: "caller", text: borrowerResponse },
    {
      speaker: "agent",
      text: "شکریہ۔ میں نے آپ کا وعدہ نوٹ کر لیا ہے۔ اللہ حافظ۔",
    },
  ];

  const call = await prisma.call.create({
    data: {
      borrowerId: input.borrowerId,
      providerCallId: `demo_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`,
      status: "DEMO_COMPLETED",
      startedAt,
      endedAt,
      duration,
      summary,
      summaryHeadline: "Borrower requested more time and set a promise date",
      transcript: JSON.stringify(transcript),
      borrowerResponse,
      promisedPaymentDate: promiseDate,
      outcome: "REQUESTED_TIME",
      isDemo: true,
      contextSnapshot: input.instructions,
    },
  });

  await prisma.borrower.update({
    where: { id: input.borrowerId },
    data: {
      lastCalledAt: startedAt,
      currentStatus: "REQUESTED_MORE_TIME",
      nextFollowUpAt: promiseDate,
    },
  });

  return { call, mode: "demo" as const };
}

export async function syncCallFromProvider(providerCallId: string) {
  const detail = await getSessionDetail(providerCallId, true);
  return applySessionToCall(providerCallId, detail);
}

export async function applySessionToCall(
  providerCallId: string,
  detail: UpliftSessionDetail,
) {
  const call = await prisma.call.findUnique({
    where: { providerCallId },
  });
  if (!call) return null;

  const status = mapProviderState(detail);
  const transcriptText = detail.transcript
    ? JSON.stringify(detail.transcript)
    : call.transcript;
  const summaryParts = [
    detail.summary?.headline,
    ...(detail.summary?.bullets || []),
  ].filter(Boolean);
  const summary = summaryParts.length ? summaryParts.join(" — ") : call.summary;
  const borrowerResponse =
    detail.transcript
      ?.filter((t) => t.speaker === "caller" || t.speaker === "borrower")
      .map((t) => t.text)
      .join(" ") || call.borrowerResponse;

  const outcome =
    call.outcome ||
    inferFromSession(detail, summary || borrowerResponse || "");

  const updated = await prisma.call.update({
    where: { id: call.id },
    data: {
      status,
      endedAt: detail.endedAt ? new Date(detail.endedAt) : call.endedAt,
      duration: detail.durationSec ?? call.duration,
      summary,
      summaryHeadline: detail.summary?.headline || call.summaryHeadline,
      transcript: transcriptText,
      recordingUrl: detail.audioUrl || call.recordingUrl,
      borrowerResponse,
      outcome,
      failureReason: detail.failureReason || call.failureReason,
    },
  });

  const borrowerStatus = mapOutcomeToBorrowerStatus(outcome);
  if (borrowerStatus) {
    const data: {
      currentStatus: BorrowerStatus;
      nextFollowUpAt?: Date | null;
      outstandingAmount?: Prisma.Decimal;
    } = { currentStatus: borrowerStatus };

    if (outcome === "COMPLETED_PAYMENT") {
      data.outstandingAmount = new Prisma.Decimal(0);
      data.nextFollowUpAt = null;
    }

    await prisma.borrower.update({
      where: { id: call.borrowerId },
      data,
    });
  }

  return updated;
}

function mapProviderState(detail: UpliftSessionDetail): CallStatus {
  const state = (detail.state || "").toLowerCase();
  if (state === "completed" && detail.connected) return "COMPLETED";
  if (state === "answered") return "ANSWERED";
  if (state === "ringing") return "RINGING";
  if (state === "dialing" || state === "dispatched") return "DIALING";
  if (state === "failed") {
    const reason = (detail.failureReason || "").toLowerCase();
    if (reason.includes("busy")) return "BUSY";
    if (reason.includes("no_answer") || reason.includes("no-answer")) {
      return "NO_ANSWER";
    }
    return "FAILED";
  }
  if (state === "completed" && !detail.connected) return "NO_ANSWER";
  return "DISPATCHED";
}

function inferFromSession(
  detail: UpliftSessionDetail,
  text: string,
): CallOutcome {
  if (detail.callback) return "CALLBACK_REQUESTED";
  const payload = detail.conversion?.payload;
  if (payload) {
    const raw = JSON.stringify(payload).toLowerCase();
    if (raw.includes("promis")) return "PROMISED_PAYMENT";
    if (raw.includes("dispute")) return "DISPUTED";
    if (raw.includes("paid")) return "ALREADY_PAID";
  }
  return inferOutcomeFromText(text);
}
