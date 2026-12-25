import { ROOM_CONTROL_TOPIC } from '@ab/schedule';
import type { OutLetter } from './wire.types';

/** To someone who asked for what the others already have. A mute has an addressee too. */
const isAnswer = ({ topic, to }: OutLetter): boolean =>
  to.length > 0 && topic !== ROOM_CONTROL_TOPIC;

/** Whether `newer` says everything `older` was still to say, to the same people. */
export const outdates = (newer: OutLetter, older: OutLetter): boolean =>
  isAnswer(newer) &&
  isAnswer(older) &&
  newer.topic === older.topic &&
  newer.batch !== older.batch &&
  older.to.every((identity) => newer.to.includes(identity));

const RANK = { control: 0, live: 1, holdsUpLive: 2, answer: 3 } as const;

/**
 * The next letter to send from: a mute first, then what everyone waits for, then the answers. A
 * letter never passes an older one of its topic, or a board cleared meanwhile would come back; so
 * an answer with a live letter behind it goes before the other answers.
 */
export function nextLetter<T extends OutLetter>(letters: readonly T[]): T | undefined {
  const rankOf = (letter: T): number => {
    if (letter.topic === ROOM_CONTROL_TOPIC) return RANK.control;
    if (!isAnswer(letter)) return RANK.live;
    const holdsUp = letters.some((x) => x.topic === letter.topic && !isAnswer(x));
    return holdsUp ? RANK.holdsUpLive : RANK.answer;
  };
  const oldest = letters.filter(
    ({ topic }, at) => letters.findIndex((x) => x.topic === topic) === at,
  );
  return oldest.toSorted((a, b) => rankOf(a) - rankOf(b))[0];
}
