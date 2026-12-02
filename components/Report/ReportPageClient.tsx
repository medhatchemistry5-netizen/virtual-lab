"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  parseExperimentSnapshot,
  readExperimentSnapshot,
  EXPERIMENTS_STORAGE_KEY,
} from "@/lib/storage/experimentRepository";
import { parseLabSession, readLabSessionSnapshot } from "@/lib/storage/labSessionRepository";
import { parseSchoolSettings, readSchoolSettingsSnapshot, SCHOOL_SETTINGS_KEY } from "@/lib/storage/schoolSettingsRepository";
import { subscribeToBrowserSnapshot } from "@/lib/storage/browserStore";
import type { Experiment } from "@/types/experiment";
import { localizedExperiment } from "@/lib/i18n";
import { useLanguage } from "@/components/UI/LanguageProvider";

export function ReportPageClient({
  id,
  initialExperiment,
}: {
  id: string;
  initialExperiment?: Experiment;
}) {
  const { language, direction, t } = useLanguage();
  const sessionSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(`virtual-lab.session.${id}`, callback),
    () => readLabSessionSnapshot(id),
    () => "",
  );
  const settingsSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(SCHOOL_SETTINGS_KEY, callback),
    readSchoolSettingsSnapshot,
    () => "",
  );
  const experimentSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(EXPERIMENTS_STORAGE_KEY, callback),
    readExperimentSnapshot,
    () => "",
  );
  const session = useMemo(() => parseLabSession(sessionSnapshot), [sessionSnapshot]);
  const settings = useMemo(() => parseSchoolSettings(settingsSnapshot), [settingsSnapshot]);
  const savedExperiments = useMemo(
    () => parseExperimentSnapshot(experimentSnapshot),
    [experimentSnapshot],
  );
  const experiment = experimentSnapshot
    ? savedExperiments.experiments.find((item) => item.id === id)
    : initialExperiment;
  const displayExperiment = experiment ? localizedExperiment(experiment, language) : undefined;
  const reportDate = session?.startedAt
    ? new Date(session.startedAt).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US")
    : "—";

  if (savedExperiments.error) {
    return <p role="alert" className="rounded-2xl bg-rose-50 p-6 text-rose-800">{t("report.savedDataError")}</p>;
  }

  return (
    <article dir={direction} lang={language} className="report-sheet mx-auto max-w-[210mm] rounded-lg bg-white p-8 shadow-xl print:max-w-none print:rounded-none print:p-0 print:shadow-none">
      <header className="report-header border-b-2 border-slate-900 pb-5 text-center">
        <p className="text-sm text-slate-500">{t("report.title")}</p>
        <h1 className="mt-2 text-2xl font-extrabold">{settings.schoolName}</h1>
        {settings.teacherName && <p className="mt-1 text-sm text-slate-600">{t("report.teacher")}: {settings.teacherName}</p>}
        <p className="mt-2 text-sm text-slate-600">{t("report.date")}: {reportDate}</p>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          {t("report.studentGroup")}: <strong>{session?.studentOrGroupName || t("report.noStudent")}</strong>
        </div>
        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          {t("report.grade")}: <strong>{session?.grade === experiment?.grade ? displayExperiment?.grade : session?.grade || displayExperiment?.grade || "—"}</strong>
        </div>
        <div className="rounded-xl border border-slate-200 p-4 text-sm sm:col-span-2">
          {t("report.members")}: <strong>{session?.groupMembers.join(language === "ar" ? "، " : ", ") || "—"}</strong>
        </div>
      </section>

      <section className="mt-7 space-y-4">
        <div>
          <h2 className="font-extrabold">{t("report.experiment")}: {displayExperiment?.title ?? id}</h2>
          <h3 className="mt-4 text-sm font-bold text-slate-700">{t("report.objective")}</h3>
          <p className="mt-1 text-sm leading-7 text-slate-600">{displayExperiment?.objective ?? "—"}</p>
          <h3 className="mt-4 text-sm font-bold text-slate-700">{t("report.theory")}</h3>
          <p className="mt-1 text-sm leading-7 text-slate-600">{displayExperiment?.theory ?? "—"}</p>
        </div>

        {displayExperiment && (
          <div className="grid gap-4 sm:grid-cols-2">
            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-extrabold">{t("report.tools")}</h3>
              <p className="mt-2 text-sm text-slate-600">{displayExperiment.tools.map((tool) => tool.nameAr).join(language === "ar" ? "، " : ", ") || "—"}</p>
            </section>
            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-extrabold">{t("report.materials")}</h3>
              <p className="mt-2 text-sm text-slate-600">{displayExperiment.materials.map((material) => material.nameAr).join(language === "ar" ? "، " : ", ") || "—"}</p>
            </section>
          </div>
        )}

        <section>
          <h2 className="mb-2 font-extrabold">{t("report.observations")}</h2>
          {session?.observations.length ? (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2">{t("report.time")}</th>
                  <th className="border border-slate-300 p-2">{t("report.observationAction")}</th>
                </tr>
              </thead>
              <tbody>
                {session.observations.map((observation, index) => (
                  <tr key={`${observation.stepId}-${index}`}>
                    <td className="whitespace-nowrap border border-slate-300 p-2">{observation.time}</td>
                    <td className="border border-slate-300 p-2">{language === "en" ? observation.textEn || observation.text : observation.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t("report.noObservations")}</p>
          )}
        </section>

        <section>
          <h2 className="font-extrabold">{t("report.conclusion")}</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">{displayExperiment?.outcome.conclusion ?? "—"}</p>
        </section>

        <div className="mt-12 grid grid-cols-2 gap-10 text-sm">
          <p className="border-t border-slate-400 pt-2">{t("report.studentSignature")}</p>
          <p className="border-t border-slate-400 pt-2">{t("report.teacherSignature")}</p>
        </div>
      </section>

      <button
        type="button"
        onClick={() => window.print()}
        className="no-print mt-8 w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-extrabold text-white"
      >
        {t("report.print")}
      </button>
    </article>
  );
}
