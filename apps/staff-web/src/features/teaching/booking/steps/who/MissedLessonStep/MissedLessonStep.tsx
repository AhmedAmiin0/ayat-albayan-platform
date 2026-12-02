import { FormAlert, RequiredMark, t } from '@ab/web-kit';
import { MissedOption } from './MissedOption';
import type { MissedLessonStepProps } from './MissedLessonStep.types';
import { useMissedLessonStep } from './use-missed-lesson-step';

/** Missed chargeable lessons of the last 60 days without a makeup (R-SCH-10); sets length. */
export function MissedLessonStep(props: MissedLessonStepProps) {
  const s = useMissedLessonStep(props);
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-semibold">
        {t.booking.makeup.pickMissed}
        <RequiredMark />
      </legend>
      {s.list.isError && <FormAlert>{t.common.error}</FormAlert>}
      {s.list.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
      {s.empty && <p className="text-sm text-ink-2">{s.empty}</p>}
      {s.missing && <p className="text-sm text-ink-2">{t.booking.makeup.noneForLesson}</p>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {s.list.data?.map((c) => (
          <MissedOption
            key={c.lesson_id}
            candidate={c}
            picked={props.draft.missed?.lessonId === c.lesson_id}
            when={s.clock}
            tz={props.draft.tz}
            onPick={s.pick}
          />
        ))}
      </ul>
    </fieldset>
  );
}
