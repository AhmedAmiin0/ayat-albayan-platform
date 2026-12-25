import { counted } from '@ab/core';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { girlsNote, studentNames, teacherFacts } from '@/teaching/stand-in/leave-words';
import type { Candidate } from '@/teaching/stand-in/leave-words.types';
import type { ChoicePanelProps } from '@/teaching/stand-in/LeaveScreen/LessonDecision/ChoicePanel/ChoicePanel.types';
import type { StandInChoiceView, TeacherOption } from './StandInChoice.types';

const M = t.hr.phone.lessons;

/** The best few are enough for nearly every lesson; the rest come on request. */
const SHOWN = 4;

export function useStandInChoice(props: ChoicePanelProps): StandInChoiceView {
  const { row, candidates, draft, onChange } = props;
  const [all, setAll] = useState(false);
  const { list, count } = candidates;
  const shown = all ? list : list.slice(0, SHOWN);
  const names = studentNames(row);
  const optionOf = (teacher: Candidate): TeacherOption => ({
    teacher,
    facts: teacherFacts(teacher, names),
    tag: teacher.id === row.proposed?.id ? M.suggested : undefined,
    selected: teacher.id === draft.teacherId,
    choose: () => onChange({ teacherId: teacher.id }),
  });
  return {
    options: shown.map(optionOf),
    available: count === null ? null : counted(M.available, count),
    note: girlsNote(row),
    more: shown.length < list.length ? () => setAll(true) : null,
  };
}
