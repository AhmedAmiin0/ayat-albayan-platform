import { t } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { clockAt } from '@/inbox/shared/format';
import type { NoteBubbleProps } from './NoteBubble.types';

const N = t.crm.inbox.notes;

/** «ملاحظة داخلية · لا يراها العميل», then who wrote it and when, in the viewer's zone. */
export function useNoteBubble({ note }: NoteBubbleProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  return {
    label: `${N.label} · ${N.hidden}`,
    meta: `${note.author.name} · ${clockAt(Date.parse(note.created_at), cycle, tz)}`,
    spoken: t.crm.inbox.screen.noteFrom.replace('{name}', note.author.name),
    body: note.body,
  };
}
