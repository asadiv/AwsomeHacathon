import type { CallOutcome } from "@prisma/client";
import type { Locale } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/utils";

export type DemoCallCopy = {
  summaryHeadline: string;
  summary: string;
  borrowerResponse: string;
  transcript: Array<{ speaker: string; text: string }>;
};

export function buildDemoCallCopy(input: {
  locale: Locale;
  borrowerName: string;
  outstandingAmount: string;
  promiseDate: Date;
}): DemoCallCopy {
  const amount = input.outstandingAmount;
  const promiseIso = input.promiseDate.toISOString().slice(0, 10);
  const promiseLabel = formatDate(input.promiseDate, input.locale);

  if (input.locale === "ur") {
    return {
      summaryHeadline: "قرض دار نے مزید وقت مانگا اور ادائیگی کی تاریخ مقرر کی",
      summary: `${input.borrowerName} نے واجب الادا رقم PKR ${amount} کی تصدیق کی اور نرمی سے چند دن مزید مانگے۔ انہوں نے ${promiseLabel} تک ادائیگی کا وعدہ کیا۔`,
      borrowerResponse:
        "میں واجب الادا رقم ادا کروں گا، مجھے چند دن اور چاہییں۔ ان شاء اللہ اس تاریخ تک ادائیگی کر دوں گا۔",
      transcript: [
        {
          speaker: "agent",
          text: `السلام علیکم، کیا میری بات ${input.borrowerName} سے ہو رہی ہے؟`,
        },
        { speaker: "caller", text: "جی ہاں، بولیں۔" },
        {
          speaker: "agent",
          text: `میں قرض کی بقایا رقم PKR ${amount} کے حوالے سے رابطہ کر رہی ہوں۔ کیا آپ بتائیں گے کہ کب تک ادا کر سکیں گے؟`,
        },
        {
          speaker: "caller",
          text: "میں واجب الادا رقم ادا کروں گا، مجھے چند دن اور چاہییں۔ ان شاء اللہ اس تاریخ تک ادائیگی کر دوں گا۔",
        },
        {
          speaker: "agent",
          text: "شکریہ۔ میں نے آپ کا وعدہ نوٹ کر لیا ہے۔ اللہ حافظ۔",
        },
      ],
    };
  }

  return {
    summaryHeadline: "Borrower requested more time and set a promise date",
    summary: `${input.borrowerName} confirmed the outstanding amount of PKR ${amount} and politely asked for a few more days. They promised to repay by ${promiseIso}.`,
    borrowerResponse:
      "میں واجب الادا رقم ادا کروں گا، مجھے چند دن اور چاہییں۔ ان شاء اللہ اس تاریخ تک ادائیگی کر دوں گا۔",
    transcript: [
      {
        speaker: "agent",
        text: `السلام علیکم، کیا میری بات ${input.borrowerName} سے ہو رہی ہے؟`,
      },
      { speaker: "caller", text: "جی ہاں، بولیں۔" },
      {
        speaker: "agent",
        text: `میں قرض کی بقایا رقم PKR ${amount} کے حوالے سے رابطہ کر رہی ہوں۔ کیا آپ بتائیں گے کہ کب تک ادا کر سکیں گے؟`,
      },
      {
        speaker: "caller",
        text: "میں واجب الادا رقم ادا کروں گا، مجھے چند دن اور چاہییں۔ ان شاء اللہ اس تاریخ تک ادائیگی کر دوں گا۔",
      },
      {
        speaker: "agent",
        text: "شکریہ۔ میں نے آپ کا وعدہ نوٹ کر لیا ہے۔ اللہ حافظ۔",
      },
    ],
  };
}

/**
 * Rebuild demo call presentation for the current UI locale so screenshots
 * stay fully Urdu/English even if the call was created under another locale.
 */
export function presentDemoCall(input: {
  locale: Locale;
  borrowerName: string;
  outstandingAmount: string;
  promisedPaymentDate: Date | null;
  outcome: CallOutcome | null;
  fallbackSummary: string | null;
  fallbackHeadline: string | null;
  fallbackResponse: string | null;
}) {
  const promiseDate =
    input.promisedPaymentDate ||
    (() => {
      const d = new Date();
      d.setDate(d.getDate() + 5);
      return d;
    })();

  // Current demo script always models "requested more time".
  if (!input.outcome || input.outcome === "REQUESTED_TIME") {
    const copy = buildDemoCallCopy({
      locale: input.locale,
      borrowerName: input.borrowerName,
      outstandingAmount: input.outstandingAmount,
      promiseDate,
    });
    return {
      summaryHeadline: copy.summaryHeadline,
      summary: copy.summary,
      borrowerResponse: copy.borrowerResponse,
    };
  }

  return {
    summaryHeadline: input.fallbackHeadline,
    summary: input.fallbackSummary,
    borrowerResponse: input.fallbackResponse,
  };
}
