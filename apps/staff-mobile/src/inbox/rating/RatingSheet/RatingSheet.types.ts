import type { ThreadView } from '@ab/shared';

export interface RatingSheetProps {
  open: boolean;
  thread: Pick<ThreadView, 'phone_e164' | 'guardian_id' | 'display_name'>;
  onClose: () => void;
}
