export interface SchoolSettings {
  schoolName: string;
  teacherName: string;
  soundEnabledByDefault: boolean;
}

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  schoolName: "مدرسة المستقبل الثانوية",
  teacherName: "",
  soundEnabledByDefault: true,
};
