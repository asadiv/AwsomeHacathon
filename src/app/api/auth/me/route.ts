import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getProviderMode, isRealModeConfigured } from "@/lib/uplift";

export async function GET() {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email },
    providerMode: getProviderMode(),
    realModeConfigured: isRealModeConfigured(),
  });
}
