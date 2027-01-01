import { expect, it } from 'vitest';
import { webNotificationPath } from '../../../notifications';
import { leaveNoticeData, leaveOfNotice } from '../leave-notice';

const LEAVE = 'f8000000-0000-4000-8000-000000000001';
const notice = { kind: 'meeting_invite', ...leaveNoticeData(LEAVE) };

it('opens that leave in the admin area, and home for anybody without the page', () => {
  expect(webNotificationPath(notice, 'admin')).toBe(`/admin/leave-lessons/${LEAVE}`);
  expect(webNotificationPath(notice, 'sales')).toBe('/sales');
  expect(webNotificationPath(notice, 'assistant')).toBe('/assistant');
});

it('is read only when it names a leave', () => {
  expect(leaveOfNotice(notice)).toBe(LEAVE);
  for (const data of [{}, null, { open: 'leave_lessons' }, { ...notice, open: 'staff_papers' }])
    expect(leaveOfNotice(data)).toBeNull();
});
