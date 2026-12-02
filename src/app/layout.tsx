import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { AppHeader } from "@/components/UI/AppHeader";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: "المختبر الافتراضي للعلوم",
  description: "منصة عربية تفاعلية لمحاكاة التجارب العلمية",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-100 text-slate-900">
        <AppHeader />
        <main className="mx-auto min-h-[calc(100vh-77px)] max-w-[1440px] px-4 py-6 md:px-8">
          {children}
        </main>
      </body>
    </html>
  );
}
