import { mayPreselect } from '@ab/client-core';
import type { KeepAnswers, KeepState, ListAnswer } from './KeepTeacher.types';

// Whether the teacher of last time is suggested for this student (R-OPEN-02).

type Lists = readonly ListAnswer[];
type Check = (answers: KeepAnswers) => boolean;

const cardIn = ({ data }: ListAnswer, id: string) => data?.find((option) => option.id === id);
const holds = (list: ListAnswer, id: string): boolean => cardIn(list, id) !== undefined;
const misses = (list: ListAnswer, id: string): boolean =>
  list.data !== undefined && !holds(list, id);
const isAnswered = (lists: Lists): boolean => lists.every(({ isFetched }) => isFetched);

const isListed: Check = ({ teacherId, hers }) => hers.some((list) => holds(list, teacherId));

/** He stays in her list under his own tag, for a person to choose. */
const isHerMan: Check = ({ teacherId, hers }) =>
  hers.some((list) => {
    const card = cardIn(list, teacherId);
    return card !== undefined && !mayPreselect(card);
  });

/** The program has the teacher, but not for her. */
const isLeftOut: Check = ({ teacherId, hers, anybody }) =>
  hers.some((list, i) => {
    const everybodys = anybody[i];
    return everybodys !== undefined && misses(list, teacherId) && holds(everybodys, teacherId);
  });

const saysWomenOnly = ({ data }: ListAnswer): boolean =>
  data?.some((card) => card.girl_list !== undefined) === true;

/** A girl's lists while the rule is on: women alone, or nobody although teachers are there. */
const isForGirl: Check = ({ hers, anybody }) =>
  hers.some(saysWomenOnly) ||
  hers.some(({ data }, i) => data?.length === 0 && (anybody[i]?.data ?? []).length > 0);

const isOpen: Check = ({ hers, anybody }) =>
  [...hers, ...anybody].some(({ data }) => data === undefined);

const hasFailed: Check = ({ hers, anybody }) =>
  [...hers, ...anybody].some(({ isError }) => isError);

// The first that holds decides; one who stands in no list at all has left. He may be
// kept, but not for a girl: nobody can tell here whether her teacher of last time was a man.
const RULES: readonly (readonly [KeepState, Check])[] = [
  ['none', isHerMan],
  ['offered', isListed],
  ['none', isLeftOut],
  ['loading', ({ hers, anybody }) => !isAnswered([...hers, ...anybody])],
  ['failed', hasFailed],
  ['loading', isOpen],
  ['none', isForGirl],
];

export const keepState = (answers: KeepAnswers): KeepState =>
  RULES.find(([, isSo]) => isSo(answers))?.[0] ?? 'offered';

/** One who left the academy is missing too: only the lists for anybody tell the two apart. */
export const asksAnybody = (hers: Lists, teacherId: string): boolean =>
  isAnswered(hers) &&
  hers.some((list) => misses(list, teacherId)) &&
  !hers.some((list) => holds(list, teacherId));
