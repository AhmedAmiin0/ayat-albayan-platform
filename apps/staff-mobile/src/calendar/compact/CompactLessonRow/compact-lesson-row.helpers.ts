import type { ShownStatus } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import type { LessonStatusText } from '@/core/ui/feedback/lesson-status';
import type { RowWord } from './CompactLessonRow.types';

interface WordsInput {
  status: ShownStatus;
  running: boolean;
  hideStatus: boolean;
  text: Pick<LessonStatusText, 'word' | 'label' | 'look'>;
}

/** A running confirmed lesson shows only «running»; one still to confirm keeps its status too. */
const showsStatus = ({ running, status }: WordsInput): boolean =>
  !running || status !== 'confirmed';

/** The row's end: «running» while it runs, then its status word unless a status pill hides it. */
export function rowWords(o: WordsInput): RowWord[] {
  const live: RowWord[] = o.running ? [{ word: t.lessons.sheet.live, tone: 'ok' }] : [];
  const status = showsStatus(o) && !o.hideStatus;
  const own = { word: o.text.word(o.status), tone: o.text.look(o.status).tone };
  return [...live, ...(status ? [own] : [])];
}

/** What the reader hears for the row's state, the status in its full word. */
export function rowSpoken(o: WordsInput): string {
  const live = o.running ? [t.lessons.sheet.live] : [];
  const status = showsStatus(o) ? [o.text.label(o.status)] : [];
  return [...live, ...status].join(' · ');
}
