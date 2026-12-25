import { describe, expect, it } from 'vitest';
import { staffPapersNoticeData } from '../people/staff/papers/notice';
import { webNotificationPath } from './web-path';

const notice = { kind: 'meeting_invite', ...staffPapersNoticeData() };

describe('where a notice about staff papers opens on the web (docs/81 §6)', () => {
  it('opens the staff list for whoever works in the admin area', () => {
    expect(webNotificationPath(notice, 'admin')).toBe('/admin/staff');
  });

  it.each([
    ['teacher', '/teacher'],
    ['sales', '/sales'],
    ['assistant', '/assistant'],
    ['guardian', '/portal'],
  ] as const)('opens the home of a %s, who has no page of papers there', (role, home) => {
    expect(webNotificationPath(notice, role)).toBe(home);
  });

  it('leaves a real meeting invite where it was', () => {
    expect(webNotificationPath({ kind: 'meeting_invite' }, 'admin')).toBe('/admin/classrooms');
    expect(webNotificationPath({ kind: 'meeting_invite' }, 'sales')).toBe('/sales/meetings');
  });
});
