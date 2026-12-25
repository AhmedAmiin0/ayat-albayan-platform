import { runStateSchema, type AutomationRun } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const w = t.crm.automations;
const TONE = z
  .record(runStateSchema, z.enum(['ok', 'act', 'bad', 'neutral']))
  .readonly()
  .decode({ waiting: 'act', working: 'act', done: 'ok', ended: 'neutral', failed: 'bad' });

/** One line of the log: a hidden name says so, a test run says so. */
export function runRowOf(run: AutomationRun, when: (at: string) => string) {
  const name = run.contact_name ?? w.hiddenName;
  return {
    id: run.id,
    name: run.is_test ? `${name} · ${w.testRun}` : name,
    state: w.runStates[run.state],
    tone: TONE[run.state],
    reason: run.end_reason ? w.endReasons[run.end_reason] : '',
    started: when(run.started_at),
  };
}
