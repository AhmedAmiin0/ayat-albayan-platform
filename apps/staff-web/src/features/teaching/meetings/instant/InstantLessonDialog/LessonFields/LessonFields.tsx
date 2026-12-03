import type { Duration } from '@ab/catalog';
import { Field, Select, t, teacherLabel } from '@ab/web-kit';
import { DURATION_OPTIONS } from './duration-options';
import type { LessonFieldsProps } from './LessonFields.types';

/** The teacher and the length of the instant lesson. */
export function LessonFields(props: LessonFieldsProps) {
  const { onTeacher, onDuration } = props;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label={t.meetings.teacher}
        required
        {...(props.teacherMissing && { error: t.meetings.noTeacher })}
      >
        {(p) => (
          <Select
            {...p}
            value={props.teacherId}
            disabled={!props.hasProgram}
            onChange={(e) => onTeacher(e.target.value)}
          >
            <option value="">{t.meetings.pickTeacher}</option>
            {props.teachers.map((x) => (
              <option key={x.id} value={x.id}>
                {teacherLabel(x)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.meetings.duration} required>
        {(p) => (
          <Select
            {...p}
            value={String(props.durationMin)}
            onChange={(e) => onDuration(Number(e.target.value) as Duration)}
          >
            {DURATION_OPTIONS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  );
}
