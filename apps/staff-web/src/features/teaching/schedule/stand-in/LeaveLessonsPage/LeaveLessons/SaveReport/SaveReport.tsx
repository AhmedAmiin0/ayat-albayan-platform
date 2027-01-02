import { counted } from '@ab/core';
import { cn, FormAlert, t } from '@ab/web-kit';
import { goneLine, untoldLine } from './save-report.helpers';
import type { SaveReportProps } from './SaveReport.types';

/** What the last save did, also for a lesson that is no longer in the list. */
export function SaveReport({ summary: { saved, untold, gone }, ref }: SaveReportProps) {
  const says = saved + gone.length > 0;
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={t.hr.standIn.web.title}
      className={cn('grid gap-2 rounded-md', says ? 'mb-4' : 'outline-none')}
    >
      {saved > 0 && (
        <p role="status" className="rounded-md bg-lapis-wash px-3 py-2.5 text-sm font-semibold">
          {counted(t.hr.standIn.web.savedCount, saved)}
        </p>
      )}
      {untold.map((lesson) => (
        <FormAlert key={lesson.lessonId}>{untoldLine(lesson)}</FormAlert>
      ))}
      {gone.map((lesson) => (
        <FormAlert key={lesson.lessonId}>{goneLine(lesson)}</FormAlert>
      ))}
    </section>
  );
}
