"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  type DragEndEvent,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import type { Experiment, StepAction } from "@/types/experiment";
import { evaluateAction, type LabAction } from "@/engine/stepEngine";
import { evaluateReaction } from "@/engine/interactionEngine";
import { ChemistryEffectsCanvas } from "@/components/Lab/ChemistryEffectsCanvas";
import { DraggableShelfItem } from "@/components/Lab/DraggableShelfItem";
import { parseLabSession, readLabSessionSnapshot, updateLabSession } from "@/lib/storage/labSessionRepository";
import { subscribeToBrowserSnapshot } from "@/lib/storage/browserStore";
import type { LabSession, TimedObservation } from "@/types/labSession";

function LabWorkbenchDropZone({ children }: { children: ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id: "lab-workbench" });
  return (
    <div
      ref={setNodeRef}
      className={`relative min-h-[560px] overflow-hidden bg-gradient-to-b from-sky-950 via-slate-900 to-slate-800 transition-shadow ${
        isOver ? "ring-4 ring-inset ring-sky-400/70" : ""
      }`}
    >
      {children}
    </div>
  );
}

export function LabWorkspace({ experiment }: { experiment: Experiment }) {
  const sessionSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(
      `virtual-lab.session.${experiment.id}`,
      callback,
    ),
    () => readLabSessionSnapshot(experiment.id),
    () => "",
  );
  const labSession = parseLabSession(sessionSnapshot);
  const completedIds = labSession?.completedStepIds ?? [];
  const observations = labSession?.observations ?? [];
  const currentIndex = completedIds.length;
  const [toolSelectionByStep, setToolSelectionByStep] = useState<Record<string, string>>({});
  const [materialSelectionByStep, setMaterialSelectionByStep] = useState<Record<string, string>>({});
  const [quantityByStep, setQuantityByStep] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState("اختر الأداة والمادة المطلوبة، ثم نفّذ الإجراء.");
  const [feedbackType, setFeedbackType] = useState<"neutral" | "success" | "error">("neutral");
  const [handState, setHandState] = useState<"waiting" | "arriving" | "holding" | "pouring" | "placing">("waiting");
  const [appliedActions, setAppliedActions] = useState<Array<{ stepId: string; action: LabAction }>>([]);
  const [isHeating, setIsHeating] = useState(false);
  const [reactionFlash, setReactionFlash] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const currentStep = experiment.steps[currentIndex];
  const selectedToolId = currentStep
    ? toolSelectionByStep[currentStep.id] ?? currentStep.condition.toolId
    : "";
  const selectedMaterialId = currentStep
    ? materialSelectionByStep[currentStep.id] ??
      currentStep.condition.materialId ??
      experiment.materials[0]?.id
    : undefined;
  const quantity = currentStep
    ? quantityByStep[currentStep.id] ?? String(currentStep.condition.quantity ?? 25)
    : "25";
  const progress = experiment.steps.length
    ? Math.round((completedIds.length / experiment.steps.length) * 100)
    : 0;

  const appliedLabActions = useMemo(
    () => appliedActions.map((entry) => entry.action),
    [appliedActions],
  );
  const appliedMaterialIds = useMemo(
    () => new Set(appliedLabActions.map((action) => action.materialId).filter(Boolean)),
    [appliedLabActions],
  );
  const reaction = useMemo(() => evaluateReaction(appliedLabActions), [appliedLabActions]);
  const chemistryReaction = experiment.subject === "chemistry" && appliedMaterialIds.size >= 2
    ? reaction
    : undefined;
  const lastLiquidMaterial = [...appliedLabActions]
    .reverse()
    .map((action) => experiment.materials.find((material) => material.id === action.materialId))
    .find((material) => material && (material.quantityUnit === "ml" || material.quantityUnit === "drops"));
  const liquidColor = chemistryReaction && !chemistryReaction.observation.startsWith("لا يحدث")
    ? chemistryReaction.resultColor
    : lastLiquidMaterial?.color ?? "#dbeafe";
  const liquidVolume = appliedLabActions.reduce((total, action) => {
    const material = experiment.materials.find((item) => item.id === action.materialId);
    if (!material || action.quantity === undefined) return total;
    if (material.quantityUnit === "ml") return total + action.quantity;
    if (material.quantityUnit === "drops") return total + action.quantity * 0.05;
    return total;
  }, 0);
  const fillLevel = Math.min(78, (liquidVolume / 250) * 78);
  const temperature = Math.round(
    (experiment.subject === "chemistry" ? 25 : experiment.outcome.temperature) +
      (chemistryReaction?.temperatureChange ?? 0) +
      (isHeating ? 18 : 0),
  );
  const pHValue = chemistryReaction?.resultColor === experiment.outcome.finalColor
    ? experiment.outcome.meterReadings.pH?.toFixed(1)
    : undefined;
  const hasBunsenBurner = experiment.tools.some((tool) => tool.id === "bunsen-burner");
  const meterDisplay = experiment.subject === "chemistry"
    ? `pH ${pHValue ?? "--"} • ${temperature}°C`
    : experiment.subject === "physics"
      ? `V ${experiment.outcome.meterReadings.voltage ?? "--"}V • I ${experiment.outcome.meterReadings.current ?? "--"}A`
      : `تكبير ×${experiment.outcome.meterReadings.magnification ?? "--"} • وضوح ${experiment.outcome.meterReadings.focus ?? "--"}%`;

  function chooseTool(toolId: string) {
    if (!currentStep) return;
    setToolSelectionByStep((choices) => ({ ...choices, [currentStep.id]: toolId }));
  }

  function chooseMaterial(materialId: string) {
    if (!currentStep) return;
    setMaterialSelectionByStep((choices) => ({ ...choices, [currentStep.id]: materialId }));
  }

  function changeQuantity(value: string) {
    if (!currentStep) return;
    setQuantityByStep((values) => ({ ...values, [currentStep.id]: value }));
  }

  function buildSession(previous?: LabSession, updatedAt = new Date().toISOString()): LabSession {
    return {
      experimentId: experiment.id,
      studentOrGroupName: previous?.studentOrGroupName ?? "",
      groupMembers: previous?.groupMembers ?? [],
      grade: previous?.grade ?? experiment.grade,
      startedAt: previous?.startedAt ?? updatedAt,
      updatedAt,
      completedStepIds: previous?.completedStepIds ?? [],
      observations: previous?.observations ?? [],
    };
  }

  function updateParticipants(studentOrGroupName: string, groupMembers: string[]) {
    const updatedAt = new Date().toISOString();
    updateLabSession(experiment.id, (previous) => ({
      ...buildSession(previous, updatedAt),
      studentOrGroupName,
      groupMembers,
      updatedAt,
    }));
  }

  function handleDragEnd(event: DragEndEvent) {
    if (event.over?.id !== "lab-workbench") return;
    const kind = event.active.data.current?.kind;
    if (kind === "tool") {
      chooseTool(String(event.active.id));
      setHandState("holding");
    } else if (kind === "material") {
      chooseMaterial(String(event.active.id));
      setHandState("pouring");
    }
    window.setTimeout(() => setHandState("waiting"), 1100);
  }

  function executeAction(action: StepAction) {
    if (!currentStep) return;
    if (!labSession?.studentOrGroupName.trim()) {
      setFeedback("أدخل اسم الطالب أو المجموعة قبل بدء التجربة.");
      setFeedbackType("error");
      return;
    }

    const parsedQuantity = Number(quantity);
    const actionPayload: LabAction = {
      toolId: selectedToolId,
      materialId: currentStep.condition.materialId ? selectedMaterialId : undefined,
      action,
      quantity: Number.isFinite(parsedQuantity) ? parsedQuantity : undefined,
    };
    const result = evaluateAction(currentStep, actionPayload);

    if (result.correct) {
      const now = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
      const nextAppliedActions = [...appliedActions, { stepId: currentStep.id, action: actionPayload }];
      setAppliedActions(nextAppliedActions);
      const nextReaction = evaluateReaction(nextAppliedActions.map((entry) => entry.action));
      const uniqueMaterials = new Set(
        nextAppliedActions.map((entry) => entry.action.materialId).filter(Boolean),
      );
      const previousMaterials = new Set(
        appliedActions.map((entry) => entry.action.materialId).filter(Boolean),
      );
      const introducesNewMaterial =
        actionPayload.materialId !== undefined &&
        !previousMaterials.has(actionPayload.materialId);
      const attemptedMixture =
        experiment.subject === "chemistry" &&
        introducesNewMaterial &&
        uniqueMaterials.size >= 2;
      const hasChemicalReaction =
        attemptedMixture &&
        !nextReaction.observation.startsWith("لا يحدث");
      const newObservations: TimedObservation[] = [
        { text: `تمت خطوة "${currentStep.title}" بنجاح.`, time: now, stepId: currentStep.id },
        ...(attemptedMixture
          ? [{ text: nextReaction.observation, time: now, stepId: currentStep.id }]
          : []),
      ];
      const updatedAt = new Date().toISOString();
      updateLabSession(experiment.id, (previous) => {
        const session = buildSession(previous, updatedAt);
        return {
          ...session,
          updatedAt,
          completedStepIds: [...session.completedStepIds, currentStep.id],
          observations: [...session.observations, ...newObservations],
        };
      });
      setFeedback(
        attemptedMixture
          ? nextReaction.observation
          : result.message,
      );
      setFeedbackType(attemptedMixture && !hasChemicalReaction ? "neutral" : "success");
      setHandState(result.visualEffect === "pour" ? "pouring" : "placing");
      if (hasChemicalReaction) {
        setReactionFlash(true);
        window.setTimeout(() => setReactionFlash(false), 450);
      }
      if (nextReaction.gasType === "hydrogen") setIsHeating(false);
      if (action === "heat") setIsHeating(true);
      window.setTimeout(() => setHandState("waiting"), 1200);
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
    const removedIndex = experiment.steps.findIndex((step) => step.id === removedId);
    setAppliedActions((actions) => actions.filter((entry) => entry.stepId !== removedId));
    const updatedAt = new Date().toISOString();
    updateLabSession(experiment.id, (previous) => {
      const session = buildSession(previous, updatedAt);
      return {
        ...session,
        updatedAt,
        completedStepIds: session.completedStepIds.filter((id) => id !== removedId),
        observations: session.observations.filter((item) => item.stepId !== removedId),
      };
    });
    if (experiment.steps[removedIndex]?.action === "heat") setIsHeating(false);
    setFeedback("تم التراجع عن آخر خطوة.");
    setFeedbackType("neutral");
  }

  function reset() {
    setAppliedActions([]);
    setToolSelectionByStep({});
    setMaterialSelectionByStep({});
    setQuantityByStep({});
    const updatedAt = new Date().toISOString();
    updateLabSession(experiment.id, (previous) => ({
      ...buildSession(previous, updatedAt),
      startedAt: updatedAt,
      updatedAt,
      completedStepIds: [],
      observations: [],
    }));
    setIsHeating(false);
    setReactionFlash(false);
    setFeedback("تمت إعادة التجربة إلى البداية.");
    setFeedbackType("neutral");
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[290px_minmax(0,1fr)_280px]">
      <aside className="space-y-4">
        <div className="rounded-3xl border border-sky-200 bg-sky-50 p-5 shadow-sm">
          <h2 className="font-extrabold text-slate-950">بيانات الطالب أو المجموعة</h2>
          <label className="mt-3 block text-xs font-bold text-slate-600">
            اسم الطالب أو المجموعة <span className="text-rose-600">*</span>
            <input
              value={labSession?.studentOrGroupName ?? ""}
              maxLength={120}
              onChange={(event) => updateParticipants(event.target.value, labSession?.groupMembers ?? [])}
              placeholder="مثال: أحمد محمد أو فريق الابتكار"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
            />
          </label>
          <label className="mt-3 block text-xs font-bold text-slate-600">
            أسماء أعضاء المجموعة (اختياري)
            <input
              value={labSession?.groupMembers.join("، ") ?? ""}
              maxLength={500}
              onChange={(event) => updateParticipants(
                labSession?.studentOrGroupName ?? "",
                event.target.value.split(/[،,]/).map((name) => name.trim()).filter(Boolean),
              )}
              placeholder="افصل الأسماء بفواصل"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
            />
          </label>
        </div>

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
            {hasBunsenBurner && (
              <button
                type="button"
                onClick={() => setIsHeating((heating) => !heating)}
                disabled={chemistryReaction?.gasType === "hydrogen"}
                className="rounded-lg bg-orange-500/20 px-3 py-2 text-xs font-bold text-orange-200 hover:bg-orange-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={isHeating ? "إيقاف مصدر الحرارة الافتراضي" : "تشغيل مصدر الحرارة الافتراضي"}
                title={chemistryReaction?.gasType === "hydrogen" ? "لا يمكن التسخين مع تكون غاز الهيدروجين" : "مصدر حرارة افتراضي لأغراض المحاكاة"}
              >
                {isHeating ? "♨️ إيقاف الحرارة" : "🔥 تسخين افتراضي"}
              </button>
            )}
            <button type="button" onClick={undo} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700">تراجع</button>
            <button type="button" onClick={() => setFeedback(currentStep?.hint ?? "لا توجد تلميحات.")} className="rounded-lg bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/30">تلميح</button>
            <button type="button" onClick={reset} className="rounded-lg bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30">إعادة</button>
          </div>
        </div>

        <DndContext id="lab-workspace-dnd" sensors={sensors} onDragEnd={handleDragEnd}>
          <LabWorkbenchDropZone>
          {experiment.subject === "chemistry" && (
            <ChemistryEffectsCanvas
              bubbles={Boolean(chemistryReaction?.bubbles)}
              steam={isHeating}
              intensity={chemistryReaction?.temperatureChange ?? (isHeating ? 20 : 0)}
            />
          )}

          <div className="absolute left-4 right-4 top-4 flex flex-wrap gap-2">
            {experiment.tools.map((tool) => (
              <DraggableShelfItem
                key={tool.id}
                id={tool.id}
                kind="tool"
                selected={selectedToolId === tool.id}
                onClick={() => { chooseTool(tool.id); setHandState("arriving"); window.setTimeout(() => setHandState("holding"), 500); }}
              >
                <span className="ml-1">{tool.icon}</span>{tool.nameAr}
              </DraggableShelfItem>
            ))}
          </div>

          {experiment.materials.length > 0 && (
            <div className="absolute left-4 right-4 top-[58px] flex flex-wrap gap-2">
              {experiment.materials.map((material) => (
                <DraggableShelfItem
                  key={material.id}
                  id={material.id}
                  kind="material"
                  selected={selectedMaterialId === material.id}
                  onClick={() => chooseMaterial(material.id)}
                >
                  <span className="ml-1">{material.icon}</span>{material.nameAr}
                </DraggableShelfItem>
              ))}
            </div>
          )}

          <p className="absolute left-4 top-[104px] text-[10px] text-slate-400">
            اسحب الأداة أو المادة إلى الطاولة، أو اخترها بالنقر.
          </p>

          <div className="absolute left-1/2 top-40 flex -translate-x-1/2 flex-col items-center">
            <div
              className="relative z-10 h-44 w-32 overflow-hidden rounded-b-[48px] border-x-4 border-b-4 border-white/70 bg-white/10 shadow-[0_20px_40px_rgba(0,0,0,.35)]"
            >
              <motion.div
                className="absolute bottom-0 left-0 right-0"
                animate={{ height: `${fillLevel}%`, backgroundColor: liquidColor }}
                transition={{ duration: 1.5, ease: "easeInOut" }}
              />
              {[25, 50, 75].map((mark) => (
                <span key={mark} className="absolute right-2 w-5 border-t border-white/50" style={{ bottom: `${mark}%` }} />
              ))}
            </div>
            {experiment.subject === "chemistry" && (
              <div className="relative flex h-12 w-28 justify-center">
                {isHeating && (
                  <motion.div
                    className="absolute -top-2 text-3xl"
                    animate={{ scaleY: [0.85, 1.15, 0.9], scaleX: [0.92, 1.08, 0.95], opacity: [0.85, 1, 0.9] }}
                    transition={{ duration: 0.45, repeat: Infinity, ease: "easeInOut" }}
                  >
                    🔥
                  </motion.div>
                )}
                <div className="absolute bottom-3 h-2 w-24 rounded-full bg-slate-400 shadow-lg" />
                <div className="absolute bottom-3 h-8 w-1 bg-slate-400" />
              </div>
            )}
            <div className="z-10 mt-2 rounded-lg bg-black/50 px-4 py-2 font-mono text-sm text-emerald-300">{meterDisplay}</div>
          </div>

          {reactionFlash && (
            <motion.div
              className="pointer-events-none absolute inset-0 z-20 bg-sky-100/20"
              initial={{ opacity: 0.8 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              aria-hidden="true"
            />
          )}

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
                {currentStep.condition.materialId && (
                  <label className="text-xs font-bold text-slate-300">
                    المادة
                    <select
                      value={selectedMaterialId ?? ""}
                      onChange={(event) => chooseMaterial(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white"
                    >
                      {experiment.materials.map((material) => (
                        <option key={material.id} value={material.id}>{material.nameAr}</option>
                      ))}
                    </select>
                  </label>
                )}
                {currentStep.condition.quantity !== undefined && (
                  <label className="text-xs font-bold text-slate-300">
                    الكمية {experiment.materials.find((material) => material.id === currentStep.condition.materialId)?.quantityUnit ?? ""}
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={quantity}
                      onChange={(event) => changeQuantity(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white"
                    />
                  </label>
                )}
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
        </LabWorkbenchDropZone>
        </DndContext>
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
