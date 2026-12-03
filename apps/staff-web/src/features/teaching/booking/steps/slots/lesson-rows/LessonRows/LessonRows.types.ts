import type { LessonRow } from '@ab/client-core';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { LessonRowProps } from '@/features/teaching/booking/steps/slots/lesson-rows/LessonRow';

export interface LessonRowsProps {
  draft: BookingDraft;
  onChange: (patch: Pick<BookingDraft, 'startsAt' | 'extra'>) => void;
}

/** What the rows' slot read is built from. */
export interface RowsAt {
  rows: readonly LessonRow[];
  opens: string;
  now: Date;
}

/** What LessonRows renders: the rows, what they share and the admin's actions. */
export interface LessonRowsView {
  intro: string;
  failed: boolean;
  rows: readonly LessonRow[];
  ctx: LessonRowProps['ctx'];
  errorAt: (index: number) => string | undefined;
  handlersAt: (index: number) => LessonRowProps['on'];
  canAdd: boolean;
  add: () => void;
}
