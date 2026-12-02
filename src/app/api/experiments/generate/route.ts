import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/auth/adminSession";
import { addExperimentVisualTypes } from "@/lib/instruments/visualType";
import { experimentSchema } from "@/lib/validation/experimentSchema";
import { subjects } from "@/types/experiment";

const generationRequestSchema = z.object({
  topic: z.string().trim().min(4).max(500),
  subject: z.enum(subjects),
  grade: z.string().trim().min(2).max(80),
});

const responseEnvelopeSchema = z.object({
  output: z.array(z.object({
    content: z.array(z.object({
      type: z.string(),
      text: z.string().optional(),
    }).passthrough()).optional(),
  }).passthrough()).optional(),
}).passthrough();

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const authenticated = verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value,
  );
  if (!authenticated) {
    return NextResponse.json({ error: "سجّل دخول المعلم أولاً." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات طلب التجربة غير صالحة." }, { status: 400 });
  }
  const requestData = generationRequestSchema.safeParse(body);
  if (!requestData.success) {
    return NextResponse.json({ error: "أدخل المادة والصف وموضوعاً واضحاً للتجربة." }, { status: 400 });
  }
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "أضف OPENAI_API_KEY في إعدادات Vercel Environment Variables لتفعيل الإنشاء بالذكاء الاصطناعي." },
      { status: 503 },
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        max_output_tokens: 3500,
        input: [
          {
            role: "system",
            content: [{
              type: "input_text",
              text: [
                "أنشئ تجربة مدرسية تفاعلية ثنائية اللغة (العربية والإنجليزية) ككائن JSON فقط.",
                "التزم بدقة بالمخطط المطلوب: id,title,titleEn,subject,grade,gradeEn,difficulty,objective,objectiveEn,theory,theoryEn,durationMinutes,visible,safetyNotes,safetyNotesEn,tools,materials,steps,outcome,quiz اختياري.",
                "يحتوي كل Tool على id,nameAr,nameEn,icon,capacity اختياري,unit اختياري.",
                "يحتوي كل Material على id,nameAr,nameEn,color بصيغة #RRGGBB,icon,concentration اختياري,quantityUnit من ml أو g أو drops.",
                "كل Step يحتوي id,title,titleEn,instruction,instructionEn,action,condition{toolId,materialId اختياري,action,quantity اختياري,temperature اختياري},hint,hintEn,visualEffect,safetyWarning اختياري,safetyWarningEn اختياري.",
                "يحتوي outcome على observations بالعربية وobservationsEn بالإنجليزية، وconclusion بالعربية وconclusionEn بالإنجليزية.",
                "اجعل action واحداً من add,pour,mix,heat,measure,connect,observe,switch-on,adjust-lens,apply-reagent.",
                "اجعل visualEffect واحداً من pour,mix,bubble,heat,measure,observe,none.",
                "يجب أن تشير كل خطوة إلى أداة موجودة في tools، وكل مادة مستخدمة إلى materials.",
                "أضف هدفاً ونظرية وخطوات متسلسلة وقراءات واستنتاجاً واضحاً. اجعل كل الأسماء عربية مع ترجمة إنجليزية.",
                "أضف تحذيرات سلامة مناسبة، ولا تقترح تفاعلات أو تعليمات خطرة أو استخدام لهب مع غاز قابل للاشتعال.",
                "لا تضف Markdown أو حقولاً خارج المخطط.",
              ].join(" "),
            }],
          },
          {
            role: "user",
            content: [{
              type: "input_text",
              text: `المادة: ${requestData.data.subject}\nالصف: ${requestData.data.grade}\nموضوع التجربة المطلوب: ${requestData.data.topic}`,
            }],
          },
        ],
        text: { format: { type: "json_object" } },
      }),
      signal: AbortSignal.timeout(60000),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "تعذر الاتصال بخدمة الذكاء الاصطناعي؛ حاول مجدداً." }, { status: 502 });
  }

  if (!upstream.ok) {
    return NextResponse.json(
      { error: `تعذر إنشاء التجربة من OpenAI (رمز الاستجابة ${upstream.status}).` },
      { status: 502 },
    );
  }

  let upstreamBody: unknown;
  try {
    upstreamBody = await upstream.json();
  } catch {
    return NextResponse.json({ error: "استجابة خدمة الذكاء الاصطناعي غير صالحة." }, { status: 502 });
  }
  const envelope = responseEnvelopeSchema.safeParse(upstreamBody);
  const generatedText = envelope.success
    ? envelope.data.output
        ?.flatMap((item) => item.content ?? [])
        .find((item) => item.type === "output_text")?.text
    : undefined;
  if (!generatedText) {
    return NextResponse.json({ error: "لم تُرجع خدمة الذكاء الاصطناعي محتوى تجربة قابلاً للقراءة." }, { status: 502 });
  }

  let generatedData: unknown;
  try {
    generatedData = JSON.parse(generatedText);
  } catch {
    return NextResponse.json({ error: "نتيجة الذكاء الاصطناعي ليست بصيغة JSON صحيحة." }, { status: 502 });
  }
  const generatedExperiment = experimentSchema.safeParse(generatedData);
  if (!generatedExperiment.success) {
    return NextResponse.json(
      { error: "التجربة الناتجة لا تطابق نموذج البيانات. أعد المحاولة بموضوع أكثر تحديداً." },
      { status: 502 },
    );
  }

  const experiment = addExperimentVisualTypes({
    ...generatedExperiment.data,
    id: `ai-${randomUUID()}`,
    subject: requestData.data.subject,
    grade: requestData.data.grade,
    visible: false,
  });
  return NextResponse.json({ experiment }, { headers: { "Cache-Control": "no-store" } });
}
