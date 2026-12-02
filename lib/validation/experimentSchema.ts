import { z } from "zod";
import { instrumentVisualTypes, subjects } from "@/types/experiment";

const stepActionSchema = z.enum([
  "add",
  "pour",
  "mix",
  "heat",
  "measure",
  "connect",
  "observe",
  "switch-on",
  "adjust-lens",
  "apply-reagent",
]);

export const toolRefSchema = z.object({
  id: z.string().min(1),
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  icon: z.string().min(1),
  visualType: z.enum(instrumentVisualTypes).optional(),
  capacity: z.number().positive().optional(),
  unit: z.string().optional(),
});

export const materialRefSchema = z.object({
  id: z.string().min(1),
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  icon: z.string().min(1),
  concentration: z.string().optional(),
  quantityUnit: z.enum(["ml", "g", "drops"]),
});

export const experimentSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  titleEn: z.string().min(1),
  imageDataUrl: z.string()
    .max(2_500_000)
    .regex(/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/)
    .optional(),
  subject: z.enum(subjects),
  grade: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  objective: z.string().min(1),
  theory: z.string().min(1),
  durationMinutes: z.number().positive(),
  visible: z.boolean(),
  safetyNotes: z.array(z.string()),
  tools: z.array(toolRefSchema),
  materials: z.array(materialRefSchema),
  steps: z.array(z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    titleEn: z.string().optional(),
    instruction: z.string().min(1),
    instructionEn: z.string().optional(),
    action: stepActionSchema,
    condition: z.object({
      toolId: z.string().min(1),
      materialId: z.string().optional(),
      action: stepActionSchema,
      quantity: z.number().optional(),
      temperature: z.number().optional(),
    }),
    hint: z.string().min(1),
    hintEn: z.string().optional(),
    visualEffect: z.enum(["pour", "mix", "bubble", "heat", "measure", "observe", "none"]),
    safetyWarning: z.string().optional(),
    safetyWarningEn: z.string().optional(),
  })),
  outcome: z.object({
    finalColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    bubbles: z.boolean(),
    gasType: z.enum(["hydrogen", "carbon-dioxide", "none"]).optional(),
    temperature: z.number(),
    meterReadings: z.record(z.string(), z.number()),
    observations: z.array(z.string()),
    observationsEn: z.array(z.string()).optional(),
    conclusion: z.string().min(1),
    conclusionEn: z.string().optional(),
  }),
  objectiveEn: z.string().optional(),
  theoryEn: z.string().optional(),
  gradeEn: z.string().optional(),
  safetyNotesEn: z.array(z.string()).optional(),
  quiz: z.array(z.object({
    id: z.string().min(1),
    prompt: z.string().min(1),
    promptEn: z.string().optional(),
    options: z.array(z.string()).min(2),
    optionsEn: z.array(z.string()).optional(),
    answerIndex: z.number().int().nonnegative(),
  })).optional(),
});

export type ValidatedExperiment = z.infer<typeof experimentSchema>;
