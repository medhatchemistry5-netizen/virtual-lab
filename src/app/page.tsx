import { ExperimentLibrary } from "@/components/Lab/ExperimentLibrary";
import { seedExperiments } from "@/data/seedExperiments";

export default function Home() {
  return <ExperimentLibrary experiments={seedExperiments} />;
}
