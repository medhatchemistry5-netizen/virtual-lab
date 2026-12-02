"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { LANGUAGE_STORAGE_KEY, translate, type Language, type TranslationKey } from "@/lib/i18n";
import { subscribeToBrowserSnapshot, writeBrowserSnapshot } from "@/lib/storage/browserStore";

interface LanguageContextValue {
  language: Language;
  direction: "rtl" | "ltr";
  storageError: boolean;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readLanguageSnapshot(): Language {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const savedLanguage = useSyncExternalStore(
    (callback) => subscribeToBrowserSnapshot(LANGUAGE_STORAGE_KEY, callback),
    readLanguageSnapshot,
    (): Language => "ar",
  );
  const [temporaryLanguage, setTemporaryLanguage] = useState<Language | null>(null);
  const [storageError, setStorageError] = useState(false);
  const language: Language = temporaryLanguage ?? savedLanguage;

  useLayoutEffect(() => {
    const direction = language === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [language]);

  const setLanguage = useCallback((nextLanguage: Language) => {
    setTemporaryLanguage(nextLanguage);
    document.documentElement.lang = nextLanguage;
    document.documentElement.dir = nextLanguage === "ar" ? "rtl" : "ltr";
    try {
      writeBrowserSnapshot(LANGUAGE_STORAGE_KEY, nextLanguage);
      setTemporaryLanguage(null);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === "ar" ? "en" : "ar");
  }, [language, setLanguage]);

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    direction: language === "ar" ? "rtl" : "ltr",
    storageError,
    setLanguage,
    toggleLanguage,
    t: (key) => translate(language, key),
  }), [language, setLanguage, storageError, toggleLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
