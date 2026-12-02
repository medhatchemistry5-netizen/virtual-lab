import { z } from "zod";

export const schoolSettingsSchema = z.object({
  schoolName: z.string().trim().min(1).max(120),
  teacherName: z.string().trim().max(120),
  soundEnabledByDefault: z.boolean().default(true),
});

export const labSessionSchema = z.object({
  experimentId: z.string().min(1),
  studentOrGroupName: z.string().max(120),
  groupMembers: z.array(z.string().max(120)),
  grade: z.string().max(80),
  startedAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  completedStepIds: z.array(z.string()),
  observations: z.array(z.object({
    text: z.string(),
    textEn: z.string().optional(),
    time: z.string(),
    stepId: z.string(),
  })),
});
