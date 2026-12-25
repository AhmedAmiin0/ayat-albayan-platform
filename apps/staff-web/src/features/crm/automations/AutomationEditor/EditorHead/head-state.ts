import { t } from '@ab/web-kit';
import type { EditorHeadProps } from './EditorHead.types';

const w = t.crm.automations;
const fill = (text: string, key: string, value: string | number) =>
  text.replace(`{${key}}`, String(value));

/** What the head shows and allows: nothing goes on or to a test before a first publish. */
export function headState({ detail, writes, dirty }: EditorHeadProps) {
  const live = detail.live_no;
  const closed = [writes.busy, live === null].some(Boolean);
  const blocked = [writes.busy, dirty, detail.problems.length > 0].some(Boolean);
  const hints: [boolean, string][] = [
    [dirty, w.saveFirst],
    [live === null, w.publishFirst],
  ];
  return {
    status: writes.notice ?? hints.find(([hit]) => hit)?.[1] ?? null,
    switchLabel: fill(w.switchLabel, 'name', detail.name),
    version: live === null ? w.neverPublished : fill(w.version, 'no', live),
    switchOff: closed,
    testOff: closed,
    saveOff: writes.busy || !dirty,
    publishOff: blocked,
  };
}
