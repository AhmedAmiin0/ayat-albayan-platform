import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { detail, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import {
  chatPeople,
  familyOf,
  firstPage,
  headerBadge,
  isLeadThread,
  isOwnThread,
  leadStudent,
  readOnlyText,
  threadOf,
  waitingKeys,
} from '@/features/messaging/inbox/threads/pane/ThreadPane/thread-view';

const guardian = { id: 'g-1', name: 'ولي الأمر' };
const family = { guardian, lead: null, students: [] };
const lead = { id: 'l-1', status: 'new' as const };

describe('isLeadThread', () => {
  it('is a lead only for the admin, with no guardian or teacher', () => {
    expect(isLeadThread('admin', thread())).toBe(true);
    expect(isLeadThread('sales', thread())).toBe(false);
    expect(isLeadThread('admin', thread({ guardian_id: 'g-1' }))).toBe(false);
    expect(isLeadThread('admin', thread({ teacher_id: 't-1' }))).toBe(false);
    expect(isLeadThread('admin', thread({ lead_id: null }))).toBe(false);
    expect(isLeadThread('admin', null)).toBe(false);
  });
});

describe('waitingKeys', () => {
  it('keeps the keys of templates not yet approved', () => {
    const list = [
      { key: 'a', status: 'approved' },
      { key: 'b', status: 'pending' },
    ];
    expect([...waitingKeys(list)]).toEqual(['b']);
    expect(waitingKeys(undefined).size).toBe(0);
  });
});

describe('people, family and badge', () => {
  const first = { ...detail([]), people: family };
  it('hides the people from a teacher', () => {
    expect(chatPeople('teacher', first)).toBeNull();
    expect(chatPeople('sales', first)).toBe(family);
    expect(chatPeople('admin', undefined)).toBeNull();
  });
  it('shows the family panel to the admin only, when there is a guardian', () => {
    expect(familyOf('admin', family)).toBe(family);
    expect(familyOf('sales', family)).toBeNull();
    expect(familyOf('admin', { guardian: null, lead, students: [] })).toBeNull();
    expect(familyOf('admin', null)).toBeNull();
  });
  it('gives the admin a badge and nobody else', () => {
    expect(headerBadge('admin', { guardian: null, lead, students: [] })).toBe('none');
    expect(headerBadge('sales', family)).toBeNull();
    expect(headerBadge('admin', null)).toBeNull();
  });
});

describe('isOwnThread and readOnlyText', () => {
  const th = thread({ teacher_id: 't-1' });
  it('counts a teacher thread as their own until /teachers/me answers', () => {
    expect(isOwnThread('teacher', th, undefined)).toBe(true);
    expect(isOwnThread('teacher', th, 't-1')).toBe(true);
    expect(isOwnThread('teacher', th, 't-2')).toBe(false);
    expect(isOwnThread('admin', th, 't-1')).toBe(false);
    expect(isOwnThread('teacher', thread(), undefined)).toBe(false);
  });
  it('reads own thread first, then the send permission', () => {
    expect(readOnlyText(true, true)).toBe(t.inbox.ownThreadReadOnly);
    expect(readOnlyText(false, false)).toBe(t.inbox.sendNotAllowed);
    expect(readOnlyText(false, true)).toBeNull();
  });
});

describe('page readers', () => {
  it('reads the first page, its thread and the lead student name', () => {
    const page = detail([]);
    expect(firstPage({ pages: [page] })).toBe(page);
    expect(firstPage(undefined)).toBeUndefined();
    expect(threadOf(page)).toBe(page.thread);
    expect(threadOf(undefined)).toBeNull();
    expect(leadStudent(null)).toBeNull();
    expect(leadStudent(undefined)).toBeNull();
  });
});
