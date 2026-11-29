import { describe, expect, it } from 'vitest';
import { monitorChannelCalls, portalChannelCalls, salesChannelCalls, type ChannelCalls } from '..';
import type { Call } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { BEFORE, MESSAGE, message, page, presence, reads, STUDENT } from './answers.test-util';

const AUDIENCES: readonly [string, (call: Call) => ChannelCalls, string][] = [
  ['family', portalChannelCalls, `/portal/students/${STUDENT}/channel`],
  ['assistant', salesChannelCalls, `/sales/students/${STUDENT}/channel`],
  ['monitor', monitorChannelCalls, `/students/${STUDENT}/channel`],
];

describe.each(AUDIENCES)('the %s chat calls (docs/31 §2)', (_who, callsOf, chat) => {
  it('reads a page at its own chat path, older pages by cursor', async () => {
    const api = answeringCall(page);
    const calls = callsOf(api.call);
    await expect(calls.page({ studentId: STUDENT })).resolves.toEqual(page);
    await calls.page({ studentId: STUDENT, before: BEFORE });
    expect(api.reads().map((r) => r.path)).toEqual([
      `${chat}/messages`,
      `${chat}/messages?before=${encodeURIComponent(BEFORE)}`,
    ]);
  });

  it('reads the presence and the read info, and deletes for everyone', async () => {
    const api = answeringCall(presence);
    const calls = callsOf(api.call);
    await calls.presence(STUDENT);
    api.answer('GET', `${chat}/messages/${MESSAGE}/reads`, reads);
    await expect(calls.reads({ studentId: STUDENT, messageId: MESSAGE })).resolves.toEqual(reads);
    api.answer('DELETE', `${chat}/messages/${MESSAGE}`, message);
    await expect(calls.remove({ studentId: STUDENT, messageId: MESSAGE })).resolves.toMatchObject({
      id: MESSAGE,
    });
    expect(api.requests()).toEqual([
      { method: 'GET', path: `${chat}/presence` },
      { method: 'GET', path: `${chat}/messages/${MESSAGE}/reads` },
      { method: 'DELETE', path: `${chat}/messages/${MESSAGE}` },
    ]);
  });

  it("reads the newest page for an empty cursor (an infinite query's first page)", async () => {
    const api = answeringCall(page);
    await callsOf(api.call).page({ studentId: STUDENT, before: '' });
    expect(api.reads()).toEqual([{ method: 'GET', path: `${chat}/messages` }]);
  });
});
