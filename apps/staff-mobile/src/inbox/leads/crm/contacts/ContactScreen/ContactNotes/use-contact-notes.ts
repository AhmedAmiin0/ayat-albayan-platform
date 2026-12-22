import type { CrmContactNote } from '@ab/shared';
import { dateClockText } from '@ab/time';
import { locale } from '@ab/mobile-kit';
import { useViewerClock } from '@/core/lib/clock/viewer-tz';

const WHEN = { day: 'numeric', month: 'short' } as const;

/** Each note's author and time in the viewer's zone, over its whole text. */
export function useContactNotes(notes: readonly CrmContactNote[]) {
  const { tz, cycle } = useViewerClock();
  return notes.map((n) => ({
    id: n.id,
    by: `${n.author.name} · ${dateClockText(new Date(n.created_at), { tz, locale, cycle }, WHEN)}`,
    body: n.body,
  }));
}
