import type { ThreadView } from '@ab/shared';

export interface RatingSheetProps {
  open: boolean;
  /** The chat the rating is asked on; none draws no sheet. */
  thread: Pick<ThreadView, 'phone_e164' | 'guardian_id' | 'display_name'> | null;
  onClose: () => void;
}
