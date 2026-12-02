import { ReportPageClient } from "@/components/Report/ReportPageClient";
import { seedExperiments } from "@/data/seedExperiments";

export function generateStaticParams() {
  return seedExperiments.map((experiment) => ({ id: experiment.id }));
}

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReportPageClient id={id} />;
}
