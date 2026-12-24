import {
  durationPills,
  minutesOf,
  openPlanPatch,
  planPatch,
} from '@/finance/pricing/duration-pills';

test('weekly offers 90 minutes too; the other plans 30, 45 and 60', () => {
  expect(durationPills('weekly').map((d) => d.value)).toEqual(['30', '45', '60', '90']);
  expect(durationPills('bulk').map((d) => d.value)).toEqual(['30', '45', '60']);
  expect(durationPills('custom').map((d) => d.value)).toEqual(['30', '45', '60']);
});

test('picking weekly opens on 90; leaving it at 90 falls back to 45', () => {
  expect(planPatch('weekly', '45')).toEqual({ plan: 'weekly', duration: '90' });
  expect(planPatch('starter', '90')).toEqual({ plan: 'starter', duration: '45' });
  expect(planPatch('starter', '30')).toEqual({ plan: 'starter', duration: '30' });
});

test('minutesOf reads a pill value back', () => {
  expect(minutesOf('90')).toBe(90);
  expect(minutesOf('30')).toBe(30);
});

test('a plan change keeps an open length open: a person picks it', () => {
  expect(openPlanPatch('weekly', null)).toEqual({ plan: 'weekly', duration: null });
  expect(openPlanPatch('starter', null)).toEqual({ plan: 'starter', duration: null });
  expect(openPlanPatch('weekly', '45')).toEqual({ plan: 'weekly', duration: '90' });
});
