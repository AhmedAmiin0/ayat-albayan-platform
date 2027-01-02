import {
  changedLine,
  changeStandInMutation,
  invalidateKeys,
  isStandInChangeable,
  regularAwayLine,
  standInRowOf,
  standInTeachersQuery,
} from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import type { CoverTeacher } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, t, useNow } from '@ab/mobile-kit';
import { useViewerClock } from '@/core/lib/clock';
import { decisionFailure } from '@/teaching/stand-in/decision-failure';
import { useLeaveLessonsOn } from '@/teaching/stand-in/use-leave-lessons-on';
import type { StandInChangeProps } from './StandInChange.types';

const S = t.hr.standIn;
const write = changeStandInMutation(call);

const insteadOf = ({ regular_teacher: regular }: LessonView): string | null =>
  regular ? S.insteadOf.replace('{name}', regular.display_name_ar) : null;

/** The list loads once it is opened; closing it forgets who was marked. */
function useChoice(lesson: LessonView) {
  const [open, setOpen] = useState(false);
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const query = useQuery({ ...standInTeachersQuery(call, lesson.id), enabled: open });
  const list = query.data?.items ?? [];
  const close = () => {
    setOpen(false);
    setTeacherId(null);
  };
  return {
    row: standInRowOf(lesson, query.data),
    teacher: list.find(({ id }) => id === teacherId) ?? null,
    isOpen: open,
    open: () => setOpen(true),
    close,
    mark: setTeacherId,
    candidates: {
      list,
      count: query.data ? list.length : null,
      pending: query.isLoading,
      regularAway: regularAwayLine({ lesson, answer: query.data, words: S.change }),
      failed: query.isError,
      retry: () => void query.refetch(),
    },
  };
}

/** A stand-in may be changed or taken back as long as the lesson is to come (docs/83 §5.3). */
export function useStandInChange({ lesson, onDone, onLeave }: StandInChangeProps) {
  const client = useQueryClient();
  const viewer = useViewerClock();
  const choice = useChoice(lesson);
  const { row, teacher } = choice;
  const toldOf = (chosen: CoverTeacher): string =>
    changedLine({ row, teacher: chosen, words: S, separator: t.common.listSeparator });
  const save = useMutation({
    mutationFn: ({ id }: CoverTeacher) => write.mutationFn({ lesson, teacherId: id }),
    onSuccess: (_moved, chosen) => {
      choice.close();
      onDone(`${S.change.done} ${toldOf(chosen)}`);
      onLeave?.();
    },
    onSettled: () => invalidateKeys(client, write.staleKeys()),
  });
  const fresh = (then: () => void) => {
    save.reset();
    then();
  };
  const now = useNow();
  const on = useLeaveLessonsOn();
  const changeable = on && isStandInChangeable(lesson, now);
  return {
    ...choice,
    // A former refusal says nothing of the next try.
    open: () => fresh(choice.open),
    close: () => fresh(choice.close),
    insteadOf: insteadOf(lesson),
    changeable,
    isOpen: choice.isOpen && changeable,
    told: teacher && toldOf(teacher),
    failure: save.error ? decisionFailure(save.error, viewer) : null,
    saving: save.isPending,
    save: teacher ? () => save.mutate(teacher) : null,
  };
}
