import { t } from '@ab/mobile-kit';
import {
  emptyKind,
  emptyWords,
  sharedStatus,
} from '@/calendar/compact/CompactDay/compact-day.helpers';

test('a read day is empty, a failed read with nothing is an error, else it loads', () => {
  expect(emptyKind({ read: true, failed: true })).toBe('empty');
  expect(emptyKind({ read: false, failed: true })).toBe('error');
  expect(emptyKind({ read: false, failed: false })).toBe('loading');
});

test('to confirm and confirmed are shared by every row; all and cancelled are not', () => {
  expect(sharedStatus('scheduled')).toBe(true);
  expect(sharedStatus('confirmed')).toBe(true);
  expect(sharedStatus('all')).toBe(false);
  expect(sharedStatus('cancelled')).toBe(false);
});

test('a pill that hides the lessons says so; else the screen’s words', () => {
  expect(emptyWords({ hidden: true, title: 'none' })).toBe(t.sales.academySchedule.status.empty);
  expect(emptyWords({ hidden: false, title: 'none' })).toBe('none');
});
