import {
  changedLine,
  changeStandInMutation,
  standInRowOf,
  standInTeachersQuery,
} from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import type { StandInTeachers } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, t, useNow } from '@ab/web-kit';
import { useMayDecide } from '@/features/people/teachers';
import { answerOf, type StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';
import { useReaderClock } from '@/features/teaching/schedule/stand-in/use-reader-clock';
import type { StandInChangeProps } from './StandInChange.types';

const S = t.hr.standIn;
const write = changeStandInMutation(call);

const isChangeable = ({ allowed_events, starts_at }: LessonView, now: Date): boolean =>
  allowed_events.includes('reschedule') && Date.parse(starts_at) > now.getTime();

interface Chosen {
  lesson: LessonView;
  person: StandInPerson;
  /** What the list of the picker said of the lesson. */
  answer: StandInTeachers | undefined;
}

/** The lesson may have gone back to its own teacher, chosen by name. */
const doneText = ({ lesson, person, answer }: Chosen): string => {
  const is_regular = person.id === lesson.regular_teacher?.id;
  const row = standInRowOf(lesson, answer);
  const separator = t.common.listSeparator;
  const told = changedLine({ row, teacher: { ...person, is_regular }, words: S, separator });
  return `${S.change.done} ${told}`;
};

/** A stand-in may be changed or taken back as long as the lesson is to come (docs/83 §5.3). */
export function useStandInChange({ lesson, onDone }: StandInChangeProps) {
  const queryClient = useQueryClient();
  const clock = useReaderClock();
  const mayDecide = useMayDecide();
  const [open, setOpen] = useState(false);
  const regular = lesson.regular_teacher;
  const save = useMutation({
    mutationFn: (person: StandInPerson) => write.mutationFn({ lesson, teacherId: person.id }),
    onSuccess: (_moved, person) => {
      const { queryKey } = standInTeachersQuery(call, lesson.id);
      onDone(doneText({ lesson, person, answer: queryClient.getQueryData(queryKey) }));
    },
    onSettled: () =>
      Promise.all(write.staleKeys().map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
  const changeable = isChangeable(lesson, useNow()) && mayDecide;
  return {
    insteadOf: regular ? S.insteadOf.replace('{name}', regular.display_name_ar) : null,
    changeable,
    row: standInRowOf(lesson),
    isOpen: open && changeable,
    onOpen: () => setOpen(true),
    onClose: () => setOpen(false),
    onPick: (_row: unknown, person: StandInPerson) => {
      setOpen(false);
      save.mutate(person);
    },
    busy: save.isPending,
    error: save.error ? answerOf(save.error, clock).reason : null,
  };
}
