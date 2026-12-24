import { counted } from '@ab/core';
import { FormAlert, t } from '@ab/web-kit';
import type { SaveReportProps } from './SaveReport.types';

/** What the last save did, also for a lesson that is no longer in the list. */
export function SaveReport({ summary }: SaveReportProps) {
  const W = t.hr.standIn.web;
  return (
    <div className="mb-4 grid gap-2">
      {summary.saved > 0 && (
        <p role="status" className="rounded-md bg-lapis-wash px-3 py-2.5 text-sm font-semibold">
          {counted(W.savedCount, summary.saved)}
        </p>
      )}
      {summary.gone.map(({ lessonId, student, when, reason }) => (
        <FormAlert key={lessonId}>
          {W.notSaved
            .replace('{student}', student)
            .replace('{when}', when)
            .replace('{reason}', reason)}
        </FormAlert>
      ))}
    </div>
  );
}
