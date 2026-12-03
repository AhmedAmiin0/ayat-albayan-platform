import { useServerNow } from '@ab/client-core';
import { zonedPartsIn } from '@ab/time';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { clockDir, t, useClock } from '@ab/web-kit';
import { timeOptions } from '@/features/people/teachers';
import { lessonErrorText, LESSONS_KEY } from '@/features/teaching/schedule';
import { proposeLesson } from '@/features/teaching/teacher/api';
import { formClass, proposeBody } from './propose-form';
import type { ProposeFormProps } from './ProposeForm.types';

/** Date and time in the teacher's zone, never free text (rule 6); the admin checks conflicts. */
export function useProposeForm({ lesson, tz, onBack, onDone, bare }: ProposeFormProps) {
  const queryClient = useQueryClient();
  const now = useServerNow();
  const clock = useClock();
  const start = zonedPartsIn(new Date(lesson.starts_at), tz);
  const [date, setDate] = useState(start.date);
  const [time, setTime] = useState(start.time);
  const [note, setNote] = useState('');
  const send = useMutation({
    mutationFn: () => proposeLesson({ id: lesson.id, body: proposeBody({ date, time, note, tz }) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
      onDone(t.teacherDash.propose.sent);
    },
    // A 409 proposal_pending: re-read, so the card stops offering it before the 30 s poll.
    onError: () => queryClient.invalidateQueries({ queryKey: LESSONS_KEY }),
  });
  return {
    className: formClass(bare),
    titled: !bare,
    when: {
      today: zonedPartsIn(now, tz).date,
      date,
      setDate,
      time,
      setTime,
      dir: clockDir(clock),
      times: timeOptions(time),
    },
    note,
    setNote,
    error: send.isError ? lessonErrorText(send.error) : null,
    canSubmit: Boolean(date) && !send.isPending,
    onBack,
    onSubmit: (e: { preventDefault: () => void }) => {
      e.preventDefault();
      send.mutate();
    },
  };
}
