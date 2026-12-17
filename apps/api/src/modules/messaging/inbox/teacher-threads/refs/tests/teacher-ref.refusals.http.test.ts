import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { PHONE } from '@/modules/messaging/inbox/inbox.fakes';
import { refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';
import { inboxApp } from '@/modules/messaging/inbox/test-app';
import { OTHER, primeTeacherInbox, type App } from './contract.fakes';

// docs/71 Part 2: what a thread ref route refuses, and with which code.
describe('teacher thread refs: refusals', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => primeTeacherInbox(t));

  it('a ref outside the scope and a raw phone are 403 not_your_thread, nothing read', async () => {
    for (const url of [refUrl(OTHER), `/threads/${encodeURIComponent(PHONE)}`]) {
      const res = await t.call({ method: 'GET', url, token: 'teacher' });
      expect([res.statusCode, res.json().code]).toEqual([403, 'not_your_thread']);
    }
    expect(t.queries.messages).not.toHaveBeenCalled();
  });

  it('staff keep phones; a ref is 400 invalid_phone for them', async () => {
    const res = await t.call({ method: 'GET', url: refUrl(PHONE), token: 'admin' });
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_phone']);
  });

  it('without TEACHER_THREAD_REF_SECRET a teacher gets 503 thread_ref_secret_missing', async () => {
    vi.spyOn(t.app.get(ThreadRefs), 'ready').mockReturnValue(false);
    for (const url of ['/threads', refUrl(PHONE)]) {
      const res = await t.call({ method: 'GET', url, token: 'teacher' });
      expect([res.statusCode, res.json().code]).toEqual([503, 'thread_ref_secret_missing']);
    }
    expect(t.teacher.phones).not.toHaveBeenCalled();
  });
});
