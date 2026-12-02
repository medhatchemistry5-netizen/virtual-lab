export interface TimedObservation {
  text: string;
  textEn?: string;
  time: string;
  stepId: string;
}

export interface LabSession {
  experimentId: string;
  studentOrGroupName: string;
  groupMembers: string[];
  grade: string;
  startedAt: string;
  updatedAt: string;
  completedStepIds: string[];
  observations: TimedObservation[];
}
