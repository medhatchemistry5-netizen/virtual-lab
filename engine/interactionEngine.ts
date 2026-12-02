import type { LabAction } from "@/engine/stepEngine";
import type { Language } from "@/lib/i18n";

export interface ReactionRule {
  materials: string[];
  resultColor: string;
  bubbles: boolean;
  gasType?: "hydrogen" | "carbon-dioxide" | "none";
  temperatureChange: number;
  observation: string;
  observationEn: string;
}

const reactionRules: ReactionRule[] = [
  {
    materials: ["hydrochloric-acid", "sodium-hydroxide", "phenolphthalein"],
    resultColor: "#f7b3ca",
    bubbles: false,
    gasType: "none",
    temperatureChange: 8,
    observation: "حدث التعادل، وأظهر الكاشف تغيراً تدريجياً إلى الوردي.",
    observationEn: "Neutralization occurred, and the indicator gradually turned pink.",
  },
  {
    materials: ["hydrochloric-acid", "zinc"],
    resultColor: "#e8f4ff",
    bubbles: true,
    gasType: "hydrogen",
    temperatureChange: 18,
    observation: "تكون فقاعات هيدروجينية وارتفعت درجة الحرارة.",
    observationEn: "Hydrogen bubbles formed and the temperature increased.",
  },
  {
    materials: ["hydrochloric-acid", "sodium-hydroxide"],
    resultColor: "#e8eef4",
    bubbles: false,
    gasType: "none",
    temperatureChange: 8,
    observation: "حدث تفاعل تعادل بين الحمض والقاعدة.",
    observationEn: "A neutralization reaction occurred between the acid and base.",
  },
];

export function evaluateReaction(actions: LabAction[], language: Language = "ar") {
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
      observation: language === "en"
        ? "No noticeable reaction occurs with these materials."
        : "لا يحدث تفاعل ملحوظ باستخدام هذه المواد معاً.",
      observationEn: "No noticeable reaction occurs with these materials.",
      hasReaction: false,
    };
  }

  return {
    ...rule,
    observation: language === "en" ? rule.observationEn : rule.observation,
    hasReaction: true,
  };
}
