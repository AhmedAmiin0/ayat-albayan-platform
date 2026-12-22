import { Sheet, t } from '@ab/mobile-kit';
import { SendRating } from '@/inbox/rating/SendRating';
import type { RatingSheetProps } from './RatingSheet.types';
import { useRatingSheet } from './use-rating-sheet';

/** The rating request out of the message column: its confirm and its result, in a sheet. */
export function RatingSheet({ open, thread, onClose }: RatingSheetProps) {
  const send = useRatingSheet(thread?.phone_e164 ?? null);
  if (thread === null) return null;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="rating-sheet"
      label={t.inbox.rating.send}
      title={t.inbox.rating.send}
    >
      {/* A confirm opened on one chat never carries over to the next. */}
      <SendRating key={thread.phone_e164} thread={thread} send={send} />
    </Sheet>
  );
}
