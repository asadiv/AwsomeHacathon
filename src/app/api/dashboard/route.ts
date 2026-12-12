import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const borrowers = await prisma.borrower.findMany({
    where: { userId: user.id, deletedAt: null },
    include: {
      calls: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  const totalBorrowers = borrowers.length;
  const outstanding = borrowers.reduce(
    (sum, b) => sum + Number(b.outstandingAmount),
    0,
  );
  const overdue = borrowers.filter(
    (b) =>
      b.expectedRepaymentDate &&
      b.expectedRepaymentDate < now &&
      b.currentStatus !== "REPAYMENT_COMPLETED" &&
      Number(b.outstandingAmount) > 0,
  ).length;

  const calls = await prisma.call.findMany({
    where: { borrower: { userId: user.id } },
    orderBy: { createdAt: "desc" },
    take: 12,
    include: { borrower: true },
  });

  const callsMade = await prisma.call.count({
    where: { borrower: { userId: user.id } },
  });

  const successful = await prisma.call.count({
    where: {
      borrower: { userId: user.id },
      status: { in: ["COMPLETED", "DEMO_COMPLETED", "ANSWERED"] },
      outcome: { notIn: ["FAILED", "UNABLE_TO_REACH"] },
    },
  });

  const upcoming = borrowers
    .filter((b) => b.nextFollowUpAt && b.currentStatus !== "REPAYMENT_COMPLETED")
    .sort(
      (a, b) =>
        (a.nextFollowUpAt?.getTime() || 0) - (b.nextFollowUpAt?.getTime() || 0),
    )
    .slice(0, 6);

  return NextResponse.json({
    stats: {
      totalBorrowers,
      outstanding,
      overdue,
      callsMade,
      successful,
      upcomingCount: upcoming.length,
    },
    upcoming,
    recentCalls: calls,
  });
}
