import { t } from '@ab/mobile-kit';
import { googleValues } from './google-values';

const gs = t.googleSync.switches;
const days = (n: number) => t.settingsValues.units.days.other.replace('{n}', String(n));

test('before the status loads: every row shows a dash', () => {
  expect(googleValues(undefined).map((v) => v.value)).toEqual(['—', '—', '—']);
});

test('enabled and live: on, live and the window in days', () => {
  const rows = googleValues({ enabled: true, mode: 'live', window_days: 30 });
  expect(rows).toEqual([
    { label: gs.enabled, value: gs.on },
    { label: gs.mode, value: gs.live },
    { label: gs.window, value: days(30) },
  ]);
});

test('disabled and not live: off and dry run', () => {
  const rows = googleValues({ enabled: false, mode: 'dry_run', window_days: 7 });
  expect(rows.map((v) => v.value)).toEqual([gs.off, gs.dryRun, days(7)]);
});
