import { useClock, useViewerTz } from '@ab/web-kit';
import { pickedText } from '@/features/teaching/booking/steps/slots/SlotStep';
import type { BookedSummaryProps } from './BookedSummary.types';

export function useBookedSummary({ firstAt, tz }: BookedSummaryProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  return { firstWhen: firstAt ? pickedText(firstAt, tz, clock) : null };
}
