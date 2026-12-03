import { apiErrorCode } from '@ab/client-core';
import type { BookingResult } from '@ab/schedule';
import type { StudentRef } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { duplicateCandidates } from '@/features/people/students';
import { conflictsOf } from '@/features/teaching/schedule';
import { createBooking } from '@/features/teaching/booking/api';
import { toBookingRequest, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import { useBookingMode, useCourseHeld } from '@/features/teaching/booking/mode';
import { refreshBooked } from '@/features/teaching/booking/steps/review/refresh-booked';
import {
  isSeriesClean,
  useSeriesCheck,
} from '@/features/teaching/booking/steps/review/SeriesCheck';
import { refusalOf, reviewBlocks, seriesBlocked } from './review-flags';
import type { ReviewStepProps, ReviewStepState } from './ReviewStep.types';

function useBook(draft: BookingDraft, onBooked: (result: BookingResult) => void) {
  const queryClient = useQueryClient();
  const mode = useBookingMode();
  const held = useCourseHeld();
  const book = useMutation({
    mutationFn: (override?: string) => {
      const body = toBookingRequest(draft, override);
      if (!body) throw new Error('incomplete draft');
      return createBooking(body, mode, draft.course?.hold === true);
    },
    onSuccess: async (result) => {
      await refreshBooked(queryClient);
      if (result) onBooked(result);
      else held?.();
    },
  });
  return { book, mode };
}

export function useReviewStep(props: ReviewStepProps): ReviewStepState {
  const { draft, onPatch } = props;
  const { book, mode } = useBook(draft, props.onBooked);
  // Only a course checks here (the admin's 409 lists clashes), so the link never re-checks.
  const course = draft.course !== null;
  const series = useSeriesCheck(draft, course);
  const clean = isSeriesClean(series);
  const conflicts = conflictsOf(book.error);
  const duplicates = duplicateCandidates(book.error);
  const blocks = { conflicts: conflicts !== null, duplicates: duplicates !== null };
  const blocked = seriesBlocked(course, series.check, clean);
  const restart = (patch: Partial<BookingDraft>) => {
    book.reset();
    onPatch(patch);
  };
  return {
    mode,
    course,
    teacherTz: draft.teacher?.tz,
    series,
    pending: book.isPending,
    error: book.error,
    conflicts,
    duplicates,
    ...refusalOf(apiErrorCode(book.error)),
    ...reviewBlocks({ ...blocks, isError: book.isError, course, blocked }),
    submitDisabled: book.isPending || (course && !clean),
    onOverride: mode === 'admin' && !course ? (reason) => book.mutate(reason) : undefined,
    onSubmit: () => book.mutate(undefined),
    onUseStudent: (s: StudentRef) =>
      restart({ students: [{ id: s.id, name: s.name, code: s.code }] }),
    onNewStudent: () => restart({ force: true }),
    // The past start is dropped first, so next cannot lead back to the same refusal.
    onPastSlot: () => {
      onPatch({ startsAt: null, extra: [] });
      props.onChangeSlot();
    },
    onFixInvoice: () => {
      book.reset();
      props.onInvoice();
    },
  };
}
