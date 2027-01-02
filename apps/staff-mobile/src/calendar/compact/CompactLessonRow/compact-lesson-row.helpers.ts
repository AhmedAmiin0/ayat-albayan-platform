import type { ShownStatus } from '@ab/client-core';
import type { Tone } from '@ab/money';
import { t } from '@ab/mobile-kit';
import type { LessonStatusText } from '@/core/ui/feedback/lesson-status';
import type { RowWord } from './CompactLessonRow.types';

interface WordsInput {
  status: ShownStatus;
  running: boolean;
  hideStatus: boolean;
  /** The viewer's own word for the lesson, in place of its status. */
  own?: { label: string; tone: Tone } | null;
  text: Pick<LessonStatusText, 'word' | 'label' | 'look'>;
}

/** A running confirmed lesson shows only «running»; one still to confirm keeps its status too. */
const showsStatus = ({ running, status }: WordsInput): boolean =>
  !running || status !== 'confirmed';

const stateWord = ({ own, text, status }: WordsInput): RowWord =>
  own
    ? { word: own.label, tone: own.tone }
    : { word: text.word(status), tone: text.look(status).tone };

/** The row's end: «running» while it runs, then its status word unless a status pill hides it. */
export function rowWords(o: WordsInput): RowWord[] {
  const live: RowWord[] = o.running ? [{ word: t.lessons.sheet.live, tone: 'ok' }] : [];
  const status = showsStatus(o) && !o.hideStatus;
  return [...live, ...(status ? [stateWord(o)] : [])];
}

/** What the reader hears for the row's state, the status in its full word. */
export function rowSpoken(o: WordsInput): string {
  const live = o.running ? [t.lessons.sheet.live] : [];
  const status = showsStatus(o) ? [o.own?.label ?? o.text.label(o.status)] : [];
  return [...live, ...status].join(' · ');
}
