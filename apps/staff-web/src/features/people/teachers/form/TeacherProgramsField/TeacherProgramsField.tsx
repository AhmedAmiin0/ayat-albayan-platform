import { PROGRAMS } from '@ab/catalog';
import { t } from '@ab/web-kit';
import { toggledPrograms } from './toggled-programs';
import type { TeacherProgramsFieldProps } from './TeacherProgramsField.types';

/** The programs a teacher teaches, as checkboxes. */
export function TeacherProgramsField({ form, set }: TeacherProgramsFieldProps) {
  return (
    <fieldset className="grid content-start gap-1.5">
      <legend className="mb-1.5 text-xs font-semibold text-ink-2">{t.teachers.programs}</legend>
      <div className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-2">
        {PROGRAMS.map((p) => (
          <label key={p} className="flex min-h-11 items-center gap-2 text-sm sm:min-h-0">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={form.programs.includes(p)}
              onChange={(e) => set('programs', toggledPrograms(form.programs, p, e.target.checked))}
            />
            {t.enums.program[p]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
