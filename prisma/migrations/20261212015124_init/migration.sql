-- CreateEnum
CREATE TYPE "BorrowerStatus" AS ENUM ('AWAITING_FIRST_CALL', 'CONTACTED_PROMISED', 'REQUESTED_MORE_TIME', 'PAYMENT_NOT_RECEIVED', 'REPAYMENT_COMPLETED', 'DISPUTED_AMOUNT', 'UNABLE_TO_REACH', 'ESCALATED_FOR_REVIEW');

-- CreateEnum
CREATE TYPE "CallStatus" AS ENUM ('QUEUED', 'DISPATCHED', 'DIALING', 'RINGING', 'ANSWERED', 'COMPLETED', 'FAILED', 'BUSY', 'NO_ANSWER', 'DEMO_COMPLETED');

-- CreateEnum
CREATE TYPE "CallOutcome" AS ENUM ('PROMISED_PAYMENT', 'REQUESTED_TIME', 'DISPUTED', 'ALREADY_PAID', 'UNABLE_TO_REACH', 'REFUSED', 'CALLBACK_REQUESTED', 'COMPLETED_PAYMENT', 'OTHER', 'FAILED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Borrower" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "amountBorrowed" DECIMAL(14,2) NOT NULL,
    "outstandingAmount" DECIMAL(14,2) NOT NULL,
    "expectedRepaymentDate" TIMESTAMP(3),
    "initialContextText" TEXT,
    "initialContextAudioUrl" TEXT,
    "currentStatus" "BorrowerStatus" NOT NULL DEFAULT 'AWAITING_FIRST_CALL',
    "lastCalledAt" TIMESTAMP(3),
    "nextFollowUpAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Borrower_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Call" (
    "id" TEXT NOT NULL,
    "borrowerId" TEXT NOT NULL,
    "providerCallId" TEXT,
    "externalRef" TEXT,
    "status" "CallStatus" NOT NULL DEFAULT 'QUEUED',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "duration" INTEGER,
    "summary" TEXT,
    "summaryHeadline" TEXT,
    "transcript" TEXT,
    "recordingUrl" TEXT,
    "borrowerResponse" TEXT,
    "promisedPaymentDate" TIMESTAMP(3),
    "promisedPaymentAmount" DECIMAL(14,2),
    "outcome" "CallOutcome",
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "failureReason" TEXT,
    "contextSnapshot" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Call_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "selectedVoiceId" TEXT NOT NULL DEFAULT 'helpdesk-agent',
    "selectedLanguage" TEXT NOT NULL DEFAULT 'en',
    "businessName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEvent" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Borrower_userId_deletedAt_idx" ON "Borrower"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "Borrower_userId_nextFollowUpAt_idx" ON "Borrower"("userId", "nextFollowUpAt");

-- CreateIndex
CREATE INDEX "Borrower_userId_currentStatus_idx" ON "Borrower"("userId", "currentStatus");

-- CreateIndex
CREATE INDEX "Borrower_phoneNumber_idx" ON "Borrower"("phoneNumber");

-- CreateIndex
CREATE INDEX "Call_borrowerId_createdAt_idx" ON "Call"("borrowerId", "createdAt");

-- CreateIndex
CREATE INDEX "Call_status_idx" ON "Call"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Call_providerCallId_key" ON "Call"("providerCallId");

-- CreateIndex
CREATE UNIQUE INDEX "Settings_userId_key" ON "Settings"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookEvent_eventId_key" ON "WebhookEvent"("eventId");

-- AddForeignKey
ALTER TABLE "Borrower" ADD CONSTRAINT "Borrower_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Call" ADD CONSTRAINT "Call_borrowerId_fkey" FOREIGN KEY ("borrowerId") REFERENCES "Borrower"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Settings" ADD CONSTRAINT "Settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebhookEvent" ADD CONSTRAINT "WebhookEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
