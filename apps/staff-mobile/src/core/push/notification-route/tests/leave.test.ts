import { leaveNoticeData } from '@ab/shared';
import { routeIn } from '@/core/push/notification-route';

const LEAVE = 'f8000000-0000-4000-8000-000000000001';
const NOTICE = { kind: 'meeting_invite', ...leaveNoticeData(LEAVE) };

test('the office opens the leave, a screen that exists', () => {
  expect(routeIn('admin', NOTICE, () => false)).toBe(`/more/leave-lessons/${LEAVE}`);
  const screen = '../../../../../app/(tabs)/more/leave-lessons/[id]';
  expect(jest.requireActual(screen)).toHaveProperty('default');
});

test('another tree has no such page, and what is not our push opens nothing', () => {
  expect(routeIn('sales', NOTICE)).not.toContain(LEAVE);
  expect(routeIn('admin', leaveNoticeData(LEAVE))).toBeNull();
});
