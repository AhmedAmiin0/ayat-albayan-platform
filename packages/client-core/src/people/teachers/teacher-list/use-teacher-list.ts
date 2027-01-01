import { useState } from 'react';
import { teacherListKind } from './teacher-list';
import type { TeacherListKind } from './teacher-list.schemas';
import type { TeacherListAnswer, TeacherListHead } from './teacher-list.types';

/**
 * How the list was made; ordinary until an answer says otherwise. The last answer stays while the
 * next one loads and over an empty list, which doesn't say how it was made.
 */
function useListKind({ data }: TeacherListAnswer): TeacherListKind {
  const [last, setLast] = useState<TeacherListKind>('ordinary');
  const kind = data?.length ? teacherListKind(data) : last;
  if (kind !== last) setLast(kind);
  return kind;
}

const isEmpty = ({ data }: TeacherListAnswer): boolean => data?.length === 0;

/** The rule left every teacher out; a wish for a man is what emptied his list. */
const missesWoman = (answer: TeacherListAnswer): boolean =>
  isEmpty(answer) && answer.isLeftOut && answer.asked !== 'male';

/** Nobody at all for a girl: a wish for the teacher's gender would not help. */
const isPastWishing = (answer: TeacherListAnswer): boolean => missesWoman(answer) && !answer.asked;

// A wish for a man made before the girl was added has to stay in sight to be taken back.
const isWishable = (kind: TeacherListKind, { asked }: TeacherListAnswer): boolean =>
  kind !== 'women_only' || asked === 'male';

export function useTeacherList(answer: TeacherListAnswer): TeacherListHead {
  const kind = useListKind(answer);
  const saysWhy = kind === 'women_only' && !isEmpty(answer);
  return {
    showsGender: isWishable(kind, answer) && !isPastWishing(answer),
    note: saysWhy ? answer.words.listNote : undefined,
    nobody: missesWoman(answer) ? answer.words.nobody : undefined,
  };
}
