import { Sheet, t } from '@ab/mobile-kit';
import { SendRating } from '@/inbox/rating/SendRating';
import type { RatingSheetProps } from './RatingSheet.types';

/** The rating request out of the message column: its confirm and its result, in a sheet. */
export function RatingSheet({ open, thread, onClose }: RatingSheetProps) {
  if (thread === null) return null;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="rating-sheet"
      label={t.inbox.rating.send}
      title={t.inbox.rating.send}
    >
      <SendRating thread={thread} />
    </Sheet>
  );
}
