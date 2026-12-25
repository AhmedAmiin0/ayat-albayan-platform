import { QueryState, t } from '@ab/web-kit';
import { TouchedCounts } from './TouchedCounts';
import type { TouchedLessonsProps } from './TouchedLessons.types';

/** The lessons in the chosen days, read before anything is saved (docs/81 §5.1). */
export function TouchedLessons({ read, act, tz }: TouchedLessonsProps) {
  const W = t.hr.standIn.web.touched;
  return (
    <section
      aria-label={W.title}
      aria-live="polite"
      className="rounded-md bg-act-soft px-4 py-3 text-sm"
    >
      <QueryState query={read} loading={<p>{W.reading}</p>} error={<p>{W.failed}</p>}>
        {(touched) => <TouchedCounts touched={touched} act={act} tz={tz} />}
      </QueryState>
    </section>
  );
}
