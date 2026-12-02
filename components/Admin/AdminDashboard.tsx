"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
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
import { subjects } from "@/types/experiment";
import { DEFAULT_SCHOOL_SETTINGS } from "@/types/schoolSettings";
import { experimentSchema } from "@/lib/validation/experimentSchema";
import { localizeErrorMessage, localizedExperiment, subjectTranslationKey, type TranslationKey } from "@/lib/i18n";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { compressImageDataUrl, readImageFile } from "@/lib/images/compressImageDataUrl";

const actionKeys: Record<StepAction, TranslationKey> = {
  add: "action.add",
  pour: "action.pour",
  mix: "action.mix",
  heat: "action.heat",
  measure: "action.measure",
  connect: "action.connect",
  observe: "action.observe",
  "switch-on": "action.switchOn",
  "adjust-lens": "action.adjustLens",
  "apply-reagent": "action.applyReagent",
};

const allTools = uniqueById(seedExperiments.flatMap((experiment) => experiment.tools));
const allMaterials = uniqueById(seedExperiments.flatMap((experiment) => experiment.materials));

function uniqueById<T extends { id: string }>(items: T[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

function emptyStepDraft() {
  return {
    title: "",
    titleEn: "",
    instruction: "",
    instructionEn: "",
    hint: "",
    hintEn: "",
    action: "add" as StepAction,
    toolId: "",
    materialId: "",
    quantity: "",
  };
}

function makeExperimentDraft(subject: Subject): Experiment {
  const source = seedExperiments.find((experiment) => experiment.subject === subject) ?? seedExperiments[0];
  return {
    ...source,
    id: `teacher-${crypto.randomUUID()}`,
    title: "",
    titleEn: "",
    grade: "",
    gradeEn: "",
    objective: "",
    objectiveEn: "",
    theory: "",
    theoryEn: "",
    visible: false,
    safetyNotes: [],
    safetyNotesEn: [],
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
      observationsEn: [],
      conclusion: "",
      conclusionEn: "",
    },
  };
}

function getErrorMessage(error: unknown, fallback: string, language: "ar" | "en") {
  return localizeErrorMessage(language, error instanceof Error ? error.message : fallback);
}

export function AdminDashboard() {
  const { language, t } = useLanguage();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [settings, setSettings] = useState(DEFAULT_SCHOOL_SETTINGS);
  const [notice, setNotice] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiSubject, setAiSubject] = useState<Subject>("chemistry");
  const [aiGrade, setAiGrade] = useState("");
  const [aiDraft, setAiDraft] = useState<Experiment | null>(null);
  const [manualDraft, setManualDraft] = useState<Experiment | null>(null);
  const [stepDraft, setStepDraft] = useState(emptyStepDraft);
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

  const loadDashboardData = useCallback(async () => {
    try {
      setExperiments(await experimentRepository.list());
      setSettings(parseSchoolSettings(readSchoolSettingsSnapshot()));
    } catch (error) {
      setNotice(getErrorMessage(error, t("admin.errorLoad"), language));
    }
  }, [language, t]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(t("admin.errorVerify"));
        const result = await response.json() as { authenticated: boolean };
        if (!active) return;
        setAuthenticated(result.authenticated);
        if (result.authenticated) loadDashboardData();
      })
      .catch((error: unknown) => {
        if (active) {
          setAuthenticated(false);
          setLoginError(getErrorMessage(error, t("admin.errorConnect"), language));
        }
      });
    return () => {
      active = false;
    };
  }, [language, loadDashboardData, t]);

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
        throw new Error(result.error ?? t("admin.errorLogin"));
      }
      setAuthenticated(true);
      setPassword("");
      await loadDashboardData();
    } catch (error) {
      setLoginError(getErrorMessage(error, t("admin.errorLogin"), language));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error(t("admin.errorLogout"));
      setAuthenticated(false);
      setAiDraft(null);
      setManualDraft(null);
    } catch (error) {
      setNotice(getErrorMessage(error, t("admin.errorLogout"), language));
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
      setNotice(getErrorMessage(error, t("admin.errorSave"), language));
      return false;
    }
  }

  function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      saveSchoolSettings(settings);
      setNotice(t("admin.settingsSaved"));
    } catch (error) {
      setNotice(getErrorMessage(error, t("admin.errorSettings"), language));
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
        throw new Error(result.error ?? t("admin.errorGenerate"));
      }
      setAiDraft(experimentSchema.parse(result.experiment));
      setNotice(t("admin.reviewGenerated"));
    } catch (error) {
      setNotice(getErrorMessage(error, t("admin.errorGenerate"), language));
    } finally {
      setBusy(false);
    }
  }

  function updateDraftImage(target: "ai" | "manual", draftId: string, imageDataUrl: string) {
    const update = (draft: Experiment | null) =>
      draft?.id === draftId ? { ...draft, imageDataUrl } : draft;
    if (target === "ai") setAiDraft(update);
    else setManualDraft(update);
  }

  async function generateExperimentImage(draft: Experiment, target: "ai" | "manual") {
    if (draft.title.trim().length < 2 || draft.objective.trim().length < 4) {
      setNotice(t("admin.imageNeedsDetails"));
      return;
    }

    setImageBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/experiments/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          titleEn: draft.titleEn,
          subject: draft.subject,
          objective: draft.objective,
          objectiveEn: draft.objectiveEn,
          tools: draft.tools.map((tool) => tool.nameEn || tool.nameAr),
          materials: draft.materials.map((material) => material.nameEn || material.nameAr),
        }),
      });
      const result = await response.json() as { error?: string; imageDataUrl?: string };
      if (!response.ok || !result.imageDataUrl) {
        throw new Error(result.error ?? t("admin.errorImageGenerate"));
      }
      const compressedImage = await compressImageDataUrl(result.imageDataUrl);
      updateDraftImage(target, draft.id, compressedImage);
      setNotice(t("admin.imageGenerated"));
    } catch (error) {
      setNotice(getErrorMessage(error, t("admin.errorImageGenerate"), language));
    } finally {
      setImageBusy(false);
    }
  }

  async function uploadExperimentImage(file: File | undefined, draft: Experiment, target: "ai" | "manual") {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      setNotice(t("admin.imageUploadInvalid"));
      return;
    }

    setImageBusy(true);
    setNotice("");
    try {
      const imageDataUrl = await compressImageDataUrl(await readImageFile(file));
      updateDraftImage(target, draft.id, imageDataUrl);
      setNotice(t("admin.imageUploaded"));
    } catch (error) {
      setNotice(getErrorMessage(error, t("admin.errorImageGenerate"), language));
    } finally {
      setImageBusy(false);
    }
  }

  function addManualStep() {
    if (!manualDraft) return;
    const toolId = stepDraft.toolId || manualDraft.tools[0]?.id;
    if (!stepDraft.title.trim() || !stepDraft.titleEn.trim() ||
      !stepDraft.instruction.trim() || !stepDraft.instructionEn.trim() ||
      !stepDraft.hint.trim() || !stepDraft.hintEn.trim() || !toolId) {
      setNotice(t("admin.validationStep"));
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
      titleEn: stepDraft.titleEn.trim(),
      instruction: stepDraft.instruction.trim(),
      instructionEn: stepDraft.instructionEn.trim(),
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
      hintEn: stepDraft.hintEn.trim(),
      visualEffect,
    };
    setManualDraft({ ...manualDraft, steps: [...manualDraft.steps, step] });
    setStepDraft({ ...emptyStepDraft(), toolId });
  }

  function addCustomTool() {
    if (!manualDraft) return;
    if (!customToolNameAr.trim() || !customToolNameEn.trim()) {
      setNotice(t("admin.validationBilingualTool"));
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
    setNotice(`${t("admin.addCustomTool")} · ${t("admin.visualType")}: ${tool.visualType}.`);
  }

  async function saveManualDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!manualDraft) return;
    const parsed = experimentSchema.safeParse({
      ...manualDraft,
      safetyNotes: manualDraft.safetyNotes.filter(Boolean),
      safetyNotesEn: manualDraft.safetyNotesEn?.filter(Boolean) ?? [],
      outcome: {
        ...manualDraft.outcome,
        conclusion: manualDraft.outcome.conclusion || manualDraft.objective,
        conclusionEn: manualDraft.outcome.conclusionEn || manualDraft.objectiveEn,
      },
    });
    if (!parsed.success) {
      setNotice(`${t("admin.errorRequiredSteps")} ${parsed.error.issues[0]?.message ?? ""}`);
      return;
    }
    const isEditing = experiments.some((item) => item.id === parsed.data.id);
    const nextExperiments = isEditing
      ? experiments.map((item) => item.id === parsed.data.id ? parsed.data : item)
      : [...experiments, parsed.data];
    if (await saveExperiments(nextExperiments, isEditing ? t("admin.manualUpdated") : t("admin.manualSaved"))) {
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
      if (!parsed.success) throw new Error(t("admin.errorBackupFormat"));
      await saveExperiments(parsed.data, t("admin.backupImported"));
    } catch (error) {
      setImportError(getErrorMessage(error, t("admin.errorBackup"), language));
    }
  }

  if (authenticated === null) {
    return <p className="rounded-2xl bg-white p-6 text-slate-600">{t("admin.checking")}</p>;
  }

  if (!authenticated) {
    return (
      <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-bold text-sky-700">{t("admin.teacherArea")}</p>
        <h1 className="mt-2 text-3xl font-extrabold">{t("admin.loginTitle")}</h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">{t("admin.loginInstructions")}</p>
        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <label className="block text-sm font-bold">
            {t("admin.password")}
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
            {busy ? t("admin.checking") : t("admin.signIn")}
          </button>
        </form>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-3xl bg-slate-950 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-sky-300">{t("admin.management")}</p>
          <h1 className="mt-1 text-2xl font-extrabold">{t("admin.panelTitle")}</h1>
          <p className="mt-1 text-sm text-slate-300">{t("admin.managementDescription")}</p>
        </div>
        <button type="button" onClick={handleLogout} disabled={busy} className="rounded-xl border border-white/20 px-4 py-2 text-sm font-bold hover:bg-white/10">
          {t("admin.logout")}
        </button>
      </header>

      {notice && <p role="status" className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950">{notice}</p>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
        <section className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <p className="text-sm font-bold text-sky-700">{t("admin.aiTitle")}</p>
              <h2 className="mt-1 text-xl font-extrabold">{t("admin.describeExperiment")}</h2>
            </div>
            <form onSubmit={handleGenerate} className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-bold">
                {t("admin.subject")}
                <select value={aiSubject} onChange={(event) => setAiSubject(event.target.value as Subject)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3">
                  {subjects.map((subject) => <option key={subject} value={subject}>{t(subjectTranslationKey(subject))}</option>)}
                </select>
              </label>
              <label className="text-sm font-bold">
                {t("admin.grade")}
                <input required value={aiGrade} onChange={(event) => setAiGrade(event.target.value)} placeholder={t("admin.gradePlaceholder")} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
              </label>
              <label className="text-sm font-bold md:col-span-2">
                {t("admin.topic")}
                <textarea required minLength={4} maxLength={500} value={aiTopic} onChange={(event) => setAiTopic(event.target.value)} placeholder={t("admin.topicPlaceholder")} rows={3} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
              </label>
              <button disabled={busy} className="rounded-xl bg-sky-600 px-4 py-3 font-extrabold text-white hover:bg-sky-700 disabled:opacity-60 md:col-span-2">
                {busy ? t("admin.generating") : t("admin.generate")}
              </button>
            </form>
            {aiDraft && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-bold text-amber-800">{t("admin.reviewDraft")}</p>
                <h3 className="mt-1 text-lg font-extrabold">{localizedExperiment(aiDraft, language).title}</h3>
                <p className="mt-2 text-sm leading-6">{localizedExperiment(aiDraft, language).objective}</p>
                <p className="mt-2 text-sm text-slate-700">{aiDraft.steps.length} {t("admin.stepsCount")} · {aiDraft.tools.length} {t("admin.toolsCount")} · {aiDraft.materials.length} {t("admin.materialsCount")}</p>
                <ul className="mt-3 list-inside list-disc space-y-1 text-sm">
                  {localizedExperiment(aiDraft, language).safetyNotes.map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}
                </ul>
                {aiDraft.imageDataUrl && (
                  <Image
                    src={aiDraft.imageDataUrl}
                    alt={t("admin.imageAlt").replace("{title}", localizedExperiment(aiDraft, language).title)}
                    width={768}
                    height={512}
                    unoptimized
                    className="mt-4 max-h-72 w-full rounded-xl object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => void generateExperimentImage(aiDraft, "ai")}
                  disabled={imageBusy}
                  className="mt-4 rounded-xl border border-sky-300 bg-white px-4 py-2 font-bold text-sky-900 disabled:opacity-60"
                >
                  {imageBusy ? t("admin.imageGenerating") : t("admin.generateImage")}
                </button>
                <button type="button" disabled={imageBusy} onClick={() => void saveExperiments([...experiments, aiDraft], t("admin.savedAIDraft")).then((saved) => { if (saved) setAiDraft(null); })} className="mt-4 rounded-xl bg-slate-950 px-4 py-2 font-bold text-white disabled:opacity-60">
                  {t("admin.saveExperiment")}
                </button>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-emerald-700">{t("admin.manualBuilder")}</p>
                <h2 className="mt-1 text-xl font-extrabold">{t("admin.manualTitle")}</h2>
              </div>
              {!manualDraft && <button type="button" onClick={() => {
                setManualDraft(makeExperimentDraft("chemistry"));
                setStepDraft(emptyStepDraft());
              }} className="rounded-xl bg-emerald-600 px-4 py-3 font-extrabold text-white">{t("admin.startNewExperiment")}</button>}
            </div>
            {manualDraft && (
              <form onSubmit={saveManualDraft} className="mt-5 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-bold">{t("admin.subject")}
                    <select value={manualDraft.subject} onChange={(event) => {
                      setManualDraft(makeExperimentDraft(event.target.value as Subject));
                      setStepDraft(emptyStepDraft());
                    }} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3">
                      {subjects.map((subject) => <option key={subject} value={subject}>{t(subjectTranslationKey(subject))}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-bold">{t("admin.gradeArabic")}
                    <input required value={manualDraft.grade} onChange={(event) => setManualDraft({ ...manualDraft, grade: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.gradeEnglish")}
                    <input required value={manualDraft.gradeEn ?? ""} onChange={(event) => setManualDraft({ ...manualDraft, gradeEn: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.titleArabic")}
                    <input required value={manualDraft.title} onChange={(event) => setManualDraft({ ...manualDraft, title: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.titleEnglish")}
                    <input required value={manualDraft.titleEn} onChange={(event) => setManualDraft({ ...manualDraft, titleEn: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.duration")}
                    <input type="number" min="1" value={manualDraft.durationMinutes} onChange={(event) => setManualDraft({ ...manualDraft, durationMinutes: Number(event.target.value) })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.objectiveArabic")}
                    <textarea required value={manualDraft.objective} onChange={(event) => setManualDraft({ ...manualDraft, objective: event.target.value })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.objectiveEnglish")}
                    <textarea required value={manualDraft.objectiveEn ?? ""} onChange={(event) => setManualDraft({ ...manualDraft, objectiveEn: event.target.value })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.theoryArabic")}
                    <textarea required value={manualDraft.theory} onChange={(event) => setManualDraft({ ...manualDraft, theory: event.target.value })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.theoryEnglish")}
                    <textarea required value={manualDraft.theoryEn ?? ""} onChange={(event) => setManualDraft({ ...manualDraft, theoryEn: event.target.value })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.conclusionArabic")}
                    <textarea required value={manualDraft.outcome.conclusion} onChange={(event) => setManualDraft({ ...manualDraft, outcome: { ...manualDraft.outcome, conclusion: event.target.value } })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                  <label className="text-sm font-bold">{t("admin.conclusionEnglish")}
                    <textarea required value={manualDraft.outcome.conclusionEn ?? ""} onChange={(event) => setManualDraft({ ...manualDraft, outcome: { ...manualDraft.outcome, conclusionEn: event.target.value } })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
                  </label>
                </div>

                <fieldset className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
                  <legend className="px-1 text-sm font-extrabold">{t("admin.image3dTitle")}</legend>
                  <p className="text-sm leading-6 text-slate-600">{t("admin.image3dDescription")}</p>
                  {manualDraft.imageDataUrl ? (
                    <Image
                      src={manualDraft.imageDataUrl}
                      alt={t("admin.imageAlt").replace("{title}", localizedExperiment(manualDraft, language).title)}
                      width={768}
                      height={512}
                      unoptimized
                      className="mt-3 max-h-72 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="mt-3 grid min-h-32 place-items-center rounded-xl border border-dashed border-sky-300 bg-white px-4 text-center text-sm text-slate-500">
                      {t("admin.imagePlaceholder")}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void generateExperimentImage(manualDraft, "manual")}
                      disabled={imageBusy}
                      className="rounded-xl bg-sky-700 px-4 py-2 font-bold text-white disabled:opacity-60"
                    >
                      {imageBusy ? t("admin.imageGenerating") : t("admin.generateImage")}
                    </button>
                    <label className="cursor-pointer rounded-xl border border-sky-300 bg-white px-4 py-2 text-sm font-bold text-sky-900">
                      {t("admin.uploadImage")}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={imageBusy}
                        className="sr-only"
                        onChange={(event) => {
                          void uploadExperimentImage(event.target.files?.[0], manualDraft, "manual");
                          event.currentTarget.value = "";
                        }}
                      />
                    </label>
                  </div>
                </fieldset>

                <fieldset className="rounded-2xl bg-slate-50 p-4">
                  <legend className="px-1 text-sm font-extrabold">{t("admin.resources")}</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {allTools.filter((tool) => seedExperiments.some((experiment) => experiment.subject === manualDraft.subject && experiment.tools.some((item) => item.id === tool.id))).map((tool) => (
                      <label key={tool.id} className="flex items-center gap-2 rounded-xl bg-white p-3 text-sm">
                        <input type="checkbox" checked={manualDraft.tools.some((item) => item.id === tool.id)} onChange={(event) => setManualDraft({ ...manualDraft, tools: event.target.checked ? [...manualDraft.tools, tool] : manualDraft.tools.filter((item) => item.id !== tool.id) })} />
                        <InstrumentIcon tool={tool} size={30} />
                        <span>{language === "en" ? tool.nameEn : tool.nameAr}</span>
                      </label>
                    ))}
                    {materialsForSubject.map((material) => (
                      <label key={material.id} className="flex items-center gap-2 rounded-xl bg-white p-3 text-sm">
                        <input type="checkbox" checked={manualDraft.materials.some((item) => item.id === material.id)} onChange={(event) => setManualDraft({ ...manualDraft, materials: event.target.checked ? [...manualDraft.materials, material] : manualDraft.materials.filter((item) => item.id !== material.id) })} />
                        <MaterialIcon material={material} size={28} />
                        <span>{language === "en" ? material.nameEn : material.nameAr}</span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-2 border-t border-slate-200 pt-4 sm:grid-cols-2">
                    <label className="text-xs font-bold">{t("admin.customToolArabic")}
                      <input value={customToolNameAr} onChange={(event) => setCustomToolNameAr(event.target.value)} placeholder={t("admin.customToolPlaceholder")} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2" />
                    </label>
                    <label className="text-xs font-bold">{t("admin.customToolEnglish")}
                      <input value={customToolNameEn} onChange={(event) => setCustomToolNameEn(event.target.value)} placeholder="Example: Test tube" className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2" />
                    </label>
                    <button type="button" onClick={addCustomTool} className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-sm font-bold text-sky-900 sm:col-span-2">{t("admin.autoVisualType")}</button>
                  </div>
                  {manualDraft.tools.filter((tool) => !allTools.some((knownTool) => knownTool.id === tool.id)).map((tool) => (
                    <div key={tool.id} className="mt-2 flex items-center justify-between rounded-xl bg-white p-2 text-sm">
                      <span className="flex items-center gap-2" title={`${t("admin.visualType")}: ${tool.visualType ?? "generic"}`}>
                        <InstrumentIcon tool={tool} size={30} />
                        {language === "en" ? tool.nameEn : tool.nameAr} <span className="text-xs text-slate-500">({tool.visualType})</span>
                      </span>
                      <button type="button" onClick={() => setManualDraft({ ...manualDraft, tools: manualDraft.tools.filter((item) => item.id !== tool.id) })} className="text-xs font-bold text-rose-700">{t("admin.remove")}</button>
                    </div>
                  ))}
                </fieldset>

                <section className="rounded-2xl border border-slate-200 p-4">
                  <h3 className="font-extrabold">{t("admin.steps")}</h3>
                  <ol className="mt-3 space-y-2">
                    {manualDraft.steps.map((step, index) => (
                      <li key={step.id} className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                        <span><b>{index + 1}. {language === "en" ? step.titleEn || step.title : step.title}</b><br />{language === "en" ? step.instructionEn || step.instruction : step.instruction}</span>
                        <button type="button" aria-label={`${t("admin.deleteStep")} ${step.title}`} onClick={() => setManualDraft({ ...manualDraft, steps: manualDraft.steps.filter((item) => item.id !== step.id) })} className="text-rose-700">{t("admin.delete")}</button>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-bold">{t("admin.stepTitleArabic")}
                      <input value={stepDraft.title} onChange={(event) => setStepDraft({ ...stepDraft, title: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold">{t("admin.stepTitleEnglish")}
                      <input value={stepDraft.titleEn} onChange={(event) => setStepDraft({ ...stepDraft, titleEn: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold">{t("admin.action")}
                      <select value={stepDraft.action} onChange={(event) => setStepDraft({ ...stepDraft, action: event.target.value as StepAction })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                        {Object.entries(actionKeys).map(([id, key]) => <option key={id} value={id}>{t(key)}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-bold">{t("admin.tool")}
                      <select value={stepDraft.toolId} onChange={(event) => setStepDraft({ ...stepDraft, toolId: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                        <option value="">{t("admin.chooseTool")}</option>
                        {toolsForSubject.map((tool) => <option key={tool.id} value={tool.id}>{language === "en" ? tool.nameEn : tool.nameAr}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-bold">{t("admin.optionalMaterial")}
                      <select value={stepDraft.materialId} onChange={(event) => setStepDraft({ ...stepDraft, materialId: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                        <option value="">{t("admin.noMaterial")}</option>
                        {materialsForSubject.filter((material) => manualDraft.materials.some((item) => item.id === material.id)).map((material) => <option key={material.id} value={material.id}>{language === "en" ? material.nameEn : material.nameAr}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-bold">{t("admin.optionalQuantity")}
                      <input type="number" min="0" step="any" value={stepDraft.quantity} onChange={(event) => setStepDraft({ ...stepDraft, quantity: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold">{t("admin.stepHintArabic")}
                      <input value={stepDraft.hint} onChange={(event) => setStepDraft({ ...stepDraft, hint: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold">{t("admin.stepHintEnglish")}
                      <input value={stepDraft.hintEn} onChange={(event) => setStepDraft({ ...stepDraft, hintEn: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold">{t("admin.stepInstructionArabic")}
                      <textarea value={stepDraft.instruction} onChange={(event) => setStepDraft({ ...stepDraft, instruction: event.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <label className="text-sm font-bold">{t("admin.stepInstructionEnglish")}
                      <textarea value={stepDraft.instructionEn} onChange={(event) => setStepDraft({ ...stepDraft, instructionEn: event.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                    </label>
                    <button type="button" onClick={addManualStep} className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 font-bold text-emerald-900 sm:col-span-2">{t("admin.addStep")}</button>
                  </div>
                </section>

                <label className="block text-sm font-bold">{t("admin.safetyArabic")}
                  <textarea value={manualDraft.safetyNotes.join("\n")} onChange={(event) => setManualDraft({ ...manualDraft, safetyNotes: event.target.value.split("\n") })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 p-3" />
                </label>
                <label className="block text-sm font-bold">{t("admin.safetyEnglish")}
                  <textarea value={(manualDraft.safetyNotesEn ?? []).join("\n")} onChange={(event) => setManualDraft({ ...manualDraft, safetyNotesEn: event.target.value.split("\n") })} rows={2} className="mt-2 w-full rounded-xl border border-slate-300 p-3" />
                </label>
                <div className="flex flex-wrap gap-3">
                  <button disabled={imageBusy} className="rounded-xl bg-emerald-600 px-5 py-3 font-extrabold text-white disabled:opacity-60">{experiments.some((item) => item.id === manualDraft.id) ? t("admin.saveChanges") : t("admin.saveExperiment")}</button>
                  <button type="button" onClick={() => setManualDraft(null)} className="rounded-xl border border-slate-300 px-5 py-3 font-bold">{t("common.cancel")}</button>
                </div>
              </form>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <form onSubmit={handleSaveSettings} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-violet-700">{t("admin.settings")}</p>
            <h2 className="mt-1 text-xl font-extrabold">{t("admin.reportDetails")}</h2>
            <label className="mt-4 block text-sm font-bold">{t("admin.schoolName")}
              <input required maxLength={120} value={settings.schoolName} onChange={(event) => setSettings({ ...settings, schoolName: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3" />
            </label>
            <label className="mt-3 block text-sm font-bold">{t("admin.teacherName")}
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
                <span className="block font-bold">{t("admin.defaultSound")}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-600">{t("admin.soundStudentHint")}</span>
              </span>
            </label>
            <button className="mt-4 w-full rounded-xl bg-violet-700 px-4 py-3 font-extrabold text-white">{t("admin.saveSettings")}</button>
          </form>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-500">{t("admin.library")}</p>
                <h2 className="text-xl font-extrabold">{experiments.length} {t("admin.experiment")}</h2>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{t("admin.savedLocally")}</span>
            </div>
            <ul className="mt-4 max-h-[34rem] space-y-3 overflow-auto">
              {experiments.map((experiment) => (
                <li key={experiment.id} className="rounded-2xl border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold">{localizedExperiment(experiment, language).title}</p>
                      <p className="mt-1 text-xs text-slate-500">{t(subjectTranslationKey(experiment.subject))} · {localizedExperiment(experiment, language).grade}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${experiment.visible ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {experiment.visible ? t("admin.published") : t("admin.draft")}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <button type="button" onClick={() => void saveExperiments(experiments.map((item) => item.id === experiment.id ? { ...item, visible: !item.visible } : item), experiment.visible ? t("admin.hiddenNotice") : t("admin.publishedNotice"))} className="rounded-lg border border-slate-300 px-2 py-1">{experiment.visible ? t("admin.hide") : t("admin.publish")}</button>
                    <button type="button" onClick={() => {
                      setManualDraft(experiment);
                      setStepDraft(emptyStepDraft());
                    }} className="rounded-lg border border-slate-300 px-2 py-1">{t("admin.edit")}</button>
                    <button type="button" onClick={() => void saveExperiments([...experiments, { ...experiment, id: `copy-${crypto.randomUUID()}`, title: `${experiment.title} (${t("admin.copySuffix")})`, titleEn: `${experiment.titleEn} (${t("admin.copySuffix")})`, visible: false }], t("admin.duplicatedNotice"))} className="rounded-lg border border-slate-300 px-2 py-1">{t("admin.duplicate")}</button>
                    <button type="button" onClick={() => {
                      if (window.confirm(t("admin.deleteNamed").replace("{title}", localizedExperiment(experiment, language).title))) {
                        void saveExperiments(experiments.filter((item) => item.id !== experiment.id), t("admin.deletedNotice"));
                      }
                    }} className="rounded-lg border border-rose-200 px-2 py-1 text-rose-700">{t("admin.delete")}</button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={downloadBackup} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold">{t("admin.export")}</button>
              <label className="cursor-pointer rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-bold">
                {t("admin.import")}
                <input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void importBackup(event.target.files?.[0])} />
              </label>
            </div>
            {importError && <p role="alert" className="mt-3 text-sm text-rose-700">{importError}</p>}
            <p className="mt-3 text-xs leading-5 text-slate-500">{t("admin.localOnly")}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
