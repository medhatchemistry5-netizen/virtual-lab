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
});
