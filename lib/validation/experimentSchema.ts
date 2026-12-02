import { z } from "zod";
import { instrumentVisualTypes } from "@/types/experiment";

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
  subject: z.enum(["chemistry", "physics", "biology"]),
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
    instruction: z.string().min(1),
    action: stepActionSchema,
    condition: z.object({
      toolId: z.string().min(1),
      materialId: z.string().optional(),
      action: stepActionSchema,
      quantity: z.number().optional(),
      temperature: z.number().optional(),
    }),
    hint: z.string().min(1),
    visualEffect: z.enum(["pour", "mix", "bubble", "heat", "measure", "observe", "none"]),
    safetyWarning: z.string().optional(),
  })),
  outcome: z.object({
    finalColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    bubbles: z.boolean(),
    gasType: z.enum(["hydrogen", "carbon-dioxide", "none"]).optional(),
    temperature: z.number(),
    meterReadings: z.record(z.string(), z.number()),
    observations: z.array(z.string()),
    conclusion: z.string().min(1),
  }),
  quiz: z.array(z.object({
    id: z.string().min(1),
    prompt: z.string().min(1),
    options: z.array(z.string()).min(2),
    answerIndex: z.number().int().nonnegative(),
  })).optional(),
});

export type ValidatedExperiment = z.infer<typeof experimentSchema>;
