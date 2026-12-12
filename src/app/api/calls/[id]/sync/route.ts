import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { syncCallFromProvider } from "@/lib/calls";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const call = await prisma.call.findFirst({
    where: { id, borrower: { userId: user.id } },
  });
  if (!call) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!call.providerCallId || call.isDemo) {
    return NextResponse.json({ call });
  }

  try {
    const updated = await syncCallFromProvider(call.providerCallId);
    return NextResponse.json({ call: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Sync failed" },
      { status: 502 },
    );
  }
}
