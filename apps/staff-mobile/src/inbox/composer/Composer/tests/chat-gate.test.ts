import { thread } from '@/inbox/shared/thread-fixtures';
import { chatGate } from '@/inbox/composer/Composer/chat-gate';

const NOW = new Date('2026-10-28T10:00:00Z');
const RECENT = '2026-10-28T09:00:00Z';
const OLD = '2026-10-27T09:00:00Z';

const row = (patch: Partial<typeof thread>) => ({ ...thread, ...patch });

test('inside the window anything goes and nothing is a try', () => {
  const gate = chatGate(row({ last_inbound_at: RECENT }), NOW, true);
  expect(gate).toMatchObject({ open: true, trying: false, may: true });
});

test('after the window a Kapso chat tries a staff send but never a teacher send', () => {
  const kapso = row({ last_inbound_at: OLD, try_after_window: true });
  expect(chatGate(kapso, NOW, true)).toMatchObject({ open: false, trying: true, may: true });
  expect(chatGate(kapso, NOW, false)).toMatchObject({ open: false, trying: false, may: false });
});

test('after the window without Kapso, and an unknown chat, nothing goes', () => {
  expect(chatGate(row({ last_inbound_at: OLD }), NOW, true)).toMatchObject({ may: false });
  expect(chatGate(null, NOW, true)).toEqual({
    open: false,
    trying: false,
    may: false,
    teacher: false,
  });
});

test('a teacher chat has a teacher and no guardian', () => {
  const teacherId = '00000000-0000-4000-8000-000000000001';
  const guardianId = '00000000-0000-4000-8000-000000000002';
  const teacherOnly = row({ teacher_id: teacherId, guardian_id: null });
  expect(chatGate(teacherOnly, NOW, true).teacher).toBe(true);
  expect(chatGate(row({ teacher_id: teacherId, guardian_id: guardianId }), NOW, true).teacher).toBe(
    false,
  );
  expect(chatGate(row({ teacher_id: null }), NOW, true).teacher).toBe(false);
});
