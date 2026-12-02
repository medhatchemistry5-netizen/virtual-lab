"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { Experiment, Subject } from "@/types/experiment";
import { parseExperimentSnapshot, readExperimentSnapshot, EXPERIMENTS_STORAGE_KEY } from "@/lib/storage/experimentRepository";
import { subscribeToBrowserSnapshot } from "@/lib/storage/browserStore";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { localizedExperiment, subjectTranslationKey } from "@/lib/i18n";

const subjectLabels: Record<Subject, { icon: string; className: string }> = {
  chemistry: { icon: "🧪", className: "bg-sky-50 text-sky-700" },
  physics: { icon: "⚡", className: "bg-amber-50 text-amber-700" },
  biology: { icon: "🔬", className: "bg-emerald-50 text-emerald-700" },
  general_science: { icon: "🌍", className: "bg-indigo-50 text-indigo-700" },
};

export function ExperimentLibrary({ experiments: initialExperiments }: { experiments: Experiment[] }) {
  const { language, t } = useLanguage();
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
        experiment.titleEn.toLowerCase().includes(normalizedQuery) ||
        experiment.objective.toLowerCase().includes(normalizedQuery) ||
        experiment.objectiveEn?.toLowerCase().includes(normalizedQuery);
      return matchesSubject && matchesQuery && experiment.visible;
    });
  }, [experiments, query, subject]);

  return (
    <div className="space-y-6">
      {storedExperiments.error && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {t("library.invalidStoredData")}
        </p>
      )}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold text-sky-600">{t("library.kicker")}</p>
          <h1 className="text-2xl font-extrabold text-slate-950">{t("library.title")}</h1>
        </div>
        <label className="relative block min-w-64">
          <span className="sr-only">{t("library.searchLabel")}</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("library.searchPlaceholder")}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t("library.filterLabel")}>
        {(["all", "chemistry", "physics", "biology", "general_science"] as const).map((item) => (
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
            {item === "all" ? t("common.allExperiments") : `${subjectLabels[item].icon} ${t(subjectTranslationKey(item))}`}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((experiment) => {
            const subjectMeta = subjectLabels[experiment.subject];
            const displayExperiment = localizedExperiment(experiment, language);
            return (
              <article key={experiment.id} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                <div className="relative h-36 overflow-hidden bg-gradient-to-br from-slate-900 to-slate-700">
                  {experiment.imageDataUrl ? (
                    <>
                      <Image
                        src={experiment.imageDataUrl}
                        alt={t("library.imageAlt").replace("{title}", displayExperiment.title)}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
                      <span className="absolute bottom-3 left-3 rounded-full bg-slate-950/65 px-2.5 py-1 text-[10px] font-bold text-white">
                        {t("library.aiImage")}
                      </span>
                    </>
                  ) : (
                    <div className="absolute inset-0 grid place-items-center text-6xl transition duration-500 group-hover:scale-110">
                      {subjectMeta.icon}
                    </div>
                  )}
                  <span className={`absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-extrabold ${subjectMeta.className}`}>
                    {t(subjectTranslationKey(experiment.subject))}
                  </span>
                </div>
                <div className="space-y-3 p-5">
                  <h2 className="text-lg font-extrabold text-slate-950">{displayExperiment.title}</h2>
                  <p className="line-clamp-2 min-h-10 text-sm leading-6 text-slate-600">{displayExperiment.objective}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{displayExperiment.grade}</span>
                    <span>{experiment.durationMinutes} {t("common.minutes")}</span>
                  </div>
                  <Link
                    href={`/lab/${experiment.id}`}
                    className="block rounded-xl bg-sky-600 px-4 py-3 text-center text-sm font-extrabold text-white transition hover:bg-sky-700"
                  >
                    {t("common.openExperiment")}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
          {t("common.noResults")}
        </div>
      )}
    </div>
  );
}
