import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  getProviderMode,
  isRealModeConfigured,
  listCuratedVoices,
  updateAssistantVoice,
} from "@/lib/uplift";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings =
    (await prisma.settings.findUnique({ where: { userId: user.id } })) ||
    (await prisma.settings.create({
      data: {
        userId: user.id,
        selectedVoiceId: process.env.UPLIFT_DEFAULT_VOICE_ID || "helpdesk-agent",
        selectedLanguage: "en",
        businessName: user.name,
      },
    }));

  return NextResponse.json({
    settings,
    voices: listCuratedVoices(),
    providerMode: getProviderMode(),
    realModeConfigured: isRealModeConfigured(),
  });
}

const schema = z.object({
  selectedLanguage: z.enum(["en", "ur"]).optional(),
  selectedVoiceId: z.string().min(1).max(64).optional(),
  businessName: z.string().max(120).nullable().optional(),
  applyVoiceToUplift: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = schema.parse(await req.json());
    const settings = await prisma.settings.upsert({
      where: { userId: user.id },
      update: {
        ...(body.selectedLanguage ? { selectedLanguage: body.selectedLanguage } : {}),
        ...(body.selectedVoiceId ? { selectedVoiceId: body.selectedVoiceId } : {}),
        ...(body.businessName !== undefined
          ? { businessName: body.businessName }
          : {}),
      },
      create: {
        userId: user.id,
        selectedLanguage: body.selectedLanguage || "en",
        selectedVoiceId:
          body.selectedVoiceId ||
          process.env.UPLIFT_DEFAULT_VOICE_ID ||
          "helpdesk-agent",
        businessName: body.businessName || user.name,
      },
    });

    if (body.selectedLanguage) {
      const cookieStore = await cookies();
      cookieStore.set("locale", body.selectedLanguage, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }

    let voiceSyncError: string | null = null;
    if (
      body.applyVoiceToUplift &&
      body.selectedVoiceId &&
      getProviderMode() === "real"
    ) {
      try {
        await updateAssistantVoice(body.selectedVoiceId);
      } catch (error) {
        voiceSyncError =
          error instanceof Error
            ? error.message
            : "Could not update Uplift assistant voice";
      }
    }

    return NextResponse.json({ settings, voiceSyncError });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
