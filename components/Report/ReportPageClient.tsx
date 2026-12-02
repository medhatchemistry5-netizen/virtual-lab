"use client";

export function ReportPageClient({ id }: { id: string }) {
  return (
    <article className="mx-auto max-w-[210mm] rounded-lg bg-white p-10 shadow-xl print:shadow-none">
      <header className="border-b-2 border-slate-900 pb-5 text-center">
        <p className="text-sm text-slate-500">تقرير مختبري رسمي</p>
        <h1 className="mt-2 text-2xl font-extrabold">المختبر الافتراضي للعلوم</h1>
        <p className="mt-2 text-sm text-slate-600">معرف التجربة: {id}</p>
      </header>
      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4 text-sm">اسم الطالب: <span className="text-slate-400">سيتم إدخاله هنا</span></div>
        <div className="rounded-xl border border-slate-200 p-4 text-sm">الصف: <span className="text-slate-400">سيتم إدخاله هنا</span></div>
      </section>
      <button
        type="button"
        onClick={() => window.print()}
        className="no-print mt-8 w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-extrabold text-white"
      >
        طباعة / حفظ PDF
      </button>
    </article>
  );
}
