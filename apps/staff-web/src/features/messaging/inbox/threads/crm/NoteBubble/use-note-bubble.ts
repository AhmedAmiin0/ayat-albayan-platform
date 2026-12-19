import { useClock } from '@ab/web-kit';
import { t } from '@ab/web-kit';
import { clockText, fullTime } from '@/features/messaging/inbox/format';
import type { NoteBubbleProps } from './NoteBubble.types';

const N = t.crm.inbox.notes;

/** The note's head says who wrote it and that the contact never sees it. */
export function useNoteBubble({ note }: NoteBubbleProps) {
  const clock = useClock();
  const from = t.crm.inbox.screen.noteFrom.replace('{name}', note.author.name);
  return {
    head: `${from} · ${N.hidden}`,
    time: clockText(note.created_at, clock),
    title: fullTime(note.created_at, clock),
  };
}
