import type {
  DayErrors,
  DraftPatch,
} from '@/features/people/teachers/time-off/TimeOffDialog/TimeOffDialog.types';
import type { TimeOffDraft } from '@/features/people/teachers/time-off/time-off';

export interface TimeOffFieldsProps {
  draft: TimeOffDraft;
  errors: DayErrors;
  onChange: (patch: DraftPatch) => void;
}
