export const subjects = ["chemistry", "physics", "biology", "general_science"] as const;
export type Subject = (typeof subjects)[number];
export type Difficulty = "easy" | "medium" | "hard";
export const instrumentVisualTypes = [
  "beaker",
  "graduated-cylinder",
  "erlenmeyer-flask",
  "test-tube",
  "dropper",
  "bunsen-burner",
  "battery",
  "resistor",
  "wire",
  "multimeter",
  "microscope",
  "slide",
  "pendulum",
  "globe",
  "thermometer",
  "barometer",
  "solar-lamp",
  "generic",
] as const;
export type InstrumentVisualType = (typeof instrumentVisualTypes)[number];
export type StepAction =
  | "add"
  | "pour"
  | "mix"
  | "heat"
  | "measure"
  | "connect"
  | "observe"
  | "switch-on"
  | "adjust-lens"
  | "apply-reagent";

export interface ToolRef {
  id: string;
  nameAr: string;
  nameEn: string;
  icon: string;
  visualType?: InstrumentVisualType;
  capacity?: number;
  unit?: string;
}

export interface MaterialRef {
  id: string;
  nameAr: string;
  nameEn: string;
  color: string;
  icon: string;
  concentration?: string;
  quantityUnit: "ml" | "g" | "drops";
}

export interface StepCondition {
  toolId: string;
  materialId?: string;
  action: StepAction;
  quantity?: number;
  temperature?: number;
}

export interface Step {
  id: string;
  title: string;
  titleEn?: string;
  instruction: string;
  instructionEn?: string;
  action: StepAction;
  condition: StepCondition;
  hint: string;
  hintEn?: string;
  visualEffect: "pour" | "mix" | "bubble" | "heat" | "measure" | "observe" | "none";
  safetyWarning?: string;
  safetyWarningEn?: string;
}

export interface ObservationTemplate {
  id: string;
  text: string;
  atStep: number;
}

export interface ExperimentOutcome {
  finalColor: string;
  bubbles: boolean;
  gasType?: "hydrogen" | "carbon-dioxide" | "none";
  temperature: number;
  meterReadings: Record<string, number>;
  observations: string[];
  observationsEn?: string[];
  conclusion: string;
  conclusionEn?: string;
}

export interface Question {
  id: string;
  prompt: string;
  promptEn?: string;
  options: string[];
  optionsEn?: string[];
  answerIndex: number;
}

export interface Experiment extends ExperimentSummary {
  theory: string;
  theoryEn?: string;
  safetyNotes: string[];
  safetyNotesEn?: string[];
  tools: ToolRef[];
  materials: MaterialRef[];
  steps: Step[];
  outcome: ExperimentOutcome;
  quiz?: Question[];
}

export interface ExperimentSummary {
  id: string;
  title: string;
  titleEn: string;
  imageDataUrl?: string;
  subject: Subject;
  grade: string;
  gradeEn?: string;
  difficulty: Difficulty;
  objective: string;
  objectiveEn?: string;
  durationMinutes: number;
  visible: boolean;
}
