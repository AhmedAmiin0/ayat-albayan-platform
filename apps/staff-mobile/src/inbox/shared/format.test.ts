import { t } from '@ab/mobile-kit';
import { clockAt, kindLabel } from './format';
import { thread } from './thread-fixtures';

const NOW = new Date('2026-10-01T12:00:00Z');

test('clockAt is a 24h HH:mm', () => {
  expect(clockAt(NOW.getTime(), '24', 'Asia/Riyadh')).toMatch(/^\d{2}:\d{2}$/);
});

test('kindLabel: guardian, then teacher, then lead; unknown without any or without a thread', () => {
  const none = { ...thread, guardian_id: null, teacher_id: null, lead_id: null };
  expect(kindLabel({ ...none, guardian_id: 'g1', teacher_id: 't1' })).toBe(t.inbox.kind.guardian);
  expect(kindLabel({ ...none, teacher_id: 't1', lead_id: 'l1' })).toBe(t.inbox.kind.teacher);
  expect(kindLabel({ ...none, lead_id: 'l1' })).toBe(t.inbox.kind.lead);
  expect(kindLabel(none)).toBe(t.inbox.unknownNumber);
  expect(kindLabel(null)).toBe(t.inbox.unknownNumber);
  expect(kindLabel(undefined)).toBe(t.inbox.unknownNumber);
});
