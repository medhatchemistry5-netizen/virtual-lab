import { seedExperiments } from "@/data/seedExperiments";
import { readBrowserSnapshot, writeBrowserSnapshot } from "@/lib/storage/browserStore";
import { addExperimentVisualTypes } from "@/lib/instruments/visualType";
import { experimentSchema } from "@/lib/validation/experimentSchema";
import type { Experiment } from "@/types/experiment";

export interface ExperimentRepository {
  list(): Promise<Experiment[]>;
  getById(id: string): Promise<Experiment | undefined>;
  save(experiments: Experiment[]): Promise<void>;
}

export const EXPERIMENTS_STORAGE_KEY = "virtual-lab.experiments";

export function readExperimentSnapshot() {
  return readBrowserSnapshot(EXPERIMENTS_STORAGE_KEY);
}

export function parseExperimentSnapshot(snapshot: string) {
  if (!snapshot) return { experiments: seedExperiments, error: undefined };

  let value: unknown;
  try {
    value = JSON.parse(snapshot);
  } catch {
    return {
      experiments: seedExperiments,
      error: "بيانات التجارب المحفوظة تالفة. صدّر نسخة احتياطية قبل استبدالها.",
    };
  }
  const parsed = experimentSchema.array().safeParse(value);
  if (!parsed.success) {
    return {
      experiments: seedExperiments,
      error: "تنسيق التجارب المحفوظة غير صالح؛ لم يتم تحميلها.",
    };
  }
  return { experiments: parsed.data.map(addExperimentVisualTypes), error: undefined };
}

export class LocalStorageExperimentRepository implements ExperimentRepository {
  async list() {
    if (typeof window === "undefined") return seedExperiments;

    const result = parseExperimentSnapshot(readExperimentSnapshot());
    if (result.error) throw new Error(result.error);
    return result.experiments;
  }

  async getById(id: string) {
    const experiments = await this.list();
    return experiments.find((experiment) => experiment.id === id);
  }

  async save(experiments: Experiment[]) {
    if (typeof window === "undefined") return;
    const validated = experimentSchema.array().parse(experiments.map(addExperimentVisualTypes));
    writeBrowserSnapshot(EXPERIMENTS_STORAGE_KEY, JSON.stringify(validated));
  }
}

export const experimentRepository = new LocalStorageExperimentRepository();
