import type { Experiment, InstrumentVisualType, ToolRef } from "@/types/experiment";

const visualMatchers: Array<[InstrumentVisualType, RegExp]> = [
  ["globe", /globe|earth|الكرة الارضية|كرة ارضية/],
  ["thermometer", /thermometer|temperature|مقياس حرارة|ترمومتر/],
  ["barometer", /barometer|مقياس ضغط|بارومتر/],
  ["solar-lamp", /heat.?lamp|solar.?lamp|مصباح حراري/],
  ["microscope", /microscope|مجهر/],
  ["multimeter", /multimeter|ammeter|voltmeter|ملتيميتر|اميتر|فولتميتر/],
  ["pendulum", /pendulum|بندول/],
  ["bunsen-burner", /bunsen|burner|موقد|شعلة/],
  ["graduated-cylinder", /graduated.?cylinder|cylinder|مخبار|اسطوانة مدرجة/],
  ["erlenmeyer-flask", /erlenmeyer|conical.?flask|دورق|قارورة مخروطية/],
  ["test-tube", /test.?tube|انبوب[ةه]? اختبار|أنبوب[ةه]? اختبار/],
  ["dropper", /dropper|pipette|burette|قطارة|ماصة|سحاحة/],
  ["battery", /battery|بطارية/],
  ["resistor", /resistor|مقاومة|مقاوم/],
  ["wire", /wire|cable|سلك|اسلاك|كابل/],
  ["slide", /slide|شريحة/],
  ["beaker", /beaker|كأس|بيكر/],
];

export function resolveToolVisualType(
  tool: Pick<ToolRef, "id" | "nameAr" | "nameEn" | "visualType">,
): InstrumentVisualType {
  if (tool.visualType) return tool.visualType;
  const searchText = `${tool.id} ${tool.nameAr} ${tool.nameEn}`
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي");
  return visualMatchers.find(([, matcher]) => matcher.test(searchText))?.[0] ?? "generic";
}

export function addExperimentVisualTypes(experiment: Experiment): Experiment {
  return {
    ...experiment,
    tools: experiment.tools.map((tool) => ({
      ...tool,
      visualType: resolveToolVisualType(tool),
    })),
  };
}
