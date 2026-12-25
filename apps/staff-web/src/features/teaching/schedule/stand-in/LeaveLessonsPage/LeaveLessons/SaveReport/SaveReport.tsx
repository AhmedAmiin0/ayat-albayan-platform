import { counted } from '@ab/core';
import { FormAlert, t } from '@ab/web-kit';
import { goneLine } from './save-report.helpers';
import type { SaveReportProps } from './SaveReport.types';

/** What the last save did, also for a lesson that is no longer in the list. */
export function SaveReport({ summary: { saved, gone } }: SaveReportProps) {
  if (saved + gone.length === 0) return null;
  return (
    <div className="mb-4 grid gap-2">
      {saved > 0 && (
        <p role="status" className="rounded-md bg-lapis-wash px-3 py-2.5 text-sm font-semibold">
          {counted(t.hr.standIn.web.savedCount, saved)}
        </p>
      )}
      {gone.map((lesson) => (
        <FormAlert key={lesson.lessonId}>{goneLine(lesson)}</FormAlert>
      ))}
    </div>
  );
}
