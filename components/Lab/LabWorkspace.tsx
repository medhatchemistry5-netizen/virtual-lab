"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { Experiment, StepAction } from "@/types/experiment";
import { evaluateAction, type LabAction } from "@/engine/stepEngine";

interface Observation {
  text: string;
  time: string;
}

export function LabWorkspace({ experiment }: { experiment: Experiment }) {
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedToolId, setSelectedToolId] = useState(experiment.tools[0]?.id ?? "");
  const [selectedMaterialId, setSelectedMaterialId] = useState(experiment.materials[0]?.id);
  const [quantity, setQuantity] = useState("25");
  const [feedback, setFeedback] = useState("اختر الأداة والمادة المطلوبة، ثم نفّذ الإجراء.");
  const [feedbackType, setFeedbackType] = useState<"neutral" | "success" | "error">("neutral");
  const [observations, setObservations] = useState<Observation[]>([]);
  const [handState, setHandState] = useState<"waiting" | "arriving" | "holding" | "pouring" | "placing">("waiting");

  const currentStep = experiment.steps[currentIndex];
  const progress = experiment.steps.length
    ? Math.round((completedIds.length / experiment.steps.length) * 100)
    : 0;

  const liquidColor = useMemo(() => {
    if (completedIds.length >= experiment.steps.length) return experiment.outcome.finalColor;
    const selectedMaterial = experiment.materials.find((material) => material.id === selectedMaterialId);
    return selectedMaterial?.color ?? "#dbeafe";
  }, [completedIds.length, experiment, selectedMaterialId]);

  function executeAction(action: StepAction) {
    if (!currentStep) return;

    const parsedQuantity = Number(quantity);
    const actionPayload: LabAction = {
      toolId: selectedToolId,
      materialId: selectedMaterialId,
      action,
      quantity: Number.isFinite(parsedQuantity) ? parsedQuantity : undefined,
    };
    const result = evaluateAction(currentStep, actionPayload);

    if (result.correct) {
      const now = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
      setCompletedIds((ids) => [...ids, currentStep.id]);
      setObservations((items) => [
        ...items,
        { text: `تمت خطوة "${currentStep.title}" بنجاح.`, time: now },
        ...(result.visualEffect === "bubble"
          ? [{ text: experiment.outcome.observations[0] ?? "بدأت ظاهرة بصرية ملحوظة.", time: now }]
          : []),
      ]);
      setFeedback(result.message);
      setFeedbackType("success");
      setHandState(result.visualEffect === "pour" ? "pouring" : "placing");
      window.setTimeout(() => setHandState("waiting"), 1200);
      setCurrentIndex((index) => Math.min(index + 1, experiment.steps.length - 1));
    } else {
      setFeedback(result.safetyWarning ? `${result.safetyWarning} ${result.message}` : result.message);
      setFeedbackType("error");
      setHandState("arriving");
      window.setTimeout(() => setHandState("waiting"), 900);
    }
  }

  function undo() {
    if (!completedIds.length) return;
    const removedId = completedIds[completedIds.length - 1];
    setCompletedIds((ids) => ids.filter((id) => id !== removedId));
    const removedIndex = experiment.steps.findIndex((step) => step.id === removedId);
    if (removedIndex >= 0) setCurrentIndex(removedIndex);
    setFeedback("تم التراجع عن آخر خطوة.");
    setFeedbackType("neutral");
  }

  function reset() {
    setCompletedIds([]);
    setCurrentIndex(0);
    setObservations([]);
    setFeedback("تمت إعادة التجربة إلى البداية.");
    setFeedbackType("neutral");
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[290px_minmax(0,1fr)_280px]">
      <aside className="space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-extrabold text-sky-600">الهدف العلمي</p>
          <h1 className="mt-2 text-xl font-extrabold text-slate-950">{experiment.title}</h1>
          <p className="mt-3 text-sm leading-7 text-slate-600">{experiment.objective}</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <motion.div className="h-full rounded-full bg-emerald-500" animate={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-left text-xs font-bold text-slate-500">{progress}% مكتمل</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-extrabold">تعليمات السلامة</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {experiment.safetyNotes.map((note) => (
              <li key={note} className="flex gap-2"><span className="text-amber-500">⚠</span>{note}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-extrabold">خطوات العمل</h2>
          <ol className="space-y-2">
            {experiment.steps.map((step, index) => {
              const completed = completedIds.includes(step.id);
              const active = index === currentIndex && !completed;
              return (
                <li
                  key={step.id}
                  className={`rounded-xl border p-3 text-sm transition ${
                    completed
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : active
                        ? "border-sky-300 bg-sky-50 text-sky-900 ring-2 ring-sky-100"
                        : "border-slate-200 text-slate-500"
                  }`}
                >
                  <span className="ml-2 font-extrabold">{completed ? "✓" : index + 1}</span>
                  {step.title}
                </li>
              );
            })}
          </ol>
        </div>
      </aside>

      <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 px-5 py-3">
          <h2 className="font-extrabold text-white">طاولة المختبر</h2>
          <div className="flex gap-2">
            <button type="button" onClick={undo} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700">تراجع</button>
            <button type="button" onClick={() => setFeedback(currentStep?.hint ?? "لا توجد تلميحات.")} className="rounded-lg bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/30">تلميح</button>
            <button type="button" onClick={reset} className="rounded-lg bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30">إعادة</button>
          </div>
        </div>

        <div className="relative min-h-[560px] overflow-hidden bg-gradient-to-b from-sky-950 via-slate-900 to-slate-800">
          <div className="absolute left-4 right-4 top-4 flex flex-wrap gap-2">
            {experiment.tools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => { setSelectedToolId(tool.id); setHandState("arriving"); window.setTimeout(() => setHandState("holding"), 500); }}
                className={`rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                  selectedToolId === tool.id ? "border-sky-400 bg-sky-400/20 text-sky-100" : "border-slate-600 bg-slate-800 text-slate-300"
                }`}
              >
                <span className="ml-1">{tool.icon}</span>{tool.nameAr}
              </button>
            ))}
          </div>

          <div className="absolute left-1/2 top-28 flex -translate-x-1/2 flex-col items-center">
            <div className="relative h-44 w-32 overflow-hidden rounded-b-[48px] border-x-4 border-b-4 border-white/70 bg-white/10 shadow-[0_20px_40px_rgba(0,0,0,.35)]">
              <motion.div
                className="absolute bottom-0 left-0 right-0"
                animate={{ height: `${20 + completedIds.length * 16}%`, backgroundColor: liquidColor }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
              />
              {experiment.outcome.bubbles && completedIds.length > 1 && (
                <div className="absolute inset-x-4 bottom-3">
                  {[16, 26, 38, 50].map((left, index) => (
                    <motion.span
                      key={left}
                      className="absolute h-3 w-3 rounded-full border border-white/80 bg-white/30"
                      style={{ left: `${left}%` }}
                      animate={{ y: [0, -100], opacity: [0.9, 0] }}
                      transition={{ duration: 1.4 + index * 0.15, repeat: Infinity, delay: index * 0.25 }}
                    />
                  ))}
                </div>
              )}
              {[25, 50, 75].map((mark) => (
                <span key={mark} className="absolute right-2 w-5 border-t border-white/50" style={{ bottom: `${mark}%` }} />
              ))}
            </div>
            <div className="mt-2 rounded-lg bg-black/30 px-4 py-2 font-mono text-sm text-emerald-300">
              pH {experiment.outcome.meterReadings.pH?.toFixed(1) ?? "--"} • {experiment.outcome.temperature}°C
            </div>
          </div>

          <motion.div
            className="absolute bottom-6 right-12 text-7xl drop-shadow-2xl"
            animate={
              handState === "arriving"
                ? { x: -70, y: -110, rotate: -12 }
                : handState === "holding"
                  ? { x: -45, y: -130, rotate: -8 }
                  : handState === "pouring"
                    ? { x: -90, y: -120, rotate: -38 }
                    : handState === "placing"
                      ? { x: -60, y: -80, rotate: 8 }
                      : { x: 0, y: 0, rotate: 0 }
            }
            transition={{ type: "spring", stiffness: 90, damping: 14 }}
            aria-label="يد افتراضية"
          >
            ✋
          </motion.div>

          <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-slate-700 bg-slate-950/95 p-4">
            {currentStep ? (
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_100px_auto] md:items-end">
                <div>
                  <p className="text-xs font-bold text-sky-400">الخطوة الحالية</p>
                  <p className="mt-1 text-sm font-bold text-white">{currentStep.instruction}</p>
                </div>
                <label className="text-xs font-bold text-slate-300">
                  المادة
                  <select
                    value={selectedMaterialId ?? ""}
                    onChange={(event) => setSelectedMaterialId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white"
                  >
                    {experiment.materials.map((material) => (
                      <option key={material.id} value={material.id}>{material.nameAr}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-300">
                  الكمية
                  <input
                    type="number"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => executeAction(currentStep.condition.action)}
                  className="h-10 rounded-xl bg-sky-600 px-5 text-sm font-extrabold text-white hover:bg-sky-500"
                >
                  نفّذ الإجراء
                </button>
              </div>
            ) : (
              <div className="text-center text-emerald-300">اكتملت التجربة بنجاح.</div>
            )}
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-extrabold">النتيجة الراجعة</h2>
          <AnimatePresence mode="wait">
            <motion.p
              key={feedback}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-3 rounded-xl p-3 text-sm leading-6 ${
                feedbackType === "success"
                  ? "bg-emerald-50 text-emerald-800"
                  : feedbackType === "error"
                    ? "bg-rose-50 text-rose-800"
                    : "bg-slate-50 text-slate-600"
              }`}
            >
              {feedback}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-extrabold">سجل المشاهدات</h2>
          <ol className="mt-3 max-h-72 space-y-2 overflow-auto text-sm text-slate-600">
            {observations.length ? observations.map((item, index) => (
              <li key={`${item.time}-${index}`} className="rounded-xl border border-slate-100 p-3">
                <span className="ml-2 text-xs text-slate-400">{item.time}</span>{item.text}
              </li>
            )) : <li className="rounded-xl bg-slate-50 p-3">لا توجد مشاهدات بعد.</li>}
          </ol>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-extrabold">النتيجة والاستنتاج</h2>
          {completedIds.length === experiment.steps.length ? (
            <>
              <p className="mt-3 text-sm leading-7 text-slate-600">{experiment.outcome.conclusion}</p>
              <Link href={`/report/${experiment.id}`} className="mt-4 block rounded-xl bg-sky-600 px-4 py-3 text-center text-sm font-extrabold text-white">
                إنشاء التقرير
              </Link>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">ستظهر النتيجة بعد إكمال الخطوات.</p>
          )}
        </div>
      </aside>
    </section>
  );
}
