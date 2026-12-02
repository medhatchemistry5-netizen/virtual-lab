"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { seedExperiments } from "@/data/seedExperiments";
import { InstrumentIcon, MaterialIcon } from "@/components/Instruments/InstrumentIcon";
import { experimentRepository } from "@/lib/storage/experimentRepository";
import { resolveToolVisualType } from "@/lib/instruments/visualType";
import {
  parseSchoolSettings,
  readSchoolSettingsSnapshot,
  saveSchoolSettings,
} from "@/lib/storage/schoolSettingsRepository";
import type {
  Experiment,
  Step,
  StepAction,
  Subject,
  ToolRef,
} from "@/types/experiment";
import { DEFAULT_SCHOOL_SETTINGS } from "@/types/schoolSettings";
import { experimentSchema } from "@/lib/validation/experimentSchema";

const subjectLabels: Record<Subject, string> = {
  chemistry: "الكيمياء",
  physics: "الفيزياء",
  biology: "الأحياء",
};

const actionLabels: Record<StepAction, string> = {
  add: "إضافة",
  pour: "سكب",
  mix: "خلط",
  heat: "تسخين",
  measure: "قياس",
  connect: "توصيل",
  observe: "ملاحظة",
  "switch-on": "تشغيل",
  "adjust-lens": "ضبط العدسة",
  "apply-reagent": "إضافة كاشف",
};

const allTools = uniqueById(seedExperiments.flatMap((experiment) => experiment.tools));
const allMaterials = uniqueById(seedExperiments.flatMap((experiment) => experiment.materials));

