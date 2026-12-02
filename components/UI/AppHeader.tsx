"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { readSchoolSettingsSnapshot, SCHOOL_SETTINGS_KEY, parseSchoolSettings } from "@/lib/storage/schoolSettingsRepository";
import { subscribeToBrowserSnapshot } from "@/lib/storage/browserStore";

export function AppHeader() {
  const settingsSnapshot = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(SCHOOL_SETTINGS_KEY, callback),
    readSchoolSettingsSnapshot,
    () => "",
  );
  const settings = parseSchoolSettings(settingsSnapshot);

  return (
    <header className="no-print sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3 md:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="الصفحة الرئيسية للمختبر">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-600 text-xl text-white shadow-lg shadow-sky-200">
            ⚗
          </div>
          <div>
            <p className="font-extrabold text-slate-950">{settings.schoolName}</p>
            <p className="text-xs text-slate-500">كيمياء • فيزياء • أحياء</p>
          </div>
        </Link>
        <nav className="flex items-center gap-2" aria-label="التنقل الرئيسي">
          <Link href="/" className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100">
            التجارب
          </Link>
          <Link href="/admin" className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700">
            لوحة المعلم
          </Link>
        </nav>
      </div>
    </header>
  );
}
