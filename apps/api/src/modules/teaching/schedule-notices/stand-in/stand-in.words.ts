import { ar } from '@/common/infra/i18n/server-text';
import type { PushText } from '@/common/push/expo/expo-push';
import type { DecidedLesson, Hearer, News } from './stand-in.types';

/** `holder`: the lesson's teacher from now on; `first`: the one who held it until now. */
const WORDS: Record<News, () => Partial<Record<Hearer, PushText>>> = {
  stand_in: () => {
    const { family, newTeacher, firstTeacher } = ar.hr.standIn.notice;
    return { family, holder: newTeacher, first: firstTeacher };
  },
  stand_in_moved: () => {
    const { familyMoved, newTeacher, firstTeacher } = ar.hr.standIn.notice;
    return { family: familyMoved, holder: newTeacher, first: firstTeacher };
  },
  given_back: () => {
    const { notice, givenBack } = ar.hr.standIn;
    return { family: givenBack.family, holder: notice.kept, first: givenBack.standIn };
  },
  given_back_moved: () => {
    const { familyMoved, holderMoved, standIn } = ar.hr.standIn.givenBack;
    return { family: familyMoved, holder: holderMoved, first: standIn };
  },
  kept: () => ({ holder: ar.hr.standIn.notice.kept }),
};

const newsOf = ({ change, lesson }: DecidedLesson): News => {
  if (change.kind === 'lesson_kept') return 'kept';
  const news = lesson.stand_in_for ? 'stand_in' : 'given_back';
  const sameHour = Date.parse(change.fromStartsAt) === Date.parse(lesson.starts_at);
  return sameHour ? news : `${news}_moved`;
};

/** What each side reads; a side without words is not told. */
export const wordsOf = (decided: DecidedLesson) => WORDS[newsOf(decided)]();
