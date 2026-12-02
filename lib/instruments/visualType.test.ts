import { describe, expect, it } from "vitest";
import { resolveToolVisualType } from "@/lib/instruments/visualType";

describe("instrument visual type detection", () => {
  it("recognizes Arabic and English instrument names", () => {
    expect(resolveToolVisualType({ id: "custom-1", nameAr: "دورق مخروطي", nameEn: "Flask" })).toBe("erlenmeyer-flask");
    expect(resolveToolVisualType({ id: "custom-2", nameAr: "أسلاك توصيل", nameEn: "Wires" })).toBe("wire");
    expect(resolveToolVisualType({ id: "custom-3", nameAr: "مجهر", nameEn: "Microscope" })).toBe("microscope");
  });

  it("honors an explicitly chosen visual type", () => {
    expect(resolveToolVisualType({
      id: "custom-4",
      nameAr: "أداة",
      nameEn: "Instrument",
      visualType: "multimeter",
    })).toBe("multimeter");
  });

  it("detects general science instruments in either language", () => {
    expect(resolveToolVisualType({ id: "custom-5", nameAr: "مقياس حرارة", nameEn: "Thermometer" })).toBe("thermometer");
    expect(resolveToolVisualType({ id: "custom-6", nameAr: "مقياس ضغط جوي", nameEn: "Barometer" })).toBe("barometer");
    expect(resolveToolVisualType({ id: "custom-7", nameAr: "مجسم الكرة الأرضية", nameEn: "Globe" })).toBe("globe");
  });
});
