import type { RefObject } from 'react';
import type { ImportOutcome } from '@/features/people/staff/records/StaffPage/StaffActions/ExistingDialog/ExistingDialog.types';

export interface OutcomeProps {
  outcome: ImportOutcome;
  /** Takes the focus, which the list it replaces had. */
  said: RefObject<HTMLParagraphElement | null>;
}
