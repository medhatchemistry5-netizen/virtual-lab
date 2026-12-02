import { seedExperiments } from "@/data/seedExperiments";
import type { ExperimentSummary } from "@/types/experiment";

export interface ExperimentRepository {
  list(): Promise<ExperimentSummary[]>;
  getById(id: string): Promise<ExperimentSummary | undefined>;
  save(experiments: ExperimentSummary[]): Promise<void>;
}

const STORAGE_KEY = "virtual-lab.experiments";

export class LocalStorageExperimentRepository implements ExperimentRepository {
  async list(): Promise<ExperimentSummary[]> {
    if (typeof window === "undefined") return seedExperiments;

    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return seedExperiments;

    try {
      return JSON.parse(stored) as ExperimentSummary[];
    } catch {
      return seedExperiments;
    }
  }

  async getById(id: string): Promise<ExperimentSummary | undefined> {
    const experiments = await this.list();
    return experiments.find((experiment) => experiment.id === id);
  }

  async save(experiments: ExperimentSummary[]): Promise<void> {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(experiments));
  }
}

export const experimentRepository = new LocalStorageExperimentRepository();
