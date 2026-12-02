import { describe, expect, it } from "vitest";
import { schoolSettingsSchema } from "@/lib/validation/storageSchemas";

describe("school settings validation", () => {
  it("defaults the sound preference for existing saved settings", () => {
    expect(schoolSettingsSchema.parse({
      schoolName: "مدرسة تجريبية",
      teacherName: "",
    })).toEqual({
      schoolName: "مدرسة تجريبية",
      teacherName: "",
      soundEnabledByDefault: true,
    });
  });
});
