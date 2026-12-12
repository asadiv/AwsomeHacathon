import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const borrower = await prisma.borrower.findFirst({
    where: { id, userId: user.id, deletedAt: null },
    include: {
      calls: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!borrower) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ borrower });
}

const patchSchema = z.object({
  nextFollowUpAt: z.string().nullable().optional(),
  currentStatus: z
    .enum([
      "AWAITING_FIRST_CALL",
      "CONTACTED_PROMISED",
      "REQUESTED_MORE_TIME",
      "PAYMENT_NOT_RECEIVED",
      "REPAYMENT_COMPLETED",
      "DISPUTED_AMOUNT",
      "UNABLE_TO_REACH",
      "ESCALATED_FOR_REVIEW",
    ])
    .optional(),
  outstandingAmount: z.coerce.number().min(0).optional(),
  initialContextText: z.string().max(4000).nullable().optional(),
});

export async function PATCH(req: Request, { params }: Params) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const existing = await prisma.borrower.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = patchSchema.parse(await req.json());
    const borrower = await prisma.borrower.update({
      where: { id },
      data: {
        ...(body.nextFollowUpAt !== undefined
          ? {
              nextFollowUpAt: body.nextFollowUpAt
                ? new Date(body.nextFollowUpAt)
                : null,
            }
          : {}),
        ...(body.currentStatus ? { currentStatus: body.currentStatus } : {}),
        ...(body.outstandingAmount !== undefined
          ? { outstandingAmount: body.outstandingAmount }
          : {}),
        ...(body.initialContextText !== undefined
          ? { initialContextText: body.initialContextText }
          : {}),
      },
    });
    return NextResponse.json({ borrower });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 400 });
    }
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const existing = await prisma.borrower.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.borrower.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
