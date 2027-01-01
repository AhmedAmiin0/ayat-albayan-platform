import { otherTeachersNote, stillListed } from '@ab/client-core';
import type { ProfileCourseView } from '@ab/shared';
import type { BookingTeacherOption } from '@ab/schedule';
import { Button, Field, Input, SegmentedControl, t } from '@ab/web-kit';
import { TeacherSelect } from '@/components/TeacherSelect';

export interface TeacherDraft {
  teacherId: string;
  /** Keep the course's days and times (the remaining lessons move to the new teacher only). */
  keep: boolean;
  /** Local date in the course zone. */
  from: string;
}

export interface TeacherPickStepProps {
  view: ProfileCourseView;
  teachers: readonly BookingTeacherOption[];
  draft: TeacherDraft;
  onDraft: (patch: Partial<TeacherDraft>) => void;
  today: string;
  onNext: () => void;
}

const asCard = (option: BookingTeacherOption) => ({
  ...option,
  name: option.display_name_ar,
  isOff: !option.has_availability,
});

const keepOptions = () => [
  { value: 'keep' as const, label: t.courseActions.teacher.keepDays },
  { value: 'change' as const, label: t.courseActions.teacher.changeDays },
];

const noteOver = (others: BookingTeacherOption[], made: ProfileCourseView['girl_list']) =>
  otherTeachersNote(others, {
    made,
    words: t.genderRule,
    none: t.courseActions.teacher.noTeachers,
  });

export function TeacherPickStep(props: TeacherPickStepProps) {
  const { view, teachers, draft, onDraft, today, onNext } = props;
  const words = t.courseActions;
  const current = teachers.find((x) => x.id === view.course.teacherId)?.display_name_ar ?? '—';
  const others = teachers.filter((x) => x.id !== view.course.teacherId);
  const note = noteOver(others, view.girl_list);
  // A list read again may leave the picked teacher out: then nobody is picked.
  const teacherId = stillListed(draft.teacherId, others);
  const ready = teacherId !== '' && draft.from !== '' && draft.from >= today;
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        <span className="text-ink-3">{words.teacher.current}: </span>
        <span className="font-semibold">{current}</span>
      </p>
      {others.length === 0 && <p className="text-sm text-ink-3">{note}</p>}
      <TeacherSelect
        label={words.teacher.pick}
        teachers={others.map(asCard)}
        none="—"
        value={teacherId}
        onChange={(id) => onDraft({ teacherId: id })}
      />
      <SegmentedControl
        label={words.teacher.title}
        options={keepOptions()}
        value={draft.keep ? 'keep' : 'change'}
        onChange={(v) => onDraft({ keep: v === 'keep' })}
      />
      <Field label={words.from} hint={words.fromHint}>
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            min={today}
            value={draft.from}
            onChange={(e) => onDraft({ from: e.target.value })}
          />
        )}
      </Field>
      <div className="flex justify-end border-t border-rule pt-4">
        <Button type="button" disabled={!ready} onClick={onNext}>
          {t.booking.next}
        </Button>
      </div>
    </div>
  );
}
