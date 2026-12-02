import { ReportPageClient } from "@/components/Report/ReportPageClient";
import { seedExperiments } from "@/data/seedExperiments";
import { Suspense } from "react";

export function generateStaticParams() {
  return seedExperiments.map((experiment) => ({ id: experiment.id }));
}

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="rounded-lg bg-white p-10 text-center">جارٍ تجهيز التقرير...</div>}>
      <ReportPageContent params={params} />
    </Suspense>
  );
}

async function ReportPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const experiment = seedExperiments.find((item) => item.id === id);
  return <ReportPageClient id={id} initialExperiment={experiment} />;
}
