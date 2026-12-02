import Link from "next/link";
import { seedExperiments } from "@/data/seedExperiments";

export function generateStaticParams() {
  return seedExperiments.map((experiment) => ({ id: experiment.id }));
}

export default async function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <section className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)_280px]">
      <aside className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-bold text-sky-600">الهدف والسلامة</p>
        <h1 className="mt-2 text-xl font-extrabold">المختبر التفاعلي</h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">سيتم ربط خطوات هذه التجربة بمحرك المحاكاة في المرحلة التالية.</p>
      </aside>
      <div className="min-h-[520px] rounded-3xl border border-slate-800 bg-slate-900 p-5 text-white">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold">طاولة المختبر</h2>
          <span className="rounded-lg bg-slate-800 px-3 py-1 font-mono text-xs text-emerald-400">مستقر</span>
        </div>
        <div className="mt-5 grid min-h-[430px] place-items-center rounded-2xl border border-slate-700 bg-slate-800/60">
          <p className="text-sm text-slate-300">معرف التجربة: {id}</p>
        </div>
      </div>
      <aside className="rounded-3xl border border-slate-200 bg-white p-5">
        <h2 className="font-extrabold">سجل المشاهدات</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">ستظهر القراءات والملاحظات هنا عند تنفيذ المحاكاة.</p>
        <Link href={`/report/${id}`} className="mt-6 block rounded-xl bg-sky-600 px-4 py-3 text-center text-sm font-extrabold text-white">
          إنشاء التقرير
        </Link>
      </aside>
    </section>
  );
}
