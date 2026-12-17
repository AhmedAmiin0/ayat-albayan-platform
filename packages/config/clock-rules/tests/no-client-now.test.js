import { testRule } from '../../rule-testers.js';
import { noClientNowRule } from '../index.js';

const now = { messageId: 'now' };
const timer = (code) => ({ code, filename: 'src/core/clock/device-clock.timer.ts' });

testRule(
  { name: 'no-client-now', rule: noClientNowRule, lang: 'ts' },
  {
    valid: [
      "import { currentServerNow, deviceNowMs } from '@ab/client-core';",
      'const at = currentServerNow();',
      'const started = deviceNowMs();',
      "const fixed = new Date('2026-10-03T12:00:00Z');",
      'const copy = new Date(at.getTime() + 60_000);',
      'const parsed = Date.parse(iso);',
      'const utc = Date.UTC(2026, 9, 3);',
      'const local = { now: () => 1 }; local.now();',
      timer('export const deviceNowMs = (): number => Date.now();'),
    ],
    invalid: [
      { code: 'const at = new Date();', errors: [now] },
      { code: 'const at = new Date;', errors: [now] },
      { code: 'const ms = Date.now();', errors: [now] },
      { code: "const ms = Date['now']();", errors: [now] },
      { code: 'wire({ now: Date.now });', errors: [now] },
      { code: 'const ago = new Date(Date.now() - 60_000).toISOString();', errors: [now] },
      { code: 'const today = todayIn(tz, new Date());', errors: [now] },
      { code: 'const ms = Date.now();', filename: 'src/clock.test.ts', errors: [now] },
      { code: 'const ms = Date.now();', filename: 'src/timer.ts', errors: [now] },
    ],
  },
);
