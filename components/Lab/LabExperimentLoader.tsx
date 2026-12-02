"use client";

import { useMemo, useSyncExternalStore } from "react";
import { LabWorkspace } from "@/components/Lab/LabWorkspace";
import {
  parseExperimentSnapshot,
  readExperimentSnapshot,
  EXPERIMENTS_STORAGE_KEY,
} from "@/lib/storage/experimentRepository";
import { subscribeToBrowserSnapshot } from "@/lib/storage/browserStore";
import type { Experiment } from "@/types/experiment";

export function LabExperimentLoader({
  id,
  initialExperiment,
}: {
  id: string;
  initialExperiment?: Experiment;
}) {
  const snapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(EXPERIMENTS_STORAGE_KEY, callback),
    readExperimentSnapshot,
    () => "",
  );
  const savedExperiments = useMemo(() => parseExperimentSnapshot(snapshot), [snapshot]);
  const experiment = snapshot
    ? savedExperiments.experiments.find((item) => item.id === id)
    : initialExperiment;

  if (savedExperiments.error) {
    return <p role="alert" className="rounded-2xl bg-rose-50 p-6 text-rose-800">{savedExperiments.error}</p>;
  }
  if (!experiment) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
        <h1 className="font-extrabold">التجربة غير متاحة في هذا المتصفح</h1>
        <p className="mt-2 text-sm text-slate-600">التجارب المنشأة حالياً تُحفظ محلياً؛ افتحها من الجهاز الذي أنشأها.</p>
      </div>
    );
  }
  return <LabWorkspace experiment={experiment} />;
}
