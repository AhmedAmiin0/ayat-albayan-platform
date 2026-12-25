import type { TaughtChild } from '@ab/client-core';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';

/** The children the draft is for: the picked students, else the one typed in on the lead path. */
export const childrenOf = (
  draft: Pick<BookingDraft, 'students' | 'newStudent'>,
): readonly TaughtChild[] =>
  draft.students.length > 0 ? draft.students : [{ gender: draft.newStudent?.gender }];
