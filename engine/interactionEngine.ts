import type { LabAction } from "@/engine/stepEngine";

export interface ReactionRule {
  materials: string[];
  resultColor: string;
  bubbles: boolean;
  gasType?: "hydrogen" | "carbon-dioxide" | "none";
  temperatureChange: number;
  observation: string;
}

const reactionRules: ReactionRule[] = [
  {
    materials: ["hydrochloric-acid", "sodium-hydroxide", "phenolphthalein"],
    resultColor: "#f7b3ca",
    bubbles: false,
    gasType: "none",
    temperatureChange: 8,
    observation: "حدث التعادل، وأظهر الكاشف تغيراً تدريجياً إلى الوردي.",
  },
  {
    materials: ["hydrochloric-acid", "zinc"],
    resultColor: "#e8f4ff",
    bubbles: true,
    gasType: "hydrogen",
    temperatureChange: 18,
    observation: "تكون فقاعات هيدروجينية وارتفعت درجة الحرارة.",
  },
  {
    materials: ["hydrochloric-acid", "sodium-hydroxide"],
    resultColor: "#e8eef4",
    bubbles: false,
    gasType: "none",
    temperatureChange: 8,
    observation: "حدث تفاعل تعادل بين الحمض والقاعدة.",
  },
];

export function evaluateReaction(actions: LabAction[]) {
  const materials = actions
    .map((action) => action.materialId)
    .filter((materialId): materialId is string => Boolean(materialId))
    .sort();

  const rule = reactionRules.find((candidate) =>
    candidate.materials.length === new Set(materials).size &&
    [...candidate.materials].sort().every((material) => materials.includes(material)),
  );

  if (!rule) {
    return {
      resultColor: "#dbeafe",
      bubbles: false,
      gasType: "none" as const,
      temperatureChange: 0,
      observation: "لا يحدث تفاعل ملحوظ باستخدام هذه المواد معاً.",
    };
  }

  return rule;
}
