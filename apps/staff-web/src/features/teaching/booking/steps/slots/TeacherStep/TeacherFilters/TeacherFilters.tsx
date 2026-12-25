import { SegmentedControl, t } from '@ab/web-kit';
import { GENDER_CHIPS, genderPatch, PROGRAM_CHIPS } from './teacher-filters.helpers';
import type { TeacherFiltersProps } from './TeacherFilters.types';

/** Another program or gender lists other teachers, so the picked one goes. */
export function TeacherFilters({ draft, showsGender, onChange }: TeacherFiltersProps) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="grid gap-1.5">
        <span aria-hidden="true" className="text-xs font-semibold text-ink-2">
          {t.booking.program}
        </span>
        <SegmentedControl
          label={t.booking.program}
          className="flex-wrap"
          options={PROGRAM_CHIPS}
          value={draft.program}
          onChange={(program) => onChange({ program, teacher: null })}
        />
      </div>
      {showsGender && (
        <div className="grid gap-1.5">
          <span aria-hidden="true" className="text-xs font-semibold text-ink-2">
            {t.booking.genderPref}
          </span>
          <SegmentedControl
            label={t.booking.genderPref}
            className="flex-wrap"
            options={GENDER_CHIPS}
            value={draft.genderPref ?? 'any'}
            onChange={(next) => onChange(genderPatch(next))}
          />
        </div>
      )}
    </div>
  );
}
