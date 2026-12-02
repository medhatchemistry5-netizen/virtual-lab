import { seedExperiments } from "@/data/seedExperiments";
import { LabExperimentLoader } from "@/components/Lab/LabExperimentLoader";
import { Suspense } from "react";

export function generateStaticParams() {
  return seedExperiments.map((experiment) => ({ id: experiment.id }));
}

export default function LabPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="rounded-3xl bg-white p-12 text-center">جارٍ تجهيز المختبر...</div>}>
      <LabPageContent params={params} />
    </Suspense>
  );
}

async function LabPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const experiment = seedExperiments.find((item) => item.id === id);
  return <LabExperimentLoader id={id} initialExperiment={experiment} />;
}
