"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  type DragEndEvent,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import Link from "next/link";
import type { Experiment, StepAction } from "@/types/experiment";
import { evaluateAction, type LabAction } from "@/engine/stepEngine";
import { evaluateReaction } from "@/engine/interactionEngine";
import { ChemistryEffectsCanvas } from "@/components/Lab/ChemistryEffectsCanvas";
import { ExperimentApparatus } from "@/components/Lab/ExperimentApparatus";
import { DraggableShelfItem } from "@/components/Lab/DraggableShelfItem";
import { InstrumentIcon, MaterialIcon } from "@/components/Instruments/InstrumentIcon";
import { VirtualHand } from "@/components/Lab/VirtualHand";
import { playLabSound, readSoundPreferenceSnapshot, resolveSoundEnabled, SOUND_PREFERENCE_KEY } from "@/lib/audio/soundEngine";
import { parseLabSession, readLabSessionSnapshot, updateLabSession } from "@/lib/storage/labSessionRepository";
import { subscribeToBrowserSnapshot } from "@/lib/storage/browserStore";
import { parseSchoolSettings, readSchoolSettingsSnapshot, SCHOOL_SETTINGS_KEY } from "@/lib/storage/schoolSettingsRepository";
import type { LabSession, TimedObservation } from "@/types/labSession";
import { localizedExperiment } from "@/lib/i18n";
import { useLanguage } from "@/components/UI/LanguageProvider";

function LabWorkbenchDropZone({ children }: { children: ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id: "lab-workbench" });
  const contentRef = useRef<HTMLDivElement>(null);

  function tiltStage(event: ReactPointerEvent<HTMLDivElement>) {
    if (!contentRef.current) return;
    if (event.pointerType === "touch" && event.type === "pointermove") return;
    if (event.pointerType !== "mouse" && event.pointerType !== "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
    const tiltStrength = event.pointerType === "touch" ? 0.45 : 1.4;
    contentRef.current.style.setProperty("--lab-tilt-x", `${-vertical * tiltStrength}deg`);
    contentRef.current.style.setProperty("--lab-tilt-y", `${horizontal * tiltStrength}deg`);
  }

  function resetStageTilt() {
    contentRef.current?.style.setProperty("--lab-tilt-x", "0deg");
    contentRef.current?.style.setProperty("--lab-tilt-y", "0deg");
  }

  return (
    <div
      ref={setNodeRef}
      className={`lab-workbench-stage relative min-h-[560px] overflow-hidden bg-gradient-to-b from-sky-950 via-slate-900 to-slate-800 transition-shadow ${
        isOver ? "ring-4 ring-inset ring-sky-400/70" : ""
      }`}
      onPointerMove={tiltStage}
      onPointerDown={tiltStage}
      onPointerUp={resetStageTilt}
      onPointerCancel={resetStageTilt}
      onPointerLeave={resetStageTilt}
    >
      <div className="lab-bench-surface" aria-hidden="true" />
      <div className="lab-bench-light" aria-hidden="true" />
      <div ref={contentRef} className="lab-stage-content">
        {children}
      </div>
    </div>
  );
}

