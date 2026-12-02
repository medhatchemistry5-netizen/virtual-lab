import { describe, expect, it } from "vitest";
import { seedExperiments } from "@/data/seedExperiments";
import { experimentSchema } from "@/lib/validation/experimentSchema";

describe("experiment seed validation", () => {
  it("accepts every seeded experiment", () => {
    for (const experiment of seedExperiments) {
      expect(experimentSchema.safeParse(experiment).success).toBe(true);
    }
  });
});
