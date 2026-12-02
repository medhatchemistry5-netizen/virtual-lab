import { describe, expect, it } from "vitest";
import { evaluateAction } from "@/engine/stepEngine";
import type { Step } from "@/types/experiment";

const step: Step = {
  id: "pour-acid",
  title: "إضافة الحمض",
  instruction: "اسكب 50 مل",
  action: "pour",
  condition: {
    toolId: "beaker",
    materialId: "hydrochloric-acid",
    action: "pour",
    quantity: 50,
  },
  hint: "استخدم الكأس واسكب الحمض",
  hintEn: "Use the beaker and pour the acid",
  visualEffect: "pour",
};

describe("evaluateAction", () => {
  it("accepts the correct tool, material, action, and quantity", () => {
    const result = evaluateAction(step, {
      toolId: "beaker",
      materialId: "hydrochloric-acid",
      action: "pour",
      quantity: 48,
    });
    expect(result.correct).toBe(true);
  });

  it("rejects a different material with educational feedback", () => {
    const result = evaluateAction(step, {
      toolId: "beaker",
      materialId: "water",
      action: "pour",
      quantity: 50,
    });
    expect(result.correct).toBe(false);
    expect(result.message).toContain("استخدم");
  });

  it("rejects an incorrect measured amount", () => {
    const result = evaluateAction(step, {
      toolId: "beaker",
      materialId: "hydrochloric-acid",
      action: "pour",
      quantity: 20,
    });
    expect(result.correct).toBe(false);
  });

  it("requires a quantity when the step specifies one", () => {
    const result = evaluateAction(step, {
      toolId: "beaker",
      materialId: "hydrochloric-acid",
      action: "pour",
    });
    expect(result.correct).toBe(false);
  });

  it("returns English feedback when requested", () => {
    const result = evaluateAction(step, {
      toolId: "beaker",
      materialId: "water",
      action: "pour",
      quantity: 50,
    }, "en");
    expect(result.message).toBe("Use the beaker and pour the acid");
  });
});
