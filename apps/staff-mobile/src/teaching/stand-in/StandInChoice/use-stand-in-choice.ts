import { counted } from '@ab/core';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { girlsNote, teacherFacts } from '@/teaching/stand-in/leave-words';
import type { Candidate } from '@/teaching/stand-in/leave-words.types';
import type { StandInChoiceProps, StandInChoiceView, TeacherOption } from './StandInChoice.types';

const M = t.hr.phone.lessons;

/** The best few are enough for nearly every lesson; the rest come on request. */
const SHOWN = 4;

export function useStandInChoice(props: StandInChoiceProps): StandInChoiceView {
  const { row, candidates, teacherId, onChoose } = props;
  const [all, setAll] = useState(false);
  const { list, count } = candidates;
  const shown = all ? list : list.slice(0, SHOWN);
  const optionOf = (teacher: Candidate): TeacherOption => ({
    teacher,
    facts: teacherFacts(teacher, row),
    tag: teacher.id === props.suggestedId ? M.suggested : undefined,
    selected: teacher.id === teacherId,
    choose: () => onChoose(teacher.id),
  });
  return {
    options: shown.map(optionOf),
    available: count === null ? null : counted(M.available, count),
    note: girlsNote(row),
    more: shown.length < list.length ? () => setAll(true) : null,
  };
}
