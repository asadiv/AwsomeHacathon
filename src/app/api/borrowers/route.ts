import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { saveAudioUpload } from "@/lib/storage";
import { normalizePakistaniPhone } from "@/lib/utils";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();

  const borrowers = await prisma.borrower.findMany({
    where: {
      userId: user.id,
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { phoneNumber: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { calls: true } },
    },
  });

  return NextResponse.json({ borrowers });
}

const createSchema = z.object({
  name: z.string().min(2).max(120),
  phoneNumber: z.string().min(10).max(20),
  amountBorrowed: z.coerce.number().positive().max(100_000_000),
  expectedRepaymentDate: z.string().optional().nullable(),
  initialContextText: z.string().max(4000).optional().nullable(),
});

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const form = await req.formData();
    const parsed = createSchema.parse({
      name: form.get("name"),
      phoneNumber: form.get("phoneNumber"),
      amountBorrowed: form.get("amountBorrowed"),
      expectedRepaymentDate: form.get("expectedRepaymentDate") || null,
      initialContextText: form.get("initialContextText") || null,
    });

    const phone = normalizePakistaniPhone(parsed.phoneNumber);
    if (!phone) {
      return NextResponse.json({ error: "Invalid phone number" }, { status: 400 });
    }

    let audioUrl: string | null = null;
    const audio = form.get("contextAudio");
    if (audio instanceof File && audio.size > 0) {
      audioUrl = await saveAudioUpload(audio, "context");
    }

    const expected = parsed.expectedRepaymentDate
      ? new Date(parsed.expectedRepaymentDate)
      : null;

    const borrower = await prisma.borrower.create({
      data: {
        userId: user.id,
        name: parsed.name.trim(),
        phoneNumber: phone,
        amountBorrowed: parsed.amountBorrowed,
        outstandingAmount: parsed.amountBorrowed,
        expectedRepaymentDate: expected && !Number.isNaN(expected.getTime()) ? expected : null,
        initialContextText: parsed.initialContextText?.trim() || null,
        initialContextAudioUrl: audioUrl,
        nextFollowUpAt: expected && !Number.isNaN(expected.getTime()) ? expected : null,
      },
    });

    return NextResponse.json({ borrower }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create borrower" },
      { status: 500 },
    );
  }
}
