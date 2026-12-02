import type { Experiment, Step } from "@/types/experiment";
import type { Language } from "@/lib/i18n";

export interface LabAction {
  toolId: string;
  materialId?: string;
  action: Step["action"];
  quantity?: number;
  temperature?: number;
}

export interface StepResult {
  correct: boolean;
  message: string;
  safetyWarning?: string;
  visualEffect: Step["visualEffect"];
}

export function evaluateAction(step: Step, action: LabAction, language: Language = "ar"): StepResult {
  const condition = step.condition;
  const toolMatches = condition.toolId === action.toolId;
  const actionMatches = condition.action === action.action;
  const materialMatches = !condition.materialId || condition.materialId === action.materialId;
  const quantityTolerance = condition.quantity === undefined
    ? 0
    : Math.max(0.25, Math.abs(condition.quantity) * 0.05);
  const quantityMatches =
    condition.quantity === undefined ||
    action.quantity !== undefined &&
      Math.abs(condition.quantity - action.quantity) <= quantityTolerance;
  const temperatureMatches =
    condition.temperature === undefined ||
    action.temperature !== undefined && action.temperature >= condition.temperature;

  if (toolMatches && actionMatches && materialMatches && quantityMatches && temperatureMatches) {
    return {
      correct: true,
      message: language === "en" ? "Great work! You completed the step correctly." : "أحسنت، نفذت الخطوة بشكل صحيح.",
      visualEffect: step.visualEffect,
    };
  }

  return {
    correct: false,
    message: language === "en" ? step.hintEn || step.hint : step.hint,
    safetyWarning: language === "en" ? step.safetyWarningEn || step.safetyWarning : step.safetyWarning,
    visualEffect: "none",
  };
}

export function isStepComplete(experiment: Experiment, completedStepIds: string[], stepId: string) {
  const stepIndex = experiment.steps.findIndex((step) => step.id === stepId);
  if (stepIndex <= 0) return completedStepIds.includes(stepId);
  return experiment.steps.slice(0, stepIndex).every((step) => completedStepIds.includes(step.id));
}
