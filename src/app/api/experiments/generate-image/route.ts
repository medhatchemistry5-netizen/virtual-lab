import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/auth/adminSession";
import { subjects } from "@/types/experiment";

const imageRequestSchema = z.object({
  title: z.string().trim().min(2).max(180),
  titleEn: z.string().trim().max(180).optional(),
  subject: z.enum(subjects),
  objective: z.string().trim().min(4).max(500),
  objectiveEn: z.string().trim().max(500).optional(),
  tools: z.array(z.string().trim().min(1).max(100)).max(16),
  materials: z.array(z.string().trim().min(1).max(100)).max(16),
});

const imageResponseSchema = z.object({
  data: z.array(z.object({
    b64_json: z.string().min(1).optional(),
  }).passthrough()).min(1),
}).passthrough();

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ error: "سجّل دخول المعلم أولاً." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات طلب الصورة غير صالحة." }, { status: 400 });
  }

  const parsed = imageRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "أكمل عنوان التجربة والهدف قبل توليد الصورة." }, { status: 400 });
  }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "أضف OPENAI_API_KEY في إعدادات الخادم لتفعيل توليد الصور بالذكاء الاصطناعي." },
      { status: 503 },
    );
  }

  const { title, titleEn, subject, objective, objectiveEn, tools, materials } = parsed.data;
  const prompt = [
    "Create a single highly realistic, photorealistic 3D-rendered educational science laboratory experiment scene.",
    `Subject area: ${subject}. Experiment: ${titleEn || title}. Scientific objective: ${objectiveEn || objective}.`,
    `Show these accurate apparatus and materials: ${[...tools, ...materials].join(", ") || "appropriate school laboratory equipment"}.`,
    "Use physically plausible glass, metal and liquid materials, soft cinematic laboratory lighting, a clean uncluttered composition, and realistic depth, reflections and shadows.",
    "The scene must be safe and suitable for a school science lesson. Show protective equipment where appropriate.",
    "No text, labels, letters, logos, watermarks, dangerous procedures, or exaggerated effects. One scene, landscape composition.",
  ].join(" ");

  let upstream: Response;
  try {
    upstream = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1",
        prompt,
        size: "1536x1024",
        quality: "medium",
        n: 1,
      }),
      signal: AbortSignal.timeout(60000),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "تعذر الاتصال بخدمة توليد الصور؛ حاول مجدداً." }, { status: 502 });
  }

  if (!upstream.ok) {
    return NextResponse.json(
      { error: `تعذر توليد الصورة من OpenAI (رمز الاستجابة ${upstream.status}).` },
      { status: 502 },
    );
  }

  let upstreamBody: unknown;
  try {
    upstreamBody = await upstream.json();
  } catch {
    return NextResponse.json({ error: "استجابة خدمة توليد الصور غير صالحة." }, { status: 502 });
  }
  const imageResponse = imageResponseSchema.safeParse(upstreamBody);
  const base64Image = imageResponse.success ? imageResponse.data.data[0]?.b64_json : undefined;
  if (!base64Image) {
    return NextResponse.json({ error: "لم تُرجع خدمة توليد الصور صورة قابلة للعرض." }, { status: 502 });
  }

  return NextResponse.json(
    { imageDataUrl: `data:image/png;base64,${base64Image}` },
    { headers: { "Cache-Control": "no-store" } },
  );
}
