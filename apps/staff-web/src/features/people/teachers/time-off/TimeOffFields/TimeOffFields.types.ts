import type { TimeOffDraft } from '@/features/people/teachers/time-off/time-off';

export interface TimeOffFieldsProps {
  draft: TimeOffDraft;
  set: (patch: Partial<TimeOffDraft>) => void;
}
