import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { listCuratedVoices, synthesizePreview } from "@/lib/uplift";

const schema = z.object({
  voiceId: z.string().min(1),
});

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!process.env.UPLIFT_API_KEY) {
    return NextResponse.json(
      { error: "UPLIFT_API_KEY required for voice preview" },
      { status: 400 },
    );
  }

  try {
    const { voiceId } = schema.parse(await req.json());
    const voice = listCuratedVoices().find((v) => v.id === voiceId);
    const text =
      voice?.sampleText ||
      "السلام علیکم، یہ قرض کی ادائیگی کے حوالے سے ایک نمونہ آواز ہے۔";
    const audio = await synthesizePreview(voiceId, text);
    return new NextResponse(new Uint8Array(audio), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Preview failed" },
      { status: 502 },
    );
  }
}
