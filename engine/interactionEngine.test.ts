import { describe, expect, it } from "vitest";
import { evaluateReaction } from "@/engine/interactionEngine";

describe("evaluateReaction", () => {
  it("detects zinc and hydrochloric acid hydrogen reaction", () => {
    const reaction = evaluateReaction([
      { toolId: "beaker", materialId: "hydrochloric-acid", action: "pour", quantity: 40 },
      { toolId: "beaker", materialId: "zinc", action: "add", quantity: 5 },
    ]);
    expect(reaction.bubbles).toBe(true);
    expect(reaction.gasType).toBe("hydrogen");
  });

  it("returns an educational no-reaction result for unrelated materials", () => {
    const reaction = evaluateReaction([
      { toolId: "beaker", materialId: "water", action: "pour", quantity: 20 },
    ]);
    expect(reaction.bubbles).toBe(false);
    expect(reaction.observation).toContain("لا يحدث تفاعل");
  });

  it("only shows the indicator color after adding the indicator", () => {
    const neutralization = evaluateReaction([
      { toolId: "beaker", materialId: "hydrochloric-acid", action: "pour", quantity: 25 },
      { toolId: "beaker", materialId: "sodium-hydroxide", action: "pour", quantity: 25 },
    ]);
    const reaction = evaluateReaction([
      { toolId: "beaker", materialId: "hydrochloric-acid", action: "pour", quantity: 25 },
      { toolId: "beaker", materialId: "sodium-hydroxide", action: "pour", quantity: 25 },
      { toolId: "dropper", materialId: "phenolphthalein", action: "apply-reagent", quantity: 2 },
    ]);
    expect(neutralization.resultColor).not.toBe("#f7b3ca");
    expect(reaction.resultColor).toBe("#f7b3ca");
    expect(reaction.observation).toContain("الكاشف");
  });
});
