import type { LabSession } from "@/types/labSession";
import { readBrowserSnapshot, writeBrowserSnapshot } from "@/lib/storage/browserStore";
import { labSessionSchema } from "@/lib/validation/storageSchemas";

export function labSessionKey(experimentId: string) {
  return `virtual-lab.session.${experimentId}`;
}

export function readLabSessionSnapshot(experimentId: string) {
  return readBrowserSnapshot(labSessionKey(experimentId));
}

export function parseLabSession(snapshot: string): LabSession | undefined {
  if (!snapshot) return undefined;
  return labSessionSchema.parse(JSON.parse(snapshot));
}

export function updateLabSession(
  experimentId: string,
  update: (previous: LabSession | undefined) => LabSession,
) {
  const previous = parseLabSession(readLabSessionSnapshot(experimentId));
  const next = update(previous);
  writeBrowserSnapshot(labSessionKey(experimentId), JSON.stringify(next));
}
