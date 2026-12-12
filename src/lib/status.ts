import { BorrowerStatus, CallOutcome, CallStatus } from "@prisma/client";

export const borrowerStatusLabels: Record<
  BorrowerStatus,
  { en: string; ur: string }
> = {
  AWAITING_FIRST_CALL: {
    en: "Awaiting first call",
    ur: "پہلی کال کا انتظار",
  },
  CONTACTED_PROMISED: {
    en: "Contacted; promised payment",
    ur: "رابطہ ہوا؛ ادائیگی کا وعدہ",
  },
  REQUESTED_MORE_TIME: {
    en: "Requested additional time",
    ur: "مزید وقت کی درخواست",
  },
  PAYMENT_NOT_RECEIVED: {
    en: "Payment not received",
    ur: "ادائیگی موصول نہیں ہوئی",
  },
  REPAYMENT_COMPLETED: {
    en: "Repayment completed",
    ur: "ادائیگی مکمل",
  },
  DISPUTED_AMOUNT: {
    en: "Disputed outstanding amount",
    ur: "رقم متنازعہ",
  },
  UNABLE_TO_REACH: {
    en: "Unable to reach",
    ur: "رابطہ ممکن نہیں",
  },
  ESCALATED_FOR_REVIEW: {
    en: "Escalated for human review",
    ur: "انسانی جائزے کے لیے بھیجا گیا",
  },
};

export const callStatusLabels: Record<CallStatus, { en: string; ur: string }> = {
  QUEUED: { en: "Queued", ur: "قطار میں" },
  DISPATCHED: { en: "Dispatched", ur: "بھیجی گئی" },
  DIALING: { en: "Dialing", ur: "ڈائل ہو رہی ہے" },
  RINGING: { en: "Ringing", ur: "بج رہی ہے" },
  ANSWERED: { en: "Answered", ur: "جواب ملا" },
  COMPLETED: { en: "Completed", ur: "مکمل" },
  FAILED: { en: "Failed", ur: "ناکام" },
  BUSY: { en: "Busy", ur: "مصروف" },
  NO_ANSWER: { en: "No answer", ur: "جواب نہیں ملا" },
  DEMO_COMPLETED: { en: "Demo completed", ur: "ڈیمو مکمل" },
};

export const callOutcomeLabels: Record<CallOutcome, { en: string; ur: string }> = {
  PROMISED_PAYMENT: { en: "Promised payment", ur: "ادائیگی کا وعدہ" },
  REQUESTED_TIME: { en: "Requested more time", ur: "مزید وقت مانگا" },
  DISPUTED: { en: "Disputed amount", ur: "رقم متنازعہ" },
  ALREADY_PAID: { en: "Claims already paid", ur: "ادا کر چکے ہیں" },
  UNABLE_TO_REACH: { en: "Unable to reach", ur: "رابطہ نہیں ہوا" },
  REFUSED: { en: "Refused", ur: "انکار" },
  CALLBACK_REQUESTED: { en: "Callback requested", ur: "واپس کال کی درخواست" },
  COMPLETED_PAYMENT: { en: "Payment completed", ur: "ادائیگی مکمل" },
  OTHER: { en: "Other", ur: "دیگر" },
  FAILED: { en: "Failed", ur: "ناکام" },
};

export function mapOutcomeToBorrowerStatus(
  outcome: CallOutcome | null,
): BorrowerStatus | null {
  switch (outcome) {
    case "PROMISED_PAYMENT":
      return "CONTACTED_PROMISED";
    case "REQUESTED_TIME":
    case "CALLBACK_REQUESTED":
      return "REQUESTED_MORE_TIME";
    case "DISPUTED":
    case "ALREADY_PAID":
      return "DISPUTED_AMOUNT";
    case "UNABLE_TO_REACH":
    case "FAILED":
      return "UNABLE_TO_REACH";
    case "COMPLETED_PAYMENT":
      return "REPAYMENT_COMPLETED";
    case "REFUSED":
      return "ESCALATED_FOR_REVIEW";
    default:
      return null;
  }
}

export function inferOutcomeFromText(text: string): CallOutcome {
  const lower = text.toLowerCase();
  if (/dispute|متنازع|غلط رقم|already paid|ادا کر/.test(lower)) return "DISPUTED";
  if (/promise|وعدہ|will pay|ادا کر(وں|یں) گا|by \d/.test(lower)) return "PROMISED_PAYMENT";
  if (/more time|مزید وقت|next week|اگلے ہفتے/.test(lower)) return "REQUESTED_TIME";
  if (/callback|واپس کال|later/.test(lower)) return "CALLBACK_REQUESTED";
  if (/no answer|busy|unable|جواب نہیں|مصروف/.test(lower)) return "UNABLE_TO_REACH";
  if (/refus|انکار/.test(lower)) return "REFUSED";
  return "OTHER";
}
