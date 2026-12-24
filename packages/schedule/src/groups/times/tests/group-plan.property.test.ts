import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { groupPlan } from '..';
import { ruleOccurrences } from '../../../engine';

const clock = fc
  .tuple(fc.integer({ min: 0, max: 23 }), fc.constantFrom('00', '15', '30', '45'))
  .map(([hour, minute]) => `${String(hour).padStart(2, '0')}:${minute}`);
const times = fc.uniqueArray(
  fc.record({ weekday: fc.integer({ min: 0, max: 6 }), startTimeLocal: clock }),
  { minLength: 1, maxLength: 7, selector: (time) => time.weekday },
);
const startsOn = fc
  .integer({ min: 0, max: 700 })
  .map((days) => new Date(Date.UTC(2027, 0, 1 + days)).toISOString().slice(0, 10));
const plan = fc.record({
  times,
  startsOn,
  meetings: fc.integer({ min: 1, max: 60 }),
  durationMin: fc.integer({ min: 10, max: 240 }),
  tz: fc.constantFrom('Asia/Riyadh', 'Africa/Cairo', 'Europe/London', 'America/New_York'),
});
const FOREVER = { from: new Date('2026-01-01T00:00:00Z'), to: new Date('2032-01-01T00:00:00Z') };

describe('groupPlan, for any days, start, number of lessons and zone', () => {
  it('writes exactly the lessons its rules give: no more by the rule, none lost', async () => {
    await fc.assert(
      fc.property(plan, (input) => {
        const { rules, lessons } = groupPlan(input);
        const byRule = rules
          .flatMap((rule) => ruleOccurrences(rule, FOREVER))
          .sort((a, b) => a.starts_at.getTime() - b.starts_at.getTime());
        expect(lessons).toHaveLength(input.meetings);
        expect(byRule).toStrictEqual(lessons);
      }),
      { numRuns: 60 },
    );
  });
});
