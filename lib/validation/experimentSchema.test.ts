import { describe, expect, it } from "vitest";
import { seedExperiments } from "@/data/seedExperiments";
import { experimentSchema } from "@/lib/validation/experimentSchema";

describe("experiment seed validation", () => {
  it("accepts every seeded experiment", () => {
    for (const experiment of seedExperiments) {
      expect(experimentSchema.safeParse(experiment).success).toBe(true);
    }
  });

  it("accepts the general science seeds with bilingual objectives and steps", () => {
    const generalScienceExperiments = seedExperiments.filter((experiment) => experiment.subject === "general_science");
    expect(generalScienceExperiments).toHaveLength(2);
    for (const experiment of generalScienceExperiments) {
      expect(experiment.objectiveEn).toBeTruthy();
      expect(experiment.steps.every((step) => step.titleEn && step.instructionEn && step.hintEn)).toBe(true);
      expect(experimentSchema.safeParse(experiment).success).toBe(true);
    }
  });

  it("accepts optimized local image data and rejects non-image URLs", () => {
    const experiment = seedExperiments[0];
    expect(experimentSchema.safeParse({
      ...experiment,
      imageDataUrl: "data:image/webp;base64,ZmFrZQ==",
    }).success).toBe(true);
    expect(experimentSchema.safeParse({
      ...experiment,
      imageDataUrl: "https://example.com/lab.png",
    }).success).toBe(false);
  });
});
