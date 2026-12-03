import { t } from '@ab/mobile-kit';
import { footerErrors } from '@/teacher/report/components/footer-errors';

test('no problem, no failed send and no block show no line', () => {
  expect(footerErrors(null, null, null)).toEqual([]);
});

test('a known key shows its words; an unknown key shows the general error', () => {
  const key = Object.keys(t.reports.error)[0] ?? '';
  const words: Record<string, string> = t.reports.error;
  expect(footerErrors(key, null, 'no_such_reason')).toEqual([words[key], t.common.error]);
});

test('a failed send shows one line', () => {
  const lines = footerErrors(null, new Error('boom'), null);
  expect(lines).toHaveLength(1);
});
