import { expect, it, onTestFinished, vi } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { InboxModule, TeacherScopes } from '@/modules/messaging/inbox';
import { PHONE } from '@/modules/messaging/inbox/inbox.fakes';
import { crmInboxApp, inboxOn, seesEverything } from './crm-inbox.fakes';

// docs/71 Part 2: this route's answer passes the teacher's mask too (a /threads address).
it('a teacher gets the conversation of her chat: no phone, its id whole though digits only', async () => {
  const id = '10000000-0000-4000-8000-000000000001';
  const t = await crmInboxApp(undefined, [InboxModule]);
  onTestFinished(() => t.app.close());
  const scope = { teacherId: 'tch-1', teacherName: 'أبرار', ownPhone: null };
  const of = vi.spyOn(t.app.get(TeacherScopes), 'of');
  of.mockResolvedValue({ ...scope, phones: new Set([PHONE]) });
  seesEverything(t);
  inboxOn(t);
  t.state.idOf.mockResolvedValue(id);
  const url = `/threads/${t.app.get(ThreadRefs).ref(PHONE)}/conversation`;
  const res = await t.call({ method: 'GET', url, token: 'teacher' });
  expect([res.statusCode, res.json().conversation_id]).toEqual([200, id]);
  expect(res.body).not.toContain(PHONE.slice(1));
});
