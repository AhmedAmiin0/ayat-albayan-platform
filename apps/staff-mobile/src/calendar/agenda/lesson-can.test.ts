import { pending } from '@/today/testing/fixtures';
import { canDo, confirmLeads } from './lesson-can';

test('an event counts only when offered and allowed from the status', () => {
  expect(canDo({ ...pending, allowed_events: ['confirm'] }, 'confirm')).toBe(true);
  expect(canDo({ ...pending, allowed_events: [] }, 'confirm')).toBe(false);
  const done = { ...pending, status: 'completed' as const, allowed_events: ['confirm' as const] };
  expect(canDo(done, 'confirm')).toBe(false);
});

test('confirm leads a scheduled lesson only while no room is open', () => {
  const lesson = { ...pending, status: 'scheduled' as const, allowed_events: ['confirm' as const] };
  expect(confirmLeads(lesson, false)).toBe(true);
  expect(confirmLeads(lesson, true)).toBe(false);
  expect(confirmLeads({ ...lesson, status: 'confirmed' }, false)).toBe(false);
});
