import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { inboxApp } from '@/modules/messaging/inbox/test-app';
import { refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';

type App = Awaited<ReturnType<typeof inboxApp>>;
const OWN = '+201001234567';
const OTHER = '+966559999999';
const URL = refUrl(PHONE);
const ME = { id: 'e0000000-0000-4000-8000-000000000001', display_name_ar: 'أبرار', phone_e164: OWN };
const kid = (id: string, name: string) => ({ id, code: 'AB-0101', name, status: 'active' as const, teacher: { display_name_ar: 'أبرار' } });

describe('teacher mode H1/H2: only my families, my unread, no lead, no money (R-TCH-03, R-MSG-05)', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.teacher.teacher.mockImplementation(async (profileId: string) => (profileId === 't1' ? ME : null));
    t.teacher.phones.mockResolvedValue([PHONE, OWN]);
    t.teacher.unread.mockResolvedValue(new Map([[PHONE, 2]]));
    t.queries.list.mockResolvedValue({ items: [threadRow({ guardian_id: 'c0000000-0000-4000-8000-000000000001', guardian_name: 'أم ياسمين', unread_count: 5 })], total: 1 });
    t.queries.thread.mockResolvedValue(threadRow({ guardian_id: 'c0000000-0000-4000-8000-000000000001', guardian_name: 'أم ياسمين', unread_count: 5 }));
    t.queries.messages.mockResolvedValue([]);
    t.queries.lessons.mockResolvedValue([]);
    t.teacher.guardianStudents.mockResolvedValue([kid('s1', 'ياسمين'), kid('s2', 'مريم')]);
    t.teacher.myStudentIds.mockResolvedValue(new Set(['s1']));
  });

  it('H1 lists only the scope, with my unread, lead fields cleared and no «مشترك» lookup', async () => {
    const res = await t.call({ method: 'GET', url: '/threads', token: 'teacher' });
    expect(res.statusCode).toBe(200);
    expect(t.queries.list).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      unread: false,
      phones: [PHONE, OWN],
    });
    expect(t.teacher.unread).toHaveBeenCalledWith('e0000000-0000-4000-8000-000000000001', [PHONE, OWN]);
    const [item] = res.json().items;
    expect(item).toMatchObject({
      unread_count: 2,
      lead_id: null,
      lead_name: null,
      lead_status: null,
      lead_source: null,
      subscribed: false,
    });
    expect(item).toMatchObject({ badge: null, unpaid: false });
    expect(t.queries.familyTags).not.toHaveBeenCalled();
  });

  it('H1 unread=true pages only the phones with my unread; none → an empty page without a query', async () => {
    await t.call({ method: 'GET', url: '/threads?unread=true', token: 'teacher' });
    expect(t.queries.list).toHaveBeenCalledWith(
      expect.objectContaining({ unread: false, phones: [PHONE] }),
    );
    t.queries.list.mockClear();
    t.teacher.unread.mockResolvedValue(new Map());
    const res = await t.call({ method: 'GET', url: '/threads?unread=true', token: 'teacher' });
    expect(res.json()).toEqual({ items: [], total: 0, page: 1, pageSize: 25 });
    expect(t.queries.list).not.toHaveBeenCalled();
  });

  it('H1 an empty scope is an empty page (never .in([]))', async () => {
    t.teacher.phones.mockResolvedValue([]);
    const res = await t.call({ method: 'GET', url: '/threads?search=ياسمين', token: 'teacher' });
    expect(res.json()).toEqual({ items: [], total: 0, page: 1, pageSize: 25 });
    expect(t.queries.list).not.toHaveBeenCalled();
    expect(t.teacher.unread).not.toHaveBeenCalled();
  });

  it('H1 phone search is off for a teacher: a number finds nothing; a name still searches', async () => {
    const digits = await t.call({ method: 'GET', url: '/threads?search=0501234567', token: 'teacher' });
    expect(digits.json()).toEqual({ items: [], total: 0, page: 1, pageSize: 25 });
    expect(t.queries.list).not.toHaveBeenCalled();
    await t.call({ method: 'GET', url: `/threads?search=${encodeURIComponent('ياسمين')}`, token: 'teacher' });
    expect(t.queries.list).toHaveBeenCalledWith(expect.objectContaining({ search: 'ياسمين' }));
  });

  it.each(['ياسمين 05', 'ياسمين _5', '٥ ياسمين'])(
    'H1 a name with a digit («%s») finds nothing either: it would tell what a masked name hides',
    async (term) => {
      const url = `/threads?search=${encodeURIComponent(term)}`;
      const res = await t.call({ method: 'GET', url, token: 'teacher' });
      expect(res.json()).toEqual({ items: [], total: 0, page: 1, pageSize: 25 });
      expect(t.queries.list).not.toHaveBeenCalled();
      const sales = await t.call({ method: 'GET', url, token: 'sales' });
      expect([sales.statusCode, sales.json().total]).toEqual([200, 1]);
    },
  );

  it('404 teacher_not_linked for a teacher login without a teachers row', async () => {
    const res = await t.call({ method: 'GET', url: '/threads', token: 'unlinked' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'teacher_not_linked']);
  });

  it("H2 403 not_your_thread for another teacher's family; nothing is read or stamped", async () => {
    const res = await t.call({ method: 'GET', url: `/threads/${encodeURIComponent(OTHER)}`, token: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([403, 'not_your_thread']);
    expect(t.queries.messages).not.toHaveBeenCalled();
    expect(t.teacher.stampRead).not.toHaveBeenCalled();
  });

  it("H2 opening stamps my read mark only: the admin's read_at and Meta's receipt are untouched", async () => {
    const res = await t.call({ method: 'GET', url: URL, token: 'teacher' });
    expect(res.statusCode).toBe(200);
    expect(t.teacher.stampRead).toHaveBeenCalledWith({ teacherId: 'e0000000-0000-4000-8000-000000000001', phone: PHONE, at: expect.any(Date) });
    expect(t.queries.markInboundRead).not.toHaveBeenCalled();
    expect(t.client.markRead).not.toHaveBeenCalled();
    expect(res.json().thread).toMatchObject({ unread_count: 0, lead_id: null, subscribed: false });
    t.teacher.stampRead.mockClear();
    await t.call({ method: 'GET', url: `${URL}?before=2026-10-02T08:00:00Z`, token: 'teacher' });
    expect(t.teacher.stampRead).not.toHaveBeenCalled();
  });

  it('H2 people: the guardian and only my students, no package or money; my lessons only', async () => {
    const body = (await t.call({ method: 'GET', url: URL, token: 'teacher' })).json();
    expect(body.people).toEqual({
      guardian: { id: 'c0000000-0000-4000-8000-000000000001', name: 'أم ياسمين' },
      lead: null,
      students: [{ id: 's1', code: 'AB-0101', name: 'ياسمين', teacher_name: 'أبرار', status: 'active', subscription: null }],
    });
    expect(t.teacher.myStudentIds).toHaveBeenCalledWith('e0000000-0000-4000-8000-000000000001');
    expect(t.queries.people).not.toHaveBeenCalled();
    expect(t.queries.lessons).toHaveBeenCalledWith(expect.objectContaining({ phone_e164: PHONE }), expect.any(Date), 'e0000000-0000-4000-8000-000000000001');
    t.teacher.guardianStudents.mockClear();
    const older = (await t.call({ method: 'GET', url: `${URL}?before=2026-10-02T08:00:00Z`, token: 'teacher' })).json();
    expect([older.people.students, older.lessons]).toEqual([[], []]);
    expect(t.teacher.guardianStudents).not.toHaveBeenCalled();
  });

  it('H2 my own chat with the academy is readable (no guardian → no students)', async () => {
    t.queries.thread.mockResolvedValue(threadRow({ phone_e164: OWN, lead_id: null, teacher_id: 'e0000000-0000-4000-8000-000000000001', teacher_name: 'أبرار' }));
    const res = await t.call({ method: 'GET', url: refUrl(OWN), token: 'teacher' });
    expect(res.statusCode).toBe(200);
    expect(res.json().people).toEqual({ guardian: null, lead: null, students: [] });
    expect(t.teacher.guardianStudents).not.toHaveBeenCalled();
  });
});
