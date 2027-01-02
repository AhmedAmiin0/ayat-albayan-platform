import { lessonWhenAt } from '@ab/shared';
import type { StudentLinkLesson } from '@ab/schedule';
import { useState } from 'react';
import { Field, FormAlert, Input, t, opensAtText, useClock, useViewerTz } from '@ab/web-kit';
import { isLessonNow, windowStateAt } from '@ab/client-core';
import { DoorButton } from '@/features/teaching/classroom/join/DoorButton';
import { refusedText } from '@/features/teaching/classroom/join/refused-window';

interface Props {
  lesson: StudentLinkLesson;
  firstName: string;
  now: Date;
  pending: boolean;
  error: unknown;
  /** What the field starts with: the name typed before a page reload. */
  keptName: string;
  onJoin: (name: string) => void;
}

export function StudentLessonPanel(props: Props) {
  const { lesson, firstName, now, pending, error, keptName, onJoin } = props;
  const clock = useClock();
  const tz = useViewerTz();
  const [name, setName] = useState(keptName);
  const state = windowStateAt(lesson.window, now);
  const title = isLessonNow(lesson, now) ? t.studentLink.page.now : t.studentLink.page.next;
  const waiting =
    state === 'early'
      ? opensAtText(lesson.window.opens_at, clock.cycle, now)
      : t.classroom.closedHint;
  const refused = error === null ? null : refusedText(error, { now, cycle: clock.cycle });
  return (
    <>
      <section aria-label={title} className="grid gap-1">
        <h2 className="font-display text-h3 font-bold">{title}</h2>
        <p className="text-body">{lessonWhenAt(new Date(lesson.starts_at), { tz, ...clock })}</p>
        {lesson.teacher_name && (
          <p className="text-sm text-ink-2">
            {t.studentLink.page.with.replace('{teacher}', lesson.teacher_name)}
          </p>
        )}
      </section>
      <Field label={t.studentLink.page.name}>
        {(p) => (
          <Input
            {...p}
            value={name}
            maxLength={30}
            autoComplete="off"
            placeholder={firstName}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
      {refused !== null && <FormAlert>{refused}</FormAlert>}
      <DoorButton
        label={t.studentLink.page.enter}
        pending={pending}
        waits={state !== 'open'}
        hint={state === 'open' ? null : `${waiting} · ${t.studentLink.page.autoHint}`}
        onPress={() => onJoin(name.trim())}
      />
    </>
  );
}
