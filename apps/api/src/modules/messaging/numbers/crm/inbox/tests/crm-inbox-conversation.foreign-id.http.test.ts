import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { InboxModule, TeacherScopes } from '@/modules/messaging/inbox';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  type CrmInboxApp,
} from './crm-inbox.fakes';

const FOREIGN = '+966559999999';

// InboxModule beside the inbox: its interceptor turns a teacher's ref into a phone of their scope.
describe('GET /threads/:phone/conversation for a teacher', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp(undefined, [InboxModule]);
    vi.spyOn(t.app.get(TeacherScopes), 'of').mockResolvedValue({
      teacherId: 'tch-1',
      teacherName: 'أبرار',
      phones: new Set([PHONE]),
      ownPhone: null,
    });
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
  });

  const ask = (key: string) =>
    t.call({
      method: 'GET',
      url: `/threads/${encodeURIComponent(key)}/conversation`,
      token: 'teacher',
    });
  const refOf = (phone: string) => t.app.get(ThreadRefs).ref(phone);

  it('the ref of a family they teach names its conversation', async () => {
    const res = await ask(refOf(PHONE));
    expect([res.statusCode, res.json().conversation_id]).toEqual([200, ID]);
    expect(t.state.idOf).toHaveBeenCalledWith(PHONE);
  });

  it("another family's ref, or a raw phone, is 403 not_your_thread, nothing read", async () => {
    for (const key of [refOf(FOREIGN), PHONE]) {
      const res = await ask(key);
      expect([res.statusCode, res.json().code]).toEqual([403, 'not_your_thread']);
    }
    expect(t.state.idOf).not.toHaveBeenCalled();
  });

  it('a chat the inbox rules hide from them is null', async () => {
    t.inbox.seers.mockResolvedValue(new Set());
    const res = await ask(refOf(PHONE));
    expect([res.statusCode, res.json().conversation_id]).toEqual([200, null]);
  });
});
