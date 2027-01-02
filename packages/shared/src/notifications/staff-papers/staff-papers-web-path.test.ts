import { describe, expect, it } from 'vitest';
import { staffPapersNoticeData, waitingPaperNoticeData } from '../../people/staff';
import { webNotificationPath } from '../web-path';

const notice = { kind: 'meeting_invite', ...staffPapersNoticeData() };

describe('where a notice about staff papers opens on the web (docs/83 §6)', () => {
  it('opens the staff list for whoever works in the admin area', () => {
    expect(webNotificationPath(notice, 'admin')).toBe('/admin/staff');
  });

  it('a paper that waits opens the list of whose it is', () => {
    const waiting = { kind: 'meeting_invite', ...waitingPaperNoticeData() };
    expect(webNotificationPath(waiting, 'admin')).toBe('/admin/staff?papers=waiting');
    expect(webNotificationPath(waiting, 'sales')).toBe('/sales');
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
