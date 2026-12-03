import { counted } from '@ab/core';
import { NuqtaGlyph, t } from '@ab/web-kit';
import type { BookedSummaryProps } from './BookedSummary.types';
import { useBookedSummary } from './use-booked-summary';

export function BookedSummary(props: BookedSummaryProps) {
  const { firstWhen } = useBookedSummary(props);
  return (
    <>
      <div role="status">
        <h2 id="booked-title" className="flex items-center gap-2 font-display text-h3 font-bold">
          <NuqtaGlyph shape="fill" className="text-ok" />
          <span>{props.kind === 'makeup' ? t.booking.makeup.booked : t.booking.booked}</span>
        </h2>
        {props.subscribed && <p className="mt-1 font-semibold text-ok">{t.subscriptions.saved}</p>}
      </div>
      {firstWhen && <p>{t.booking.firstLesson.replace('{when}', firstWhen)}</p>}
      <p className="text-sm text-ink-2 tabular-nums">
        {counted(t.schedule.lessonCount, props.lessonCount)}
      </p>
      {props.confirmationQueued && (
        <p className="text-sm text-ink-2">{t.booking.confirmationNote}</p>
      )}
    </>
  );
}
