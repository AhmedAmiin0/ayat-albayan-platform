import type { AutomationDetail, AutomationRun } from '@ab/shared';
import { t } from '@ab/mobile-kit';

const w = t.crm.automations;

/** One run as a list row: the person (or that the name is hidden), its state and why it ended. */
export function runLine(run: AutomationRun) {
  const name = run.contact_name ?? w.hiddenName;
  const reason = run.end_reason ? ` · ${w.endReasons[run.end_reason]}` : '';
  return {
    id: run.id,
    name: run.is_test ? `${name} · ${w.testRun}` : name,
    line: `${w.runStates[run.state]}${reason}`,
  };
}

/** What the detail screen adds under the state: why it stopped, imported, or not published. */
export function noteOf(data: AutomationDetail | undefined): string | null {
  if (data === undefined) return null;
  const notes: [boolean, string][] = [
    [data.stop_reason !== null, data.stop_reason ? w.stopReasons[data.stop_reason] : ''],
    [data.imported, w.imported],
    [data.live_no === null, w.neverPublished],
  ];
  return notes.find(([hit]) => hit)?.[1] ?? null;
}
