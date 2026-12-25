import { DURATIONS, type Duration } from '@ab/catalog';
import { isGenderRefusal } from '@ab/client-core';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Button,
  Dialog,
  Field,
  FormAlert,
  Input,
  Select,
  t,
  useClock,
  useViewerTz,
} from '@ab/web-kit';
import { useTeachersForAll } from '@/features/teaching/booking/steps/slots/use-teachers-for-all';
import { startInstant } from '@/features/teaching/classroom/api/meetings-api';
import { conflictText } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import { conflictsOf } from '@/features/teaching/schedule';
import { DEFAULT_DURATION, draftProblem, instantBody, type InstantDraft } from './instant-form';
import { InstantTeacherField } from './InstantTeacherField';
import { MeetingStudentPicker } from '@/features/teaching/meetings/MeetingStudentPicker';

interface Props {
  onClose: () => void;
  /** The lesson was created: go into its room. */
  onStarted: (lessonId: string) => void;
}

const durations: Record<string, string> = t.enums.duration;

/** Starts now with the room open; a 409 clash lets the admin start anyway with a reason. */
export function InstantLessonDialog({ onClose, onStarted }: Props) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const [typed, setTyped] = useState<InstantDraft>({ students: [], teacherId: '', durationMin: DEFAULT_DURATION, reason: '' });
  const [requestId] = useState(() => crypto.randomUUID());
  const [tried, setTried] = useState(false);
  const { students } = typed;
  const program = students[0]?.program;
  const { data } = useTeachersForAll({ children: students, program: program ?? 'quran', gender: null });
  const teachers = program ? data : undefined;
  // Another student may leave the picked teacher out: then nobody is picked.
  const teacherId = teachers?.find((x) => x.id === typed.teacherId)?.id ?? '';
  const draft = { ...typed, teacherId };
  // From what was typed, not from the draft: its teacher is empty while a list loads.
  const change = (part: Partial<InstantDraft>) => setTyped((old) => ({ ...old, ...part }));
  const start = useMutation({ mutationFn: startInstant, onSuccess: (r) => onStarted(r.lessonId) });
  const conflicts = conflictsOf(start.error);
  const clashed = conflicts !== null;
  const problem = draftProblem(draft, clashed);
  const failed = isGenderRefusal(start.error) ? t.genderRule.refused : t.meetings.error;
  const submit = () => {
    setTried(true);
    if (!problem) start.mutate(instantBody(draft, { clashed, requestId }));
  };
  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>{t.common.cancel}</Button>
      <Button type="button" disabled={start.isPending} onClick={submit}>
        {start.isPending ? t.meetings.starting : t.meetings.start}
      </Button>
    </>
  );
  return (
    <Dialog
      title={t.meetings.dialogTitle}
      description={t.meetings.dialogHint}
      onClose={onClose}
      actions={actions}
    >
      <div className="grid gap-5">
        <MeetingStudentPicker
          picked={draft.students}
          onPicked={(picked) => change({ students: picked })}
        />
        {tried && problem === 'students' && <FormAlert>{t.meetings.noStudents}</FormAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <InstantTeacherField
            teachers={teachers}
            disabled={!program}
            error={tried && problem === 'teacher' ? t.meetings.noTeacher : undefined}
            value={teacherId}
            onChange={(picked) => change({ teacherId: picked })}
          />
          <Field label={t.meetings.duration} required>
            {(p) => (
              <Select
                {...p}
                value={String(draft.durationMin)}
                onChange={(e) => change({ durationMin: Number(e.target.value) as Duration })}
              >
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {durations[String(d)] ?? d}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        {clashed && (
          <div className="grid gap-2">
            <FormAlert>{t.meetings.conflict}</FormAlert>
            <ul className="grid gap-1 text-sm text-ink-2">
              {conflicts.map((c) => (
                <li key={`${c.kind}-${c.startsAt}-${c.lessonId ?? ''}`}>{conflictText(c, clock)}</li>
              ))}
            </ul>
            <Field
              label={t.meetings.overrideReason}
              required
              {...(tried && problem === 'reason' && { error: t.common.required })}
            >
              {(p) => (
                <Input
                  {...p}
                  value={draft.reason}
                  onChange={(e) => change({ reason: e.target.value })}
                />
              )}
            </Field>
          </div>
        )}
        {start.isError && !clashed && <FormAlert>{failed}</FormAlert>}
      </div>
    </Dialog>
  );
}
