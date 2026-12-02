import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { AppHeader } from "@/components/UI/AppHeader";
import { LanguageProvider } from "@/components/UI/LanguageProvider";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: "المختبر الافتراضي للعلوم | Virtual Science Lab",
  description: "منصة تفاعلية ثنائية اللغة لمحاكاة التجارب العلمية | A bilingual interactive science lab",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-100 text-slate-900">
        <LanguageProvider>
          <AppHeader />
          <main className="mx-auto min-h-[calc(100vh-77px)] max-w-[1440px] px-4 py-6 md:px-8">
            {children}
          </main>
        </LanguageProvider>
      </body>
    </html>
  );
}
