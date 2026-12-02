"use client";

import { useLanguage } from "@/components/UI/LanguageProvider";

export function LoadingMessage({ kind }: { kind: "lab" | "report" }) {
  const { t } = useLanguage();
  return (
    <div className="rounded-3xl bg-white p-12 text-center">
      {t(kind === "lab" ? "loading.lab" : "loading.report")}
    </div>
  );
}
