import { seedExperiments } from "@/data/seedExperiments";
import { LabWorkspace } from "@/components/Lab/LabWorkspace";

export function generateStaticParams() {
  return seedExperiments.map((experiment) => ({ id: experiment.id }));
}

export default async function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const experiment = seedExperiments.find((item) => item.id === id);
  if (!experiment) {
    return <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">التجربة المطلوبة غير موجودة.</div>;
  }
  return <LabWorkspace experiment={experiment} />;
}
