import { FormAlert, t } from '@ab/web-kit';
import { TeacherFilters } from './TeacherFilters';
import { TeacherOption } from './TeacherOption';
import type { TeacherStepProps } from './TeacherStep.types';
import { useTeacherStep } from './use-teacher-step';

/** A teacher without weekly availability is shown unavailable with the reason, never hidden. */
export function TeacherStep(props: TeacherStepProps) {
  const v = useTeacherStep(props);
  return (
    <div className="grid gap-4">
      {v.isLastTrials && <p className="text-xs text-ink-2">{t.trialDate.lastTeacher}</p>}
      <TeacherFilters draft={props.draft} showsGender={v.showsGender} onChange={v.patch} />
      {v.note && <p className="rounded-md bg-sunk px-3.5 py-2.5 text-sm">{v.note}</p>}
      {v.isError && <FormAlert>{t.common.error}</FormAlert>}
      {v.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
      {v.empty && <p className="text-sm text-ink-2">{v.empty}</p>}
      {v.data && v.data.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{t.booking.pickTeacher}</legend>
          <ul className="grid gap-2 sm:grid-cols-2">
            {v.data.map((option) => (
              <li key={option.id}>
                <TeacherOption
                  option={option}
                  checked={props.draft.teacher?.id === option.id}
                  onPick={() => v.patch({ teacher: option })}
                />
              </li>
            ))}
          </ul>
        </fieldset>
      )}
    </div>
  );
}
