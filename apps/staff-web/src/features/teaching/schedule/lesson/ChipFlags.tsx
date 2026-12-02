import { subscriptionStatusStyle, type Tone } from '@ab/money';
import { NuqtaGlyph, t, cn } from '@ab/web-kit';
import type { ChipLesson } from './LessonChip';

export const INK: Record<Tone, string> = {
  ok: 'text-ok',
  act: 'text-act',
  bad: 'text-danger',
  neutral: 'text-ink-3',
};
const unpaid = subscriptionStatusStyle.unpaid;

const hasClash = (lesson: ChipLesson): boolean => (lesson.conflicts?.length ?? 0) > 0;
const hasUnpaid = (lesson: ChipLesson): boolean => lesson.students.some((s) => s.unpaid);

/** The chip's flags: a clash (R-SCH-04), an unpaid student (R-SUB-02), a pending proposal. */
export function ChipFlags({ lesson }: { lesson: ChipLesson }) {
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
