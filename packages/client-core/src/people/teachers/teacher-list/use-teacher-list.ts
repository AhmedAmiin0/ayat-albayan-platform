import { useState } from 'react';
import { teacherListKind } from './teacher-list';
import type { TeacherListAnswer, TeacherListHead, TeacherListKind } from './teacher-list.types';

/**
 * How the list was made, null before the first answer. The last answer stays while the next one
 * loads and over an empty list, which doesn't say how it was made.
 */
function useListKind({ data, isPending }: TeacherListAnswer): TeacherListKind | null {
  const [last, setLast] = useState<TeacherListKind | null>(null);
  const settled = last ?? (isPending ? null : 'ordinary');
  const kind = data?.length ? teacherListKind(data) : settled;
  if (kind !== last) setLast(kind);
  return kind;
}

const isEmpty = ({ data }: TeacherListAnswer): boolean => data?.length === 0;

/** A girl's list holds women alone, whatever was wished for; a wish for a man says so itself. */
const wantsWoman = ({ isGirl, asked }: TeacherListAnswer): boolean =>
  asked === 'female' || (isGirl && asked !== 'male');

const missesWoman = (answer: TeacherListAnswer): boolean => isEmpty(answer) && wantsWoman(answer);

export function useTeacherList(answer: TeacherListAnswer): TeacherListHead {
  const kind = useListKind(answer);
  const onlyWomen = kind === 'women_only';
  // A wish for a man made before the girl was added has to stay in sight to be taken back.
  const isAskable = !onlyWomen || answer.asked === 'male';
  return {
    showsGender: kind !== null && isAskable,
    note: onlyWomen && !isEmpty(answer) ? answer.words.listNote : undefined,
    nobody: missesWoman(answer) ? answer.words.nobody : undefined,
  };
}
