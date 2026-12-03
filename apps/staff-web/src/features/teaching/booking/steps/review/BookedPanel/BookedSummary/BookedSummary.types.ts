import type { BookingKind } from '@/features/teaching/booking/draft/contract';

export interface BookedSummaryProps {
  kind: BookingKind | undefined;
  subscribed: boolean;
  /** The first lesson's start, shown in the family's zone. */
  firstAt: string | undefined;
  tz: string;
  lessonCount: number;
  /** A WhatsApp confirmation was queued. */
  confirmationQueued: boolean;
}
