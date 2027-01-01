import { useState } from 'react';
import { teacherListKind } from './teacher-list';
import type { TeacherListKind } from './teacher-list.schemas';
import type { TeacherListAnswer, TeacherListHead } from './teacher-list.types';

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
const wantsWoman = ({ isLeftOut, asked }: TeacherListAnswer): boolean =>
  asked === 'female' || (isLeftOut && asked !== 'male');

const missesWoman = (answer: TeacherListAnswer): boolean => isEmpty(answer) && wantsWoman(answer);

/** Nobody at all for a girl: a wish for the teacher's gender would not help. */
const isPastWishing = (answer: TeacherListAnswer): boolean =>
  answer.isLeftOut && !answer.asked && isEmpty(answer);

// A wish for a man made before the girl was added has to stay in sight to be taken back.
const isWishable = (kind: TeacherListKind | null, { asked }: TeacherListAnswer): boolean =>
  kind !== null && (kind !== 'women_only' || asked === 'male');

export function useTeacherList(answer: TeacherListAnswer): TeacherListHead {
  const kind = useListKind(answer);
  const saysWhy = kind === 'women_only' && !isEmpty(answer);
  return {
    showsGender: isWishable(kind, answer) && !isPastWishing(answer),
    note: saysWhy ? answer.words.listNote : undefined,
    nobody: missesWoman(answer) ? answer.words.nobody : undefined,
  };
}
