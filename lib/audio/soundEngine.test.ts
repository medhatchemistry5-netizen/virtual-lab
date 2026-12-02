import { describe, expect, it } from "vitest";
import { playLabSound, resolveSoundEnabled } from "@/lib/audio/soundEngine";

describe("sound preference", () => {
  it("uses the teacher default until the learner chooses a preference", () => {
    expect(resolveSoundEnabled("", true)).toBe(true);
    expect(resolveSoundEnabled("", false)).toBe(false);
  });

  it("keeps an explicit learner preference over the teacher default", () => {
    expect(resolveSoundEnabled("enabled", false)).toBe(true);
    expect(resolveSoundEnabled("disabled", true)).toBe(false);
  });

  it("does not construct or play audio while muted", () => {
    expect(playLabSound("pour", false)).toBe(false);
  });
});
