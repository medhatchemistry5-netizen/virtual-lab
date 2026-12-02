import { DEFAULT_SCHOOL_SETTINGS, type SchoolSettings } from "@/types/schoolSettings";
import { readBrowserSnapshot, writeBrowserSnapshot } from "@/lib/storage/browserStore";
import { schoolSettingsSchema } from "@/lib/validation/storageSchemas";

export const SCHOOL_SETTINGS_KEY = "virtual-lab.school-settings";

export function readSchoolSettingsSnapshot() {
  return readBrowserSnapshot(SCHOOL_SETTINGS_KEY);
}

export function saveSchoolSettings(settings: SchoolSettings) {
  const validated = schoolSettingsSchema.parse(settings);
  writeBrowserSnapshot(SCHOOL_SETTINGS_KEY, JSON.stringify(validated));
}

export function parseSchoolSettings(snapshot: string): SchoolSettings {
  if (!snapshot) return DEFAULT_SCHOOL_SETTINGS;
  return schoolSettingsSchema.parse(JSON.parse(snapshot));
}
