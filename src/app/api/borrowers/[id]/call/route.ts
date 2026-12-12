import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { initiateBorrowerCall } from "@/lib/calls";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const result = await initiateBorrowerCall(user.id, id);
    if ("error" in result && result.error) {
      return NextResponse.json(
        {
          error: result.error,
          call: result.call,
          mode: result.mode,
        },
        { status: 502 },
      );
    }
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Call failed" },
      { status: 400 },
    );
  }
}
