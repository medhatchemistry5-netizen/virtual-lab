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

export function ReportPageClient({
  id,
  initialExperiment,
}: {
  id: string;
  initialExperiment?: Experiment;
}) {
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
  const reportDate = session?.startedAt
    ? new Date(session.startedAt).toLocaleDateString("ar-EG")
    : "—";

  if (savedExperiments.error) {
    return <p role="alert" className="rounded-2xl bg-rose-50 p-6 text-rose-800">{savedExperiments.error}</p>;
  }

  return (
    <article className="report-sheet mx-auto max-w-[210mm] rounded-lg bg-white p-8 shadow-xl print:max-w-none print:rounded-none print:p-0 print:shadow-none">
      <header className="report-header border-b-2 border-slate-900 pb-5 text-center">
        <p className="text-sm text-slate-500">تقرير مختبري رسمي</p>
        <h1 className="mt-2 text-2xl font-extrabold">{settings.schoolName}</h1>
        {settings.teacherName && <p className="mt-1 text-sm text-slate-600">المعلم: {settings.teacherName}</p>}
        <p className="mt-2 text-sm text-slate-600">تاريخ الجلسة: {reportDate}</p>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          الطالب / المجموعة: <strong>{session?.studentOrGroupName || "لم يسجل اسم بعد"}</strong>
        </div>
        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          الصف: <strong>{session?.grade || experiment?.grade || "—"}</strong>
        </div>
        <div className="rounded-xl border border-slate-200 p-4 text-sm sm:col-span-2">
          أعضاء المجموعة: <strong>{session?.groupMembers.join("، ") || "—"}</strong>
        </div>
      </section>

      <section className="mt-7 space-y-4">
        <div>
          <h2 className="font-extrabold">التجربة: {experiment?.title ?? id}</h2>
          <h3 className="mt-4 text-sm font-bold text-slate-700">الهدف</h3>
          <p className="mt-1 text-sm leading-7 text-slate-600">{experiment?.objective ?? "—"}</p>
          <h3 className="mt-4 text-sm font-bold text-slate-700">النظرية العلمية</h3>
          <p className="mt-1 text-sm leading-7 text-slate-600">{experiment?.theory ?? "—"}</p>
        </div>

        {experiment && (
          <div className="grid gap-4 sm:grid-cols-2">
            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-extrabold">الأدوات</h3>
              <p className="mt-2 text-sm text-slate-600">{experiment.tools.map((tool) => tool.nameAr).join("، ") || "—"}</p>
            </section>
            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-extrabold">المواد</h3>
              <p className="mt-2 text-sm text-slate-600">{experiment.materials.map((material) => material.nameAr).join("، ") || "—"}</p>
            </section>
          </div>
        )}

        <section>
          <h2 className="mb-2 font-extrabold">سجل المشاهدات بالوقت</h2>
          {session?.observations.length ? (
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2">الوقت</th>
                  <th className="border border-slate-300 p-2">المشاهدة / الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {session.observations.map((observation, index) => (
                  <tr key={`${observation.stepId}-${index}`}>
                    <td className="whitespace-nowrap border border-slate-300 p-2">{observation.time}</td>
                    <td className="border border-slate-300 p-2">{observation.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">لم تُسجل مشاهدات بعد.</p>
          )}
        </section>

        <section>
          <h2 className="font-extrabold">النتيجة والاستنتاج</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">{experiment?.outcome.conclusion ?? "—"}</p>
        </section>

        <div className="mt-12 grid grid-cols-2 gap-10 text-sm">
          <p className="border-t border-slate-400 pt-2">توقيع الطالب</p>
          <p className="border-t border-slate-400 pt-2">توقيع المعلم</p>
        </div>
      </section>

      <button
        type="button"
        onClick={() => window.print()}
        className="no-print mt-8 w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-extrabold text-white"
      >
        طباعة / حفظ PDF
      </button>
    </article>
  );
}
