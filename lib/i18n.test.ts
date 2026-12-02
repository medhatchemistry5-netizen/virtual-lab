import { describe, expect, it } from "vitest";
import { seedExperiments } from "@/data/seedExperiments";
import { localizedExperiment, subjectTranslationKey, translate } from "@/lib/i18n";

describe("bilingual experiment content", () => {
  it("provides English fallback content for every built-in experiment", () => {
    for (const experiment of seedExperiments) {
      expect(experiment.titleEn).toBeTruthy();
      expect(experiment.gradeEn).toBeTruthy();
      expect(experiment.objectiveEn).toBeTruthy();
      expect(experiment.theoryEn).toBeTruthy();
      expect(experiment.safetyNotesEn?.length).toBe(experiment.safetyNotes.length);
      expect(experiment.steps.every((step) => step.titleEn && step.instructionEn && step.hintEn)).toBe(true);
      expect(experiment.outcome.conclusionEn).toBeTruthy();
      expect(experiment.outcome.observationsEn?.length).toBe(experiment.outcome.observations.length);
    }
  });

  it("localizes general science content and preserves the experiment structure", () => {
    const waterCycle = seedExperiments.find((experiment) => experiment.id === "water-cycle");
    expect(waterCycle).toBeDefined();
    const english = localizedExperiment(waterCycle!, "en");

    expect(english.title).toBe("Simulating the water cycle");
    expect(english.objective).toContain("Earth's surface");
    expect(english.steps[0].instruction).toContain("40 ml");
    expect(english.outcome.conclusion).toContain("solar energy");
    expect(english.subject).toBe("general_science");
  });

  it("falls back to existing Arabic fields for older custom experiments", () => {
    const original = seedExperiments[0];
    const legacy = { ...original, objectiveEn: undefined, theoryEn: undefined };
    const english = localizedExperiment(legacy, "en");

    expect(english.objective).toBe(original.objective);
    expect(english.theory).toBe(original.theory);
  });

  it("provides translated subject names and interface messages", () => {
    expect(translate("en", subjectTranslationKey("general_science"))).toBe("General Science");
    expect(translate("ar", "common.generalScience")).toBe("العلوم العامة");
  });
});
