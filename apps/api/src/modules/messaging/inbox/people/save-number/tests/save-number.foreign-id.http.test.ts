import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';
import {
  FOREIGN_PHONE,
  teachesOwnFamily,
  threadUrl,
} from '@/modules/messaging/inbox/foreign-id.fakes';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';
import { inboxApp, SALES } from '@/modules/messaging/inbox/test-app';
import { LeadsService } from '@/modules/sales/leads';
import { lead, LEAD_ID } from '@/modules/sales/leads/leads.fakes';

type App = Awaited<ReturnType<typeof inboxApp>>;

const NOBODY = { lead_id: null, lead_name: null, lead_status: null, lead_source: null };

describe('POST /threads/:phone/lead', () => {
  let t: App;
  let saveOnce: MockInstance<LeadsService['saveOnce']>;
  beforeAll(async () => {
    t = await inboxApp();
    saveOnce = vi.spyOn(t.app.get(LeadsService, { strict: false }), 'saveOnce');
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    teachesOwnFamily(t);
    t.queries.thread.mockResolvedValue(threadRow({ ...NOBODY, last_inbound_at: null }));
    saveOnce.mockImplementation(async (row) => ({ lead: lead(row), created: true }));
  });

  const save = (url: string, token: string) =>
    t.call({ method: 'POST', url: `${url}/lead`, token });
  const answerOf = async (url: string, token: string) => {
    const res = await save(url, token);
    return [res.statusCode, res.json().code];
  };
  const nothingRead = () => {
    expect(t.queries.thread).not.toHaveBeenCalled();
    expect(saveOnce).not.toHaveBeenCalled();
  };

  it("a teacher is 403 on another teacher's family and on her own, and no chat is read", async () => {
    expect(await answerOf(refUrl(FOREIGN_PHONE), 'teacher')).toEqual([403, 'not_your_thread']);
    expect(await answerOf(refUrl(PHONE), 'teacher')).toEqual([403, 'save_number_forbidden']);
    nothingRead();
  });

  it('a guardian has no inbox: 403', async () => {
    expect((await save(threadUrl(PHONE), 'guardian')).statusCode).toBe(403);
    nothingRead();
  });

  it('staff name the chat by its phone: a ref or junk is 400 invalid_phone', async () => {
    expect(await answerOf(refUrl(PHONE), 'sales')).toEqual([400, 'invalid_phone']);
    expect(await answerOf('/threads/abc', 'admin')).toEqual([400, 'invalid_phone']);
    nothingRead();
  });

  it('a number without a chat is 404, and a number that is known elsewhere says no more', async () => {
    t.queries.thread.mockResolvedValue(null);
    expect(await answerOf(threadUrl(FOREIGN_PHONE), 'sales')).toEqual([404, 'thread_not_found']);
    expect(t.queries.known).not.toHaveBeenCalled();
    expect(saveOnce).not.toHaveBeenCalled();
  });

  it("a family's number is 409 with its reason", async () => {
    const guardian_id = 'c0000000-0000-4000-8000-000000000001';
    t.queries.thread.mockResolvedValue(threadRow({ ...NOBODY, guardian_id }));
    expect(await answerOf(threadUrl(PHONE), 'admin')).toEqual([409, 'family_number']);
  });

  it('sales and the admin save the number they named: 200, and nothing is sent or queued', async () => {
    for (const token of ['sales', 'admin']) {
      const res = await save(threadUrl(PHONE), token);
      expect([res.statusCode, res.json()]).toEqual([200, { lead_id: LEAD_ID, created: true }]);
    }
    expect(t.queries.thread.mock.calls.map(([phone]) => phone)).toEqual([PHONE, PHONE]);
    expect(saveOnce.mock.calls.map(([row]) => [row.phone_e164, row.assigned_to])).toEqual([
      [PHONE, SALES.id],
      [PHONE, null],
    ]);
    expect(t.queries.enqueue).not.toHaveBeenCalled();
    expect(t.sender.kick).not.toHaveBeenCalled();
  });
});