function uniqueById<T extends { id: string }>(items: T[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

function makeExperimentDraft(subject: Subject): Experiment {
  const source = seedExperiments.find((experiment) => experiment.subject === subject) ?? seedExperiments[0];
  return {
    ...source,
    id: `teacher-${crypto.randomUUID()}`,
    title: "",
    titleEn: "",
    grade: "",
    objective: "",
    theory: "",
    visible: false,
    safetyNotes: [],
    tools: [],
    materials: [],
    steps: [],
    outcome: {
      finalColor: "#7dd3fc",
      bubbles: false,
      gasType: "none",
      temperature: 24,
      meterReadings: {},
      observations: [],
      conclusion: "",
    },
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [settings, setSettings] = useState(DEFAULT_SCHOOL_SETTINGS);
  const [notice, setNotice] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiSubject, setAiSubject] = useState<Subject>("chemistry");
  const [aiGrade, setAiGrade] = useState("");
  const [aiDraft, setAiDraft] = useState<Experiment | null>(null);
  const [manualDraft, setManualDraft] = useState<Experiment | null>(null);
  const [stepDraft, setStepDraft] = useState({
    title: "",
    instruction: "",
    hint: "",
    action: "add" as StepAction,
    toolId: "",
    materialId: "",
    quantity: "",
  });
  const [importError, setImportError] = useState("");
  const [customToolNameAr, setCustomToolNameAr] = useState("");
  const [customToolNameEn, setCustomToolNameEn] = useState("");

  const toolsForSubject = useMemo(() => manualDraft?.tools ?? [], [manualDraft?.tools]);
  const materialsForSubject = useMemo(
    () => allMaterials.filter((material) => seedExperiments.some(
      (experiment) => experiment.subject === manualDraft?.subject && experiment.materials.some((item) => item.id === material.id),
    )),
    [manualDraft?.subject],
  );

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("تعذر التحقق من جلسة المعلم.");
        const result = await response.json() as { authenticated: boolean };
        if (!active) return;
        setAuthenticated(result.authenticated);
        if (result.authenticated) loadDashboardData();
      })
      .catch((error: unknown) => {
        if (active) {
          setAuthenticated(false);
          setLoginError(getErrorMessage(error, "تعذر الاتصال بالخادم."));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function loadDashboardData() {
    try {
      setExperiments(await experimentRepository.list());
      setSettings(parseSchoolSettings(readSchoolSettingsSnapshot()));
    } catch (error) {
      setNotice(getErrorMessage(error, "تعذر تحميل بيانات لوحة المعلم."));
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setLoginError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json() as { error?: string; authenticated?: boolean };
      if (!response.ok || !result.authenticated) {
        throw new Error(result.error ?? "تعذر تسجيل الدخول.");
      }
      setAuthenticated(true);
      setPassword("");
      await loadDashboardData();
    } catch (error) {
      setLoginError(getErrorMessage(error, "تعذر تسجيل الدخول."));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("تعذر إنهاء جلسة المعلم.");
      setAuthenticated(false);
      setAiDraft(null);
      setManualDraft(null);
    } catch (error) {
      setNotice(getErrorMessage(error, "تعذر تسجيل الخروج."));
    } finally {
      setBusy(false);
    }
  }

  async function saveExperiments(next: Experiment[], message: string) {
    try {
      await experimentRepository.save(next);
      setExperiments(next);
      setNotice(message);
      return true;
    } catch (error) {
      setNotice(getErrorMessage(error, "تعذر حفظ التجارب."));
      return false;
    }
  }

  function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      saveSchoolSettings(settings);
      setNotice("تم حفظ إعدادات المدرسة على هذا الجهاز.");
    } catch (error) {
      setNotice(getErrorMessage(error, "تعذر حفظ الإعدادات."));
    }
  }

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setAiDraft(null);
    try {
      const response = await fetch("/api/experiments/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: aiTopic, subject: aiSubject, grade: aiGrade }),
      });
      const result = await response.json() as { error?: string; experiment?: Experiment };
      if (!response.ok || !result.experiment) {
        throw new Error(result.error ?? "تعذر إنشاء التجربة.");
      }
      setAiDraft(experimentSchema.parse(result.experiment));
      setNotice("راجع المحتوى العلمي والسلامة قبل اعتماد التجربة.");
    } catch (error) {
      setNotice(getErrorMessage(error, "تعذر إنشاء التجربة."));
    } finally {
      setBusy(false);
    }
  }

  function addManualStep() {
    if (!manualDraft) return;
    const toolId = stepDraft.toolId || manualDraft.tools[0]?.id;
    if (!stepDraft.title.trim() || !stepDraft.instruction.trim() || !stepDraft.hint.trim() || !toolId) {
      setNotice("أكمل عنوان الخطوة وتعليماتها والتلميح واختر أداة.");
      return;
    }
    const materialId = stepDraft.materialId || undefined;
    const action = stepDraft.action;
    const visualEffect: Step["visualEffect"] =
      action === "heat" ? "heat" :
      action === "pour" || action === "apply-reagent" ? "pour" :
      action === "mix" ? "mix" :
      action === "measure" ? "measure" :
      action === "observe" || action === "adjust-lens" ? "observe" :
      "none";
    const step: Step = {
      id: `step-${crypto.randomUUID()}`,
      title: stepDraft.title.trim(),
      instruction: stepDraft.instruction.trim(),
      action,
      condition: {
        toolId,
        ...(materialId ? { materialId } : {}),
        action,
        ...(stepDraft.quantity && Number.isFinite(Number(stepDraft.quantity))
          ? { quantity: Number(stepDraft.quantity) }
          : {}),
      },
      hint: stepDraft.hint.trim(),
      visualEffect,
    };
    setManualDraft({ ...manualDraft, steps: [...manualDraft.steps, step] });
    setStepDraft({ title: "", instruction: "", hint: "", action: "add", toolId, materialId: "", quantity: "" });
  }

  function addCustomTool() {
    if (!manualDraft) return;
    if (!customToolNameAr.trim() || !customToolNameEn.trim()) {
      setNotice("أدخل اسم الأداة بالعربية والإنجليزية.");
      return;
    }
    const toolBase = {
      id: `custom-${crypto.randomUUID()}`,
      nameAr: customToolNameAr.trim(),
      nameEn: customToolNameEn.trim(),
      icon: "◈",
    };
    const tool: ToolRef = {
      ...toolBase,
      visualType: resolveToolVisualType(toolBase),
    };
    setManualDraft({ ...manualDraft, tools: [...manualDraft.tools, tool] });
    setCustomToolNameAr("");
    setCustomToolNameEn("");
    setNotice(`تمت إضافة الأداة بنمط عرض: ${tool.visualType}.`);
  }

  async function saveManualDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!manualDraft) return;
    const parsed = experimentSchema.safeParse({
      ...manualDraft,
      safetyNotes: manualDraft.safetyNotes.filter(Boolean),
      outcome: {
        ...manualDraft.outcome,
        conclusion: manualDraft.outcome.conclusion || manualDraft.objective,
      },
    });
    if (!parsed.success) {
      setNotice(`أكمل الحقول المطلوبة، وأضف خطوة واحدة على الأقل. ${parsed.error.issues[0]?.message ?? ""}`);
      return;
    }
    if (await saveExperiments([...experiments, parsed.data], "تم حفظ التجربة كمسودة. يمكنك إظهارها للطلاب من قائمة التجارب.")) {
      setManualDraft(null);
    }
  }

  function downloadBackup() {
    const blob = new Blob([JSON.stringify(experiments, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "virtual-lab-experiments.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importBackup(file?: File) {
    if (!file) return;
    setImportError("");
    try {
      const parsed = experimentSchema.array().safeParse(JSON.parse(await file.text()));
      if (!parsed.success) throw new Error("ملف النسخة الاحتياطية لا يطابق تنسيق التجارب.");
      await saveExperiments(parsed.data, "تم استيراد النسخة الاحتياطية بنجاح.");
    } catch (error) {
      setImportError(getErrorMessage(error, "تعذر قراءة ملف النسخة الاحتياطية."));
    }
  }

  if (authenticated === null) {
    return <p className="rounded-2xl bg-white p-6 text-slate-600">جارٍ التحقق من جلسة المعلم...</p>;
  }

  if (!authenticated) {
    return (
      <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-bold text-sky-700">منطقة المعلمين</p>
        <h1 className="mt-2 text-3xl font-extrabold">تسجيل الدخول</h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">أدخل كلمة مرور لوحة المعلم للمتابعة.</p>
        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <label className="block text-sm font-bold">
            كلمة المرور
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
            />
          </label>
          {loginError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loginError}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-slate-950 px-4 py-3 font-extrabold text-white disabled:opacity-60">
            {busy ? "جارٍ التحقق..." : "دخول لوحة المعلم"}
          </button>
        </form>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-3xl bg-slate-950 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-sky-300">إدارة المختبر</p>
          <h1 className="mt-1 text-2xl font-extrabold">لوحة المعلم</h1>
          <p className="mt-1 text-sm text-slate-300">إدارة التجارب وإعدادات المدرسة على هذا الجهاز.</p>
        </div>
        <button type="button" onClick={handleLogout} disabled={busy} className="rounded-xl border border-white/20 px-4 py-2 text-sm font-bold hover:bg-white/10">
          تسجيل الخروج
        </button>
      </header>

      {notice && <p role="status" className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950">{notice}</p>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
        <section className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <p className="text-sm font-bold text-sky-700">إنشاء تجربة بالذكاء الاصطناعي</p>
              <h2 className="mt-1 text-xl font-extrabold">صف التجربة التي تريد إعدادها</h2>
            </div>
            <form onSubmit={handleGenerate} className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-bold">
                المادة
                <select value={aiSubject} onChange={(event) => setAiSubject(event.target.value as Subject)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3">
                  {Object.entries(subjectLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              <label className="text-sm font-bold">
                الصف
                <input required value={aiGrade} onChange={(event) => setAiGrade(event.target.value)} placeholder="مثال: الصف الثاني المتوسط" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
              </label>
              <label className="text-sm font-bold md:col-span-2">
                موضوع التجربة
                <textarea required minLength={4} maxLength={500} value={aiTopic} onChange={(event) => setAiTopic(event.target.value)} placeholder="مثال: ملاحظة تأثير طول البندول على زمن الاهتزاز" rows={3} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
              </label>
              <button disabled={busy} className="rounded-xl bg-sky-600 px-4 py-3 font-extrabold text-white hover:bg-sky-700 disabled:opacity-60 md:col-span-2">
                {busy ? "جارٍ إعداد مسودة..." : "إنشاء مسودة للمراجعة"}
              </button>
            </form>
            {aiDraft && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-bold text-amber-800">مسودة — راجعها علمياً قبل النشر</p>
                <h3 className="mt-1 text-lg font-extrabold">{aiDraft.title}</h3>
                <p className="mt-2 text-sm leading-6">{aiDraft.objective}</p>
                <p className="mt-2 text-sm text-slate-700">{aiDraft.steps.length} خطوات · {aiDraft.tools.length} أدوات · {aiDraft.materials.length} مواد</p>
                <ul className="mt-3 list-inside list-disc space-y-1 text-sm">
                  {aiDraft.safetyNotes.map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}
                </ul>
                <button type="button" onClick={() => void saveExperiments([...experiments, aiDraft], "تم حفظ التجربة المولدة كمسودة؛ راجعها قبل إظهارها للطلاب.").then((saved) => { if (saved) setAiDraft(null); })} className="mt-4 rounded-xl bg-slate-950 px-4 py-2 font-bold text-white">
                  حفظ كمسودة
                </button>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-emerald-700">منشئ التجارب</p>
                <h2 className="mt-1 text-xl font-extrabold">إنشاء تجربة يدوياً</h2>
              </div>
              {!manualDraft && <button type="button" onClick={() => setManualDraft(makeExperimentDraft("chemistry"))} className="rounded-xl bg-emerald-600 px-4 py-3 font-extrabold text-white">بدء تجربة جديدة</button>}
            </div>
            {manualDraft && (
              <form onSubmit={saveManualDraft} className="mt-5 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-bold">المادة
                    <select value={manualDraft.subject} onChange={(event) => setManualDraft(makeExperimentDraft(event.target.value as Subject))} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3">
                      {Object.entries(subjectLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-bold">الصف
                    <input required value={manualDraft.grade} onChange={(event) => setManualDraft({ ...manualDraft, grade: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">عنوان التجربة
                    <input required value={manualDraft.title} onChange={(event) => setManualDraft({ ...manualDraft, title: event.target.value, titleEn: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">المدة بالدقائق
                    <input type="number" min="1" value={manualDraft.durationMinutes} onChange={(event) => setManualDraft({ ...manualDraft, durationMinutes: Number(event.target.value) })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold sm:col-span-2">الهدف العلمي
                    <textarea required value={manualDraft.objective} onChange={(event) => setManualDraft({ ...manualDraft, objective: event.target.value })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold sm:col-span-2">النظرية العلمية
                    <textarea required value={manualDraft.theory} onChange={(event) => setManualDraft({ ...manualDraft, theory: event.target.value })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold sm:col-span-2">الاستنتاج المتوقع
                    <textarea required value={manualDraft.outcome.conclusion} onChange={(event) => setManualDraft({ ...manualDraft, outcome: { ...manualDraft.outcome, conclusion: event.target.value } })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                </div>

                <fieldset className="rounded-2xl bg-slate-50 p-4">
                  <legend className="px-1 text-sm font-extrabold">الأدوات والمواد المتاحة</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {allTools.filter((tool) => seedExperiments.some((experiment) => experiment.subject === manualDraft.subject && experiment.tools.some((item) => item.id === tool.id))).map((tool) => (
                      <label key={tool.id} className="flex items-center gap-2 rounded-xl bg-white p-3 text-sm">
                        <input type="checkbox" checked={manualDraft.tools.some((item) => item.id === tool.id)} onChange={(event) => setManualDraft({ ...manualDraft, tools: event.target.checked ? [...manualDraft.tools, tool] : manualDraft.tools.filter((item) => item.id !== tool.id) })} />
                        <InstrumentIcon tool={tool} size={30} />
                        <span>{tool.nameAr}</span>
                      </label>
                    ))}
                    {materialsForSubject.map((material) => (
                      <label key={material.id} className="flex items-center gap-2 rounded-xl bg-white p-3 text-sm">
                        <input type="checkbox" checked={manualDraft.materials.some((item) => item.id === material.id)} onChange={(event) => setManualDraft({ ...manualDraft, materials: event.target.checked ? [...manualDraft.materials, material] : manualDraft.materials.filter((item) => item.id !== material.id) })} />
                        <MaterialIcon material={material} size={28} />
                        <span>{material.nameAr}</span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-2 border-t border-slate-200 pt-4 sm:grid-cols-2">
                    <label className="text-xs font-bold">أداة مخصصة بالعربية
                      <input value={customToolNameAr} onChange={(event) => setCustomToolNameAr(event.target.value)} placeholder="مثال: أنبوبة اختبار" className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2" />
                    </label>
                    <label className="text-xs font-bold">اسمها بالإنجليزية
                      <input value={customToolNameEn} onChange={(event) => setCustomToolNameEn(event.target.value)} placeholder="Example: Test tube" className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2" />
                    </label>
                    <button type="button" onClick={addCustomTool} className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-sm font-bold text-sky-900 sm:col-span-2">إضافة الأداة وتحديد شكلها تلقائياً</button>
                  </div>
                  {manualDraft.tools.filter((tool) => !allTools.some((knownTool) => knownTool.id === tool.id)).map((tool) => (
                    <div key={tool.id} className="mt-2 flex items-center justify-between rounded-xl bg-white p-2 text-sm">
                      <span className="flex items-center gap-2" title={`نمط الرسم: ${tool.visualType ?? "generic"}`}>
                        <InstrumentIcon tool={tool} size={30} />
                        {tool.nameAr} <span className="text-xs text-slate-500">({tool.visualType})</span>
                      </span>
                      <button type="button" onClick={() => setManualDraft({ ...manualDraft, tools: manualDraft.tools.filter((item) => item.id !== tool.id) })} className="text-xs font-bold text-rose-700">إزالة</button>
                    </div>
                  ))}
                </fieldset>

                <section className="rounded-2xl border border-slate-200 p-4">
                  <h3 className="font-extrabold">خطوات التجربة</h3>
                  <ol className="mt-3 space-y-2">
                    {manualDraft.steps.map((step, index) => (
                      <li key={step.id} className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                        <span><b>{index + 1}. {step.title}</b><br />{step.instruction}</span>
                        <button type="button" aria-label={`حذف الخطوة ${step.title}`} onClick={() => setManualDraft({ ...manualDraft, steps: manualDraft.steps.filter((item) => item.id !== step.id) })} className="text-rose-700">حذف</button>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-bold">عنوان الخطوة
                      <input value={stepDraft.title} onChange={(event) => setStepDraft({ ...stepDraft, title: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold">الإجراء
                      <select value={stepDraft.action} onChange={(event) => setStepDraft({ ...stepDraft, action: event.target.value as StepAction })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                        {Object.entries(actionLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-bold">الأداة المطلوبة
                      <select value={stepDraft.toolId} onChange={(event) => setStepDraft({ ...stepDraft, toolId: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                        <option value="">اختر أداة</option>
                        {toolsForSubject.map((tool) => <option key={tool.id} value={tool.id}>{tool.nameAr}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-bold">المادة (اختياري)
                      <select value={stepDraft.materialId} onChange={(event) => setStepDraft({ ...stepDraft, materialId: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                        <option value="">بدون مادة</option>
                        {materialsForSubject.filter((material) => manualDraft.materials.some((item) => item.id === material.id)).map((material) => <option key={material.id} value={material.id}>{material.nameAr}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-bold">الكمية (اختياري)
                      <input type="number" min="0" step="any" value={stepDraft.quantity} onChange={(event) => setStepDraft({ ...stepDraft, quantity: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold">التلميح
                      <input value={stepDraft.hint} onChange={(event) => setStepDraft({ ...stepDraft, hint: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold sm:col-span-2">تعليمات الطالب
                      <textarea value={stepDraft.instruction} onChange={(event) => setStepDraft({ ...stepDraft, instruction: event.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <button type="button" onClick={addManualStep} className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 font-bold text-emerald-900 sm:col-span-2">إضافة الخطوة</button>
                  </div>
                </section>

                <label className="block text-sm font-bold">تعليمات السلامة (سطر لكل تنبيه)
                  <textarea value={manualDraft.safetyNotes.join("\n")} onChange={(event) => setManualDraft({ ...manualDraft, safetyNotes: event.target.value.split("\n") })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 p-3" />
                </label>
                <div className="flex flex-wrap gap-3">
                  <button className="rounded-xl bg-emerald-600 px-5 py-3 font-extrabold text-white">حفظ كمسودة</button>
                  <button type="button" onClick={() => setManualDraft(null)} className="rounded-xl border border-slate-300 px-5 py-3 font-bold">إلغاء</button>
                </div>
              </form>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <form onSubmit={handleSaveSettings} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-violet-700">إعدادات المدرسة</p>
            <h2 className="mt-1 text-xl font-extrabold">بيانات التقارير</h2>
            <label className="mt-4 block text-sm font-bold">اسم المدرسة
              <input required maxLength={120} value={settings.schoolName} onChange={(event) => setSettings({ ...settings, schoolName: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
            </label>
            <label className="mt-3 block text-sm font-bold">اسم المعلم
              <input maxLength={120} value={settings.teacherName} onChange={(event) => setSettings({ ...settings, teacherName: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
            </label>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-violet-50 p-3 text-sm">
              <input
                type="checkbox"
                checked={settings.soundEnabledByDefault}
                onChange={(event) => setSettings({ ...settings, soundEnabledByDefault: event.target.checked })}
                className="mt-1 h-4 w-4 accent-violet-700"
              />
              <span>
                <span className="block font-bold">تفعيل أصوات المختبر افتراضياً</span>
                <span className="mt-1 block text-xs leading-5 text-slate-600">يستطيع الطالب كتم الصوت من زر السماعة في الشريط العلوي.</span>
              </span>
            </label>
            <button className="mt-4 w-full rounded-xl bg-violet-700 px-4 py-3 font-extrabold text-white">حفظ الإعدادات</button>
          </form>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-500">مكتبة التجارب</p>
                <h2 className="text-xl font-extrabold">{experiments.length} تجربة</h2>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">تخزين محلي</span>
            </div>
            <ul className="mt-4 max-h-[34rem] space-y-3 overflow-auto">
              {experiments.map((experiment) => (
                <li key={experiment.id} className="rounded-2xl border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold">{experiment.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{subjectLabels[experiment.subject]} · {experiment.grade}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${experiment.visible ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {experiment.visible ? "منشورة" : "مسودة"}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <button type="button" onClick={() => void saveExperiments(experiments.map((item) => item.id === experiment.id ? { ...item, visible: !item.visible } : item), experiment.visible ? "تم إخفاء التجربة عن الطلاب." : "تم إظهار التجربة للطلاب.")} className="rounded-lg border border-slate-300 px-2 py-1">{experiment.visible ? "إخفاء" : "نشر"}</button>
                    <button type="button" onClick={() => void saveExperiments([...experiments, { ...experiment, id: `copy-${crypto.randomUUID()}`, title: `${experiment.title} (نسخة)`, titleEn: `${experiment.titleEn} (Copy)`, visible: false }], "تم إنشاء نسخة كمسودة.")} className="rounded-lg border border-slate-300 px-2 py-1">نسخ</button>
                    <button type="button" onClick={() => {
                      if (window.confirm(`هل تريد حذف تجربة «${experiment.title}»؟`)) {
                        void saveExperiments(experiments.filter((item) => item.id !== experiment.id), "تم حذف التجربة.");
                      }
                    }} className="rounded-lg border border-rose-200 px-2 py-1 text-rose-700">حذف</button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={downloadBackup} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold">تصدير JSON</button>
              <label className="cursor-pointer rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-bold">
                استيراد JSON
                <input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void importBackup(event.target.files?.[0])} />
              </label>
            </div>
            {importError && <p role="alert" className="mt-3 text-sm text-rose-700">{importError}</p>}
            <p className="mt-3 text-xs leading-5 text-slate-500">التجارب والإعدادات محفوظة في متصفح هذا الجهاز فقط، وليست متزامنة بين أجهزة المدرسة.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
