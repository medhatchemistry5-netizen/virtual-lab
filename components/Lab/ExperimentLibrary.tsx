"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { Experiment, Subject } from "@/types/experiment";
import { parseExperimentSnapshot, readExperimentSnapshot, EXPERIMENTS_STORAGE_KEY } from "@/lib/storage/experimentRepository";
import { subscribeToBrowserSnapshot } from "@/lib/storage/browserStore";

const subjectLabels: Record<Subject, { label: string; icon: string; className: string }> = {
  chemistry: { label: "الكيمياء", icon: "🧪", className: "bg-sky-50 text-sky-700" },
  physics: { label: "الفيزياء", icon: "⚡", className: "bg-amber-50 text-amber-700" },
  biology: { label: "الأحياء", icon: "🔬", className: "bg-emerald-50 text-emerald-700" },
};

export function ExperimentLibrary({ experiments: initialExperiments }: { experiments: Experiment[] }) {
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [query, setQuery] = useState("");
  const experimentSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(EXPERIMENTS_STORAGE_KEY, callback),
    readExperimentSnapshot,
    () => "",
  );
  const storedExperiments = useMemo(
    () => parseExperimentSnapshot(experimentSnapshot),
    [experimentSnapshot],
  );
  const experiments = experimentSnapshot ? storedExperiments.experiments : initialExperiments;

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return experiments.filter((experiment) => {
      const matchesSubject = subject === "all" || experiment.subject === subject;
      const matchesQuery =
        !normalizedQuery ||
        experiment.title.toLowerCase().includes(normalizedQuery) ||
        experiment.titleEn.toLowerCase().includes(normalizedQuery);
      return matchesSubject && matchesQuery && experiment.visible;
    });
  }, [experiments, query, subject]);

  return (
    <div className="space-y-6">
      {storedExperiments.error && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {storedExperiments.error}
        </p>
      )}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold text-sky-600">المكتبة العلمية</p>
          <h1 className="text-2xl font-extrabold text-slate-950">اختر تجربتك وابدأ الاستكشاف</h1>
        </div>
        <label className="relative block min-w-64">
          <span className="sr-only">البحث عن تجربة</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث باسم التجربة..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="تصفية التجارب حسب المادة">
        {(["all", "chemistry", "physics", "biology"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setSubject(item)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              subject === item
                ? "bg-slate-950 text-white shadow-md"
                : "border border-slate-200 bg-white text-slate-700 hover:border-sky-300"
            }`}
          >
            {item === "all" ? "جميع التجارب" : `${subjectLabels[item].icon} ${subjectLabels[item].label}`}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((experiment) => {
            const subjectMeta = subjectLabels[experiment.subject];
            return (
              <article key={experiment.id} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                <div className="relative h-36 overflow-hidden bg-gradient-to-br from-slate-900 to-slate-700">
                  <div className="absolute inset-0 grid place-items-center text-6xl transition duration-500 group-hover:scale-110">
                    {subjectMeta.icon}
                  </div>
                  <span className={`absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-extrabold ${subjectMeta.className}`}>
                    {subjectMeta.label}
                  </span>
                </div>
                <div className="space-y-3 p-5">
                  <h2 className="text-lg font-extrabold text-slate-950">{experiment.title}</h2>
                  <p className="line-clamp-2 min-h-10 text-sm leading-6 text-slate-600">{experiment.objective}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{experiment.grade}</span>
                    <span>{experiment.durationMinutes} دقيقة</span>
                  </div>
                  <Link
                    href={`/lab/${experiment.id}`}
                    className="block rounded-xl bg-sky-600 px-4 py-3 text-center text-sm font-extrabold text-white transition hover:bg-sky-700"
                  >
                    فتح التجربة
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
          لا توجد تجارب مطابقة للبحث.
        </div>
      )}
    </div>
  );
}
