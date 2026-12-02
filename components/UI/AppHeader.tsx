"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { readSchoolSettingsSnapshot, SCHOOL_SETTINGS_KEY, parseSchoolSettings } from "@/lib/storage/schoolSettingsRepository";
import { subscribeToBrowserSnapshot } from "@/lib/storage/browserStore";
import { persistSoundPreference, readSoundPreferenceSnapshot, resolveSoundEnabled, SOUND_PREFERENCE_KEY } from "@/lib/audio/soundEngine";
import { useLanguage } from "@/components/UI/LanguageProvider";

export function AppHeader() {
  const { language, t, toggleLanguage, storageError } = useLanguage();
  const settingsSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(SCHOOL_SETTINGS_KEY, callback),
    readSchoolSettingsSnapshot,
    () => "",
  );
  const settings = parseSchoolSettings(settingsSnapshot);
  const soundPreferenceSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(SOUND_PREFERENCE_KEY, callback),
    readSoundPreferenceSnapshot,
    () => "",
  );
  const [temporarySoundPreference, setTemporarySoundPreference] = useState<boolean | null>(null);
  const [soundNotice, setSoundNotice] = useState("");
  const soundEnabled = temporarySoundPreference ??
    resolveSoundEnabled(soundPreferenceSnapshot, settings.soundEnabledByDefault);

  function toggleSound() {
    const enabled = !soundEnabled;
    if (persistSoundPreference(enabled)) {
      setTemporarySoundPreference(null);
      setSoundNotice("");
      return;
    }
    setTemporarySoundPreference(enabled);
    setSoundNotice(t("header.soundSaveError"));
  }

  return (
    <header className="no-print sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3 md:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label={t("header.homeLabel")}>
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-600 text-xl text-white shadow-lg shadow-sky-200">
            ⚗
          </div>
          <div>
            <p className="font-extrabold text-slate-950">{settings.schoolName}</p>
            <p className="text-xs text-slate-500">{t("header.subjects")}</p>
          </div>
        </Link>
        <nav className="flex items-center gap-2" aria-label={t("header.navigation")}>
          <Link href="/" className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100">
            {t("common.experiments")}
          </Link>
          <button
            type="button"
            onClick={toggleLanguage}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
            aria-label={language === "ar" ? "Switch interface language to English" : "تغيير لغة الواجهة إلى العربية"}
            title={language === "ar" ? "English" : "العربية"}
          >
            {language === "ar" ? "English" : "العربية"}
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? t("header.mute") : t("header.unmute")}
            title={soundEnabled ? t("header.soundOn") : t("header.soundOff")}
            className={`grid h-10 w-10 place-items-center rounded-xl border transition ${
              soundEnabled
                ? "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100"
                : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M4 10v4h4l5 4V6l-5 4H4Z" strokeLinejoin="round" />
              {soundEnabled ? (
                <>
                  <path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a8.5 8.5 0 0 1 0 11" strokeLinecap="round" />
                </>
              ) : (
                <path d="m16 9 5 6m0-6-5 6" strokeLinecap="round" />
              )}
            </svg>
          </button>
          <Link href="/admin" className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700">
            {t("common.teacherDashboard")}
          </Link>
          {soundNotice && <span role="status" className="sr-only">{soundNotice}</span>}
          {storageError && <span role="status" className="sr-only">{t("header.languageSaveError")}</span>}
        </nav>
      </div>
    </header>
  );
}
