import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { teacherChannelCalls } from '..';
import { BEFORE, MESSAGE, message, page, presence, reads, STUDENT } from './answers.test-util';

const CHAT = `/teachers/me/channels/${STUDENT}`;

describe('teacherChannelCalls (docs/31 §2)', () => {
  it('reads the list of chats', async () => {
    const row = {
      student_id: STUDENT,
      student_name: 'سالم',
      student_code: 'AB-0001',
      last_message: null,
      unread: 2,
    };
    const api = answeringCall([row]);
    await expect(teacherChannelCalls(api.call).list()).resolves.toEqual([row]);
    expect(api.reads()).toEqual([{ method: 'GET', path: '/teachers/me/channels' }]);
  });

  it('reads the newest page with no cursor, then an older one', async () => {
    const api = answeringCall(page);
    const calls = teacherChannelCalls(api.call);
    await calls.page({ studentId: STUDENT });
    await calls.page({ studentId: STUDENT, before: BEFORE });
    expect(api.reads().map((r) => r.path)).toEqual([
      `${CHAT}/messages`,
      `${CHAT}/messages?before=${encodeURIComponent(BEFORE)}`,
    ]);
  });

  it('reads the presence, the read info, and deletes for everyone', async () => {
    const api = answeringCall(presence);
    const calls = teacherChannelCalls(api.call);
    await expect(calls.presence(STUDENT)).resolves.toEqual(presence);
    api.answer('GET', `${CHAT}/messages/${MESSAGE}/reads`, reads);
    await expect(calls.reads({ studentId: STUDENT, messageId: MESSAGE })).resolves.toEqual(reads);
    api.answer('DELETE', `${CHAT}/messages/${MESSAGE}`, message);
    await calls.remove({ studentId: STUDENT, messageId: MESSAGE });
    expect(api.requests()).toEqual([
      { method: 'GET', path: `${CHAT}/presence` },
      { method: 'GET', path: `${CHAT}/messages/${MESSAGE}/reads` },
      { method: 'DELETE', path: `${CHAT}/messages/${MESSAGE}` },
    ]);
  });

  it('throws bad_response on a page the schema refuses', async () => {
    const api = answeringCall({ ...page, has_more: 'yes' });
    const failure = await teacherChannelCalls(api.call)
      .page({ studentId: STUDENT })
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
