import { subscriptionStatusStyle } from '@ab/money';
import { NuqtaGlyph, t, cn } from '@ab/web-kit';
import type { ChipLesson } from '@/features/teaching/schedule/lesson/LessonChip';
import { hasClash, hasUnpaid, INK } from '@/features/teaching/schedule/lesson/chip-flags';

/** The chip's flags: a clash (R-SCH-04), an unpaid student (R-SUB-02), a pending proposal. */
export function ChipFlags({ lesson }: { lesson: ChipLesson }) {
  const unpaid = subscriptionStatusStyle.unpaid;
  return (
    <>
      {hasClash(lesson) && (
        <span className="flex items-center gap-1 text-danger">
          <NuqtaGlyph shape="struck" />
          <span>{t.schedule.needsReview}</span>
        </span>
      )}
      {hasUnpaid(lesson) && (
        <span className={cn('flex items-center gap-1', INK[unpaid.tone])}>
          <NuqtaGlyph shape={unpaid.glyph} />
          <span>{t.subscriptions.unpaidFlag}</span>
        </span>
      )}
      {Boolean(lesson.pending_proposal) && (
        <span className="flex items-center gap-1 text-act">
          <NuqtaGlyph shape="half" />
          <span>{t.schedule.hasProposal}</span>
        </span>
      )}
    </>
  );
}
