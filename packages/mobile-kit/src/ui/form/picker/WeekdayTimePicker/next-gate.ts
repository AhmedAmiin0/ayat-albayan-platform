import { pickUpToProgress } from '@ab/schedule';
import { t } from '../../../../lib/i18n/i18n';
import type { GateInput, NextGate } from './WeekdayTimePicker.types';

const OPEN: NextGate = { ready: true, reason: null, tone: 'act' };
const shut = (reason: string, tone: NextGate['tone'] = 'act'): NextGate => ({
  ready: false,
  reason,
  tone,
});

/** A renewal may carry more days than its plan: Next stays shut until some are removed. */
function tooMany({ count, most }: GateInput): NextGate | null {
  if (most === null || count <= most) return null;
  return shut(pickUpToProgress(t.booking, count, most) ?? t.booking.pickDayTimes);
}

/** What keeps Next shut, in the order it is fixed; an admin clash only warns (docs/75 §Design). */
const RULES: readonly ((g: GateInput) => NextGate | null)[] = [
  (g) => (g.count === 0 ? shut(t.booking.noDays) : null),
  tooMany,
  (g) => (g.missing > 0 ? shut(t.booking.pickDayTimes) : null),
  (g) => (g.loading ? shut(t.common.loading) : null),
  (g) => (g.busy && g.blockBusy ? shut(t.courseDays.status.blocked, 'bad') : null),
  (g) => (g.busy ? { ...OPEN, reason: t.lessonTimes.unchecked } : null),
];

export const nextGate = (g: GateInput): NextGate =>
  RULES.map((rule) => rule(g)).find((gate) => gate !== null) ?? OPEN;
