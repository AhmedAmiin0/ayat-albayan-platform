import { PUSH_KINDS } from '@ab/catalog';
import { isThreadHref } from '@/core/nav/chat-groups';
import {
  notificationsHref,
  routeIn,
  teacherRouteFor,
} from '@/core/push/notification-route/notification-route';

const PHONE = '+966552147730';
const REF = `t_${'Ab9-_'.repeat(8)}xyz`;

test.each([
  [{ kind: 'new_message', thread_ref: REF }, `/teacher/chats/${REF}`],
  [{ kind: 'reminder_failed', thread_ref: REF }, `/teacher/chats/${REF}`],
  // docs/71 §2: a teacher push never carries the number; an old one opens the list, not the chat.
  [{ kind: 'new_message', phone: PHONE }, '/teacher/chats'],
  [{ kind: 'new_message', thread_ref: 'not-a-ref' }, '/teacher/chats'],
  [{ kind: 'new_lead' }, '/teacher/chats'],
  [{ kind: 'lesson_needs_confirmation', lessonId: 'l1' }, '/teacher/today'],
  [
    { kind: 'report_submitted', studentId: '5a000000-0000-4000-8000-000000000001' },
    '/teacher/reports',
  ],
  [{ kind: 'payment_due', studentId: '5a000000-0000-4000-8000-000000000001' }, '/teacher/today'],
  [
    { kind: 'new_student', lessonId: 'l1', studentId: '5a000000-0000-4000-8000-000000000001' },
    '/teacher/schedule',
  ],
  [{ kind: 'meeting_invite', meetingId: 'm1' }, '/teacher/more/meetings'],
  [{ kind: 'google_sync_alert' }, '/teacher/today'],
  [{ kind: 'commission_earned' }, '/teacher/today'],
  [{ kind: 'app_update_required' }, '/teacher/today'],
])('a teacher tapping %j opens %s', (data, href) => {
  expect(teacherRouteFor(data)).toBe(href);
});

test('a teacher chat href opens in its chat group', () => {
  expect(isThreadHref(`/teacher/chats/${REF}`)).toBe(true);
});

test('every kind opens a teacher route, never an admin one', () => {
  for (const kind of PUSH_KINDS)
    expect(teacherRouteFor({ kind, studentId: '5a000000-0000-4000-8000-000000000001' })).toMatch(
      /^\/teacher\//,
    );
});

test('a message push without inbox.read opens her Today, not a hidden tab', () => {
  expect(teacherRouteFor({ kind: 'new_message', thread_ref: REF }, () => false)).toBe(
    '/teacher/today',
  );
});

test('anything that is not our push: stay put', () => {
  expect(teacherRouteFor({ kind: 'promo' })).toBeNull();
  expect(teacherRouteFor(null)).toBeNull();
});

test('routeIn picks the tree; the bell screen lives in each tree', () => {
  expect(
    routeIn('admin', { kind: 'new_student', studentId: '5a000000-0000-4000-8000-000000000001' }),
  ).toBe('/students/5a000000-0000-4000-8000-000000000001');
  expect(
    routeIn('teacher', { kind: 'new_student', studentId: '5a000000-0000-4000-8000-000000000001' }),
  ).toBe('/teacher/schedule');
  expect(notificationsHref('admin')).toBe('/more/notifications');
  expect(notificationsHref('teacher')).toBe('/teacher/today/notifications');
});

test('a family message in a student channel opens «رسائل الطلاب» on that student (docs/31 §2)', () => {
  expect(
    teacherRouteFor({ kind: 'channel_message', studentId: '5a000000-0000-4000-8000-000000000001' }),
  ).toBe('/teacher/messages/5a000000-0000-4000-8000-000000000001');
  expect(teacherRouteFor({ kind: 'channel_message' })).toBe('/teacher/messages');
  expect(teacherRouteFor({ kind: 'channel_message', studentId: '../x' })).toBe('/teacher/messages');
  // A chat (app/(teacher-chat)): pushed as is, above her tabs; the list stays a tab screen.
  expect(isThreadHref('/teacher/messages/5a000000-0000-4000-8000-000000000001')).toBe(true);
  expect(isThreadHref('/teacher/messages')).toBe(false);
});