export function LabWorkspace({ experiment }: { experiment: Experiment }) {
  const { language, t } = useLanguage();
  const displayExperiment = useMemo(() => localizedExperiment(experiment, language), [experiment, language]);
  const sessionSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(
      `virtual-lab.session.${experiment.id}`,
      callback,
    ),
    () => readLabSessionSnapshot(experiment.id),
    () => "",
  );
  const soundPreferenceSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(SOUND_PREFERENCE_KEY, callback),
    readSoundPreferenceSnapshot,
    () => "",
  );
  const schoolSettingsSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(SCHOOL_SETTINGS_KEY, callback),
    readSchoolSettingsSnapshot,
    () => "",
  );
  const soundEnabled = resolveSoundEnabled(
    soundPreferenceSnapshot,
    parseSchoolSettings(schoolSettingsSnapshot).soundEnabledByDefault,
  );
  const labSession = parseLabSession(sessionSnapshot);
  const completedIds = labSession?.completedStepIds ?? [];
  const observations = labSession?.observations ?? [];
  const currentIndex = completedIds.length;
  const [toolSelectionByStep, setToolSelectionByStep] = useState<Record<string, string>>({});
  const [materialSelectionByStep, setMaterialSelectionByStep] = useState<Record<string, string>>({});
  const [quantityByStep, setQuantityByStep] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState(t("lab.defaultFeedback"));
  const [feedbackLanguage, setFeedbackLanguage] = useState(language);
  const [feedbackType, setFeedbackType] = useState<"neutral" | "success" | "error">("neutral");
  const [handState, setHandState] = useState<"waiting" | "arriving" | "holding" | "pouring" | "placing">("waiting");
  const [appliedActions, setAppliedActions] = useState<Array<{ stepId: string; action: LabAction }>>([]);
  const [isHeating, setIsHeating] = useState(false);
  const [reactionFlash, setReactionFlash] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const currentStep = displayExperiment.steps[currentIndex];
  const selectedToolId = currentStep
    ? toolSelectionByStep[currentStep.id] ?? currentStep.condition.toolId
    : "";
  const selectedMaterialId = currentStep
    ? materialSelectionByStep[currentStep.id] ??
      currentStep.condition.materialId ??
      displayExperiment.materials[0]?.id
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
  const reaction = useMemo(() => evaluateReaction(appliedLabActions, language), [appliedLabActions, language]);
  const chemistryReaction = experiment.subject === "chemistry" && appliedMaterialIds.size >= 2
    ? reaction
    : undefined;
  const lastLiquidMaterial = [...appliedLabActions]
    .reverse()
    .map((action) => experiment.materials.find((material) => material.id === action.materialId))
    .find((material) => material && (material.quantityUnit === "ml" || material.quantityUnit === "drops"));
  const liquidColor = chemistryReaction?.hasReaction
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
  const hasHeatSource = experiment.tools.some((tool) => tool.id === "bunsen-burner" || tool.id === "solar-lamp");
  const meterDisplay = experiment.subject === "chemistry"
    ? `pH ${pHValue ?? "--"} • ${temperature}°C`
    : experiment.subject === "physics"
      ? `V ${experiment.outcome.meterReadings.voltage ?? "--"}V • I ${experiment.outcome.meterReadings.current ?? "--"}A`
    : experiment.subject === "biology"
      ? `×${experiment.outcome.meterReadings.magnification ?? "--"} • ${experiment.outcome.meterReadings.focus ?? "--"}% ${t("lab.focus")}`
      : experiment.id === "air-pressure-temperature"
        ? `P ${isHeating ? 104 : 101} kPa • T ${isHeating ? 35 : 24}°C`
        : `H₂O ${liquidVolume.toFixed(0)} ml • ${temperature}°C`;

  const visibleFeedback = feedbackLanguage === language ? feedback : t("lab.defaultFeedback");

  function updateFeedback(message: string) {
    setFeedback(message);
    setFeedbackLanguage(language);
  }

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
      updateFeedback(t("lab.startPrompt"));
      setFeedbackType("error");
      playLabSound("error", soundEnabled);
      return;
    }

    const parsedQuantity = Number(quantity);
    const actionPayload: LabAction = {
      toolId: selectedToolId,
      materialId: currentStep.condition.materialId ? selectedMaterialId : undefined,
      action,
      quantity: Number.isFinite(parsedQuantity) ? parsedQuantity : undefined,
    };
    const result = evaluateAction(currentStep, actionPayload, language);

    if (result.correct) {
      const now = new Date().toLocaleTimeString(language === "ar" ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" });
      const nextAppliedActions = [...appliedActions, { stepId: currentStep.id, action: actionPayload }];
      setAppliedActions(nextAppliedActions);
      const nextReaction = evaluateReaction(nextAppliedActions.map((entry) => entry.action), language);
      const arabicReaction = evaluateReaction(nextAppliedActions.map((entry) => entry.action), "ar");
      const englishReaction = evaluateReaction(nextAppliedActions.map((entry) => entry.action), "en");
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
      const hasChemicalReaction = attemptedMixture && nextReaction.hasReaction;
      const newObservations: TimedObservation[] = [
        {
          text: `تمت خطوة "${experiment.steps[currentIndex]?.title ?? currentStep.title}" بنجاح.`,
          textEn: `Completed step "${experiment.steps[currentIndex]?.titleEn ?? experiment.steps[currentIndex]?.title ?? currentStep.title}".`,
          time: now,
          stepId: currentStep.id,
        },
        ...(attemptedMixture
          ? [{ text: arabicReaction.observation, textEn: englishReaction.observation, time: now, stepId: currentStep.id }]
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
      updateFeedback(
        attemptedMixture
          ? nextReaction.observation
          : result.message,
      );
      setFeedbackType(attemptedMixture && !hasChemicalReaction ? "neutral" : "success");
      setHandState(result.visualEffect === "pour" ? "pouring" : "placing");
      if (completedIds.length + 1 >= experiment.steps.length) {
        playLabSound("complete", soundEnabled);
      } else if (experiment.subject === "physics") {
        playLabSound("electrical", soundEnabled);
      } else if (experiment.subject === "biology") {
        playLabSound("biology", soundEnabled);
      } else if (experiment.subject === "general_science") {
        playLabSound(action === "heat" ? "pour" : "biology", soundEnabled);
      } else {
        playLabSound(nextReaction.bubbles ? "bubbles" : "pour", soundEnabled);
      }
      if (hasChemicalReaction) {
        setReactionFlash(true);
        window.setTimeout(() => setReactionFlash(false), 450);
      }
      if (nextReaction.gasType === "hydrogen") setIsHeating(false);
      if (action === "heat") setIsHeating(true);
      window.setTimeout(() => setHandState("waiting"), 1200);
    } else {
      updateFeedback(result.safetyWarning ? `${result.safetyWarning} ${result.message}` : result.message);
      setFeedbackType("error");
      playLabSound("error", soundEnabled);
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
    updateFeedback(t("lab.undone"));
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
    updateFeedback(t("lab.resetDone"));
    setFeedbackType("neutral");
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[290px_minmax(0,1fr)_280px]">
      <aside className="space-y-4">
        <div className="rounded-3xl border border-sky-200 bg-sky-50 p-5 shadow-sm">
          <h2 className="font-extrabold text-slate-950">{t("lab.enterStudent")}</h2>
          <label className="mt-3 block text-xs font-bold text-slate-600">
            {t("lab.enterStudent")} <span className="text-rose-600">*</span>
            <input
              value={labSession?.studentOrGroupName ?? ""}
              maxLength={120}
              onChange={(event) => updateParticipants(event.target.value, labSession?.groupMembers ?? [])}
              placeholder={t("lab.enterStudentPlaceholder")}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
            />
          </label>
          <label className="mt-3 block text-xs font-bold text-slate-600">
            {t("lab.groupMembers")}
            <input
              value={labSession?.groupMembers.join(language === "ar" ? "، " : ", ") ?? ""}
              maxLength={500}
              onChange={(event) => updateParticipants(
                labSession?.studentOrGroupName ?? "",
                event.target.value.split(/[،,]/).map((name) => name.trim()).filter(Boolean),
              )}
              placeholder={t("lab.groupMembersPlaceholder")}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
            />
          </label>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-extrabold text-sky-600">{t("lab.objective")}</p>
          <h1 className="mt-2 text-xl font-extrabold text-slate-950">{displayExperiment.title}</h1>
          <p className="mt-3 text-sm leading-7 text-slate-600">{displayExperiment.objective}</p>
          {experiment.imageDataUrl && (
            <figure className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <Image
                src={experiment.imageDataUrl}
                alt={t("lab.aiImageAlt").replace("{title}", displayExperiment.title)}
                width={768}
                height={512}
                unoptimized
                className="max-h-44 w-full object-cover"
              />
              <figcaption className="bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600">
                {t("lab.aiImage")}
              </figcaption>
            </figure>
          )}
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <motion.div className="h-full rounded-full bg-emerald-500" animate={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-left text-xs font-bold text-slate-500">{progress}% {t("lab.progress")}</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-extrabold">{t("lab.safety")}</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {displayExperiment.safetyNotes.map((note) => (
              <li key={note} className="flex gap-2"><span className="text-amber-500">⚠</span>{note}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-extrabold">{t("lab.steps")}</h2>
          <ol className="space-y-2">
            {displayExperiment.steps.map((step, index) => {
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
          <h2 className="font-extrabold text-white">{t("lab.bench")}</h2>
          <div className="flex gap-2">
            {hasHeatSource && (
              <button
                type="button"
                onClick={() => setIsHeating((heating) => !heating)}
                disabled={chemistryReaction?.gasType === "hydrogen"}
                className="rounded-lg bg-orange-500/20 px-3 py-2 text-xs font-bold text-orange-200 hover:bg-orange-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={isHeating ? t("lab.heatingOff") : t("lab.heatingOn")}
                title={chemistryReaction?.gasType === "hydrogen" ? t("lab.heatingUnsafe") : t("lab.virtualHeatDescription")}
              >
                {isHeating ? t("lab.heatingStop") : t("lab.heatingStart")}
              </button>
            )}
            <button type="button" onClick={undo} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700">{t("lab.undo")}</button>
            <button type="button" onClick={() => updateFeedback(currentStep?.hint ?? t("lab.noHint"))} className="rounded-lg bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/30">{t("lab.hint")}</button>
            <button type="button" onClick={reset} className="rounded-lg bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30">{t("lab.reset")}</button>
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
            {displayExperiment.tools.map((tool) => (
              <DraggableShelfItem
                key={tool.id}
                id={tool.id}
                kind="tool"
                selected={selectedToolId === tool.id}
                onClick={() => { chooseTool(tool.id); setHandState("arriving"); window.setTimeout(() => setHandState("holding"), 500); }}
              >
                <InstrumentIcon
                  tool={tool}
                  size={30}
                  energized={appliedActions.some((entry) => entry.action.action === "switch-on")}
                />
                <span>{tool.nameAr}</span>
              </DraggableShelfItem>
            ))}
          </div>

          {displayExperiment.materials.length > 0 && (
            <div className="absolute left-4 right-4 top-[58px] flex flex-wrap gap-2">
              {displayExperiment.materials.map((material) => (
                <DraggableShelfItem
                  key={material.id}
                  id={material.id}
                  kind="material"
                  selected={selectedMaterialId === material.id}
                  onClick={() => chooseMaterial(material.id)}
                >
                  <MaterialIcon material={material} size={28} />
                  <span>{material.nameAr}</span>
                </DraggableShelfItem>
              ))}
            </div>
          )}

          <p className="absolute left-4 top-[104px] text-[10px] text-slate-400">
            {t("lab.dragToBench")}
          </p>

          <div className="absolute left-1/2 top-[132px] flex w-[min(90%,460px)] -translate-x-1/2 flex-col items-center">
            <ExperimentApparatus
              experiment={experiment}
              liquidColor={liquidColor}
              finalColor={experiment.outcome.finalColor}
              fillLevel={fillLevel}
              isHeating={isHeating}
              isComplete={completedIds.length === experiment.steps.length}
              isActive={appliedActions.length > 0}
              focusToolId={currentStep?.condition.toolId}
              language={language}
            />
            <div className="z-10 mt-1 rounded-lg bg-black/50 px-4 py-2 font-mono text-sm text-emerald-300">{meterDisplay}</div>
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

          <VirtualHand state={handState} language={language} />

          <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-slate-700 bg-slate-950/95 p-4">
            {currentStep ? (
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_100px_auto] md:items-end">
                <div>
                  <p className="text-xs font-bold text-sky-400">{t("lab.currentStep")}</p>
                  <p className="mt-1 text-sm font-bold text-white">{currentStep.instruction}</p>
                </div>
                {currentStep.condition.materialId && (
                  <label className="text-xs font-bold text-slate-300">
                    {t("lab.material")}
                    <select
                      value={selectedMaterialId ?? ""}
                      onChange={(event) => chooseMaterial(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white"
                    >
                      {displayExperiment.materials.map((material) => (
                        <option key={material.id} value={material.id}>{material.nameAr}</option>
                      ))}
                    </select>
                  </label>
                )}
                {currentStep.condition.quantity !== undefined && (
                  <label className="text-xs font-bold text-slate-300">
                    {t("lab.quantity")} {experiment.materials.find((material) => material.id === currentStep.condition.materialId)?.quantityUnit ?? ""}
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
                  {t("lab.performAction")}
                </button>
              </div>
            ) : (
              <div className="text-center text-emerald-300">{t("lab.allStepsDone")}</div>
            )}
          </div>
        </LabWorkbenchDropZone>
        </DndContext>
      </div>

      <aside className="space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-extrabold">{t("lab.result")}</h2>
          <AnimatePresence mode="wait">
            <motion.p
              key={visibleFeedback}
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
              {visibleFeedback}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-extrabold">{t("lab.observations")}</h2>
          <ol className="mt-3 max-h-72 space-y-2 overflow-auto text-sm text-slate-600">
            {observations.length ? observations.map((item, index) => (
              <li key={`${item.time}-${index}`} className="rounded-xl border border-slate-100 p-3">
                <span className="ml-2 text-xs text-slate-400">{item.time}</span>{language === "en" ? item.textEn || item.text : item.text}
              </li>
            )) : <li className="rounded-xl bg-slate-50 p-3">{t("lab.noObservation")}</li>}
          </ol>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-extrabold">{t("report.conclusion")}</h2>
          {completedIds.length === experiment.steps.length ? (
            <>
              <p className="mt-3 text-sm leading-7 text-slate-600">{displayExperiment.outcome.conclusion}</p>
              <Link href={`/report/${experiment.id}`} className="mt-4 block rounded-xl bg-sky-600 px-4 py-3 text-center text-sm font-extrabold text-white">
                {t("lab.createReport")}
              </Link>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">{t("lab.resultAfterSteps")}</p>
          )}
        </div>
      </aside>
    </section>
  );
}
