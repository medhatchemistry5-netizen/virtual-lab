export type Subject = "chemistry" | "physics" | "biology";
export type Difficulty = "easy" | "medium" | "hard";

export interface ExperimentSummary {
  id: string;
  title: string;
  titleEn: string;
  subject: Subject;
  grade: string;
  difficulty: Difficulty;
  objective: string;
  durationMinutes: number;
  visible: boolean;
}
