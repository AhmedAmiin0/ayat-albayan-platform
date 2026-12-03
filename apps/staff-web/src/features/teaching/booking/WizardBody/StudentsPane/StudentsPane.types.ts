import type { RouteOwner } from '@ab/catalog';
import type { NewStudentDraft } from '@/features/teaching/booking/steps/who/new-student';
import type { LeadStudentStepProps } from '@/features/teaching/booking/steps/who/LeadStudentStep';

export type LeadStudentChange = Parameters<LeadStudentStepProps['onChange']>[0];

export interface StudentsPaneState {
  mode: RouteOwner;
  leadPath: boolean;
  lead: NewStudentDraft;
  onLead: (change: LeadStudentChange) => void;
}
