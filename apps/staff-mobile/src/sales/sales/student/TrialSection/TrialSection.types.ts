import type { SalesStudentDetails, SalesTrialLesson } from '@ab/shared';

export type TrialStudent = Pick<
  SalesStudentDetails['student'],
  'id' | 'name' | 'status' | 'program'
>;

export interface TrialSectionProps {
  trial: readonly SalesTrialLesson[] | undefined;
  student: TrialStudent | null;
}
