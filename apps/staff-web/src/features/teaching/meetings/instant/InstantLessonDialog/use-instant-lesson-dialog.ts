import type { Duration } from '@ab/catalog';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { bookingTeachersQuery } from '@/features/teaching/booking';
import { startInstant } from '@/features/teaching/classroom';
import { conflictsOf } from '@/features/teaching/schedule';
import {
  DEFAULT_DURATION,
  draftProblem,
  instantBody,
  type InstantDraft,
  type MeetingStudent,
} from '@/features/teaching/meetings/instant/instant-form';
import type { InstantLessonDialogProps } from './InstantLessonDialog.types';

const EMPTY: InstantDraft = {
  students: [],
  teacherId: '',
  durationMin: DEFAULT_DURATION,
  reason: '',
};

function useDraft() {
  const [draft, setDraft] = useState<InstantDraft>(EMPTY);
  const edit = (patch: Partial<InstantDraft>) => setDraft({ ...draft, ...patch });
  return {
    draft,
    onStudents: (students: readonly MeetingStudent[]) => edit({ students }),
    onTeacher: (teacherId: string) => edit({ teacherId }),
    onDuration: (durationMin: Duration) => edit({ durationMin }),
    onReason: (reason: string) => edit({ reason }),
  };
}

export function useInstantLessonDialog({ onStarted }: InstantLessonDialogProps) {
  const d = useDraft();
  const [requestId] = useState(() => crypto.randomUUID());
  const [tried, setTried] = useState(false);
  const program = d.draft.students[0]?.program;
  const teachers = useQuery({
    ...bookingTeachersQuery({ program: program ?? 'quran', gender: null }),
    enabled: program !== undefined,
  });
  const start = useMutation({ mutationFn: startInstant, onSuccess: (r) => onStarted(r.lessonId) });
  const conflicts = conflictsOf(start.error);
  const clashed = conflicts !== null;
  const problem = draftProblem(d.draft, clashed);
  const shown = tried ? problem : null;
  return {
    ...d,
    hasProgram: program !== undefined,
    teachers: teachers.data ?? [],
    conflicts,
    shown,
    pending: start.isPending,
    failed: start.isError && !clashed,
    submit: () => {
      setTried(true);
      if (!problem) start.mutate(instantBody(d.draft, { clashed, requestId }));
    },
  };
}
