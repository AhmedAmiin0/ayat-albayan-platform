import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { templateRow } from '@/modules/messaging/whatsapp/whatsapp.fakes';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { inboxApp, TEACHER } from '@/modules/messaging/inbox/test-app';
import { refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';

type App = Awaited<ReturnType<typeof inboxApp>>;
const OWN = '+201001234567';
const URL = `/threads/${encodeURIComponent(PHONE)}`;
const MINE = refUrl(PHONE);
const REQ = 'c0000000-0000-4000-8000-000000000002';
const LESSON = '00000000-0000-4000-8000-0000000000d1';
const FRESH = new Date(Date.now() - 3_600_000).toISOString();
const PARAMS = { '1': 'ياسمين', '2': 'الأحد 16:00', button: 'ayat-room' };
const INVITE = templateRow({ key: 'free_trial_invite', meta_name: 'free_trial_invite', line: 'chat', sales_starter: true });
const ME = { id: 'tch-1', display_name_ar: 'أبرار', phone_e164: OWN };
const text = (over: { url?: string; token?: string } = {}) =>
  ({ method: 'POST' as const, url: `${over.url ?? (over.token ? URL : MINE)}/text`, token: over.token ?? 'teacher', body: { text: 'أهلًا', clientRequestId: REQ } });
const tpl = (body: object) =>
  ({ method: 'POST' as const, url: `${MINE}/template`, token: 'teacher', body: { params: PARAMS, clientRequestId: REQ, ...body } });

describe('teacher mode H3/H4: reply from the academy number, attributed (R-MSG-05, owner 2026-10-02)', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.teacher.teacher.mockImplementation(async (profileId: string) => (profileId === TEACHER.id ? ME : null));
    t.teacher.phones.mockResolvedValue([PHONE, OWN]);
    t.queries.lessonTeacher.mockResolvedValue('tch-1');
    t.queries.thread.mockResolvedValue(threadRow({ last_inbound_at: FRESH, guardian_id: 'g1' }));
    const named = { sent_by_teacher: { display_name_ar: 'أبرار' } };
    t.queries.enqueue.mockImplementation(async (row: object) => ({
      ...messageRow({ ...row, id: 'm9', status: 'queued' }), ...named,
    }));
    t.queries.get.mockImplementation(async () => ({ ...messageRow({ id: 'm9', status: 'sent', body: 'أهلًا', template_key: null }), sent_by_teacher: { display_name_ar: 'أبرار' } }));
    t.templates.get.mockResolvedValue(INVITE);
  });

  it('H3 in the window: 201, the row names the teacher, its own dedup key space, audited with the name', async () => {
    const res = await t.call(text());
    expect(res.statusCode).toBe(201);
    // The enqueue's row (MESSAGE_SELECT, docs/42 42-5) already names the teacher: no read back.
    expect(res.json()).toMatchObject({ id: 'm9', status: 'queued', sent_by_teacher_name: 'أبرار' });
    expect(t.queries.enqueue).toHaveBeenCalledWith(expect.objectContaining({
      phone_e164: PHONE, body: 'أهلًا', created_by: TEACHER.id, sent_by_teacher_id: 'tch-1', dedup_key: `teacher:tch-1:${PHONE}:${REQ}`,
    }));
    expect(t.audit.record).toHaveBeenCalledWith(expect.objectContaining({
      actorId: TEACHER.id, action: 'thread_text', after: expect.objectContaining({ teacher_id: 'tch-1', teacher_name: 'أبرار' }),
    }));
  });

  it('a replayed clientRequestId returns the first row and sends nothing again', async () => {
    const first = messageRow({ id: 'm9', status: 'sent', template_key: null, body: 'أهلًا', sent_by_teacher_id: 'tch-1' });
    t.queries.enqueue.mockResolvedValue({ ...first, replayed: true });
    const res = await t.call(text());
    expect([res.statusCode, res.json().id]).toEqual([201, 'm9']);
    expect(t.sender.kick).not.toHaveBeenCalled();
    expect(t.audit.record).not.toHaveBeenCalled(); // the first send was audited already
  });

  it('H3 after 24 h with no Graph chat line to hold it: 409 session_closed, as staff', async () => {
    t.queries.thread.mockResolvedValue(threadRow({ last_inbound_at: '2026-01-01T00:00:00Z' }));
    const res = await t.call(text());
    expect([res.statusCode, res.json().code]).toEqual([409, 'session_closed']);
    expect(t.queries.enqueue).not.toHaveBeenCalled();
  });

  it('after 24 h on a kapso chat line: held from the chosen number, never 409 (docs/71 Part 2)', async () => {
    const env = { WA_API_BASE: 'http://wa-stub.test', WA_PHONE_NUMBER_ID: 'n', WA_WABA_ID: 'w', WA_ACCESS_TOKEN: 't',
      WA_CHAT_PHONE_NUMBER_ID: 'c', WA_CHAT_WABA_ID: 'cw', KAPSO_API_BASE: 'http://wa-stub.test/kapso',
      KAPSO_API_KEY: 'k', WA_CHAT_PROVIDER: 'kapso' };
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
    vi.spyOn(t.teacherNumber, 'pinned').mockResolvedValue({ id: 'num-chat-2', purpose: 'chat' });
    t.queries.thread.mockResolvedValue(threadRow({ last_inbound_at: '2026-01-01T00:00:00Z', last_notifications_inbound_at: null }));
    const res = await t.call(text());
    vi.unstubAllEnvs();
    expect(res.statusCode).toBe(201);
    expect(t.queries.enqueue).toHaveBeenCalledWith(expect.objectContaining({ line: 'chat', error_code: 'awaiting_reply' }));
    expect(t.teacherNumber.pinned).toHaveBeenCalled();
  });

  it('403 own_thread_read_only on my own chat; 403 not_your_thread outside my families', async () => {
    const own = await t.call(text({ url: refUrl(OWN) }));
    expect([own.statusCode, own.json().code]).toEqual([403, 'own_thread_read_only']);
    const other = await t.call(text({ url: `/threads/${encodeURIComponent('+966559999999')}` }));
    expect([other.statusCode, other.json().code]).toEqual([403, 'not_your_thread']);
    expect(t.queries.enqueue).not.toHaveBeenCalled();
  });

  // The restricted allow-list replaced the reminder templates (no manual reminders).
  it('H4 403 template_not_allowed for a lesson reminder or any template outside the allow-list', async () => {
    for (const key of ['lesson_reminder', 'booking_confirmation']) {
      t.templates.get.mockResolvedValue(templateRow({ key }));
      const res = await t.call(tpl({ key }));
      expect([key, res.statusCode, res.json().code]).toEqual([key, 403, 'template_not_allowed']);
    }
    expect(t.queries.enqueue).not.toHaveBeenCalled();
  });

  it('H4 free_trial_invite to my own family goes out attributed; my own chat stays read-only', async () => {
    const res = await t.call(tpl({ key: 'free_trial_invite' }));
    expect(res.statusCode).toBe(201);
    expect(t.queries.enqueue).toHaveBeenCalledWith(expect.objectContaining({ template_key: 'free_trial_invite', sent_by_teacher_id: 'tch-1' }));
    const own = await t.call({ ...tpl({ key: 'free_trial_invite' }), url: refUrl(OWN, '/template') });
    expect([own.statusCode, own.json().code]).toEqual([403, 'own_thread_read_only']);
  });

  it("H4 403 not_your_lesson for another teacher's lesson; my lesson goes out attributed", async () => {
    t.queries.lessonTeacher.mockResolvedValueOnce('tch-other');
    const theirs = await t.call(tpl({ key: 'free_trial_invite', lessonId: LESSON }));
    expect([theirs.statusCode, theirs.json().code]).toEqual([403, 'not_your_lesson']);
    expect(t.queries.enqueue).not.toHaveBeenCalled();
    const mine = await t.call(tpl({ key: 'free_trial_invite', lessonId: LESSON }));
    expect(mine.statusCode).toBe(201);
    expect(t.queries.lessonTeacher).toHaveBeenLastCalledWith(LESSON);
    expect(t.queries.enqueue).toHaveBeenCalledWith(expect.objectContaining({
      template_key: 'free_trial_invite', lesson_id: LESSON, sent_by_teacher_id: 'tch-1', dedup_key: `teacher:tch-1:${PHONE}:${REQ}`,
    }));
  });

  it('an admin send stays the academy: no sent_by_teacher_id, admin: dedup, no teacher in the audit', async () => {
    await t.call(text({ token: 'admin' }));
    expect(t.queries.enqueue).toHaveBeenCalledWith(expect.objectContaining({ sent_by_teacher_id: null, dedup_key: `admin:${PHONE}:${REQ}` }));
    expect(t.audit.record.mock.calls[0]?.[0].after).not.toHaveProperty('teacher_id');
    expect(t.teacher.teacher).not.toHaveBeenCalled();
  });
});
