import { aMessageView } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { messageStatusCalls } from '../message-status-api';

const ROW = aMessageView({ status: 'failed' });

describe('message status calls', () => {
  it('reads the send gate on the path of today', async () => {
    const gate = { open: false, reason: 'switch_off', queued: 2 };
    const api = answeringCall(gate);
    await expect(messageStatusCalls(api.call).gate()).resolves.toEqual(gate);
    expect(api.requests()).toEqual([{ method: 'GET', path: '/messages/gate' }]);
  });

  it('posts each change of one message with no body and answers the row', async () => {
    const api = answeringCall(ROW);
    const calls = messageStatusCalls(api.call);
    const rows = await Promise.all([
      calls.retry(ROW.id),
      calls.sentManually(ROW.id),
      calls.appSend(ROW.id),
      calls.handOff(ROW.id),
    ]);
    expect(rows).toEqual([ROW, ROW, ROW, ROW]);
    const paths = ['retry', 'sent-manually', 'app-send', 'hand-off'];
    expect(api.writes()).toEqual(
      paths.map((p) => ({ method: 'POST', path: `/messages/${ROW.id}/${p}` })),
    );
  });

  it('refuses an answer that is not a message row', async () => {
    const api = answeringCall({ id: ROW.id });
    await expect(messageStatusCalls(api.call).retry(ROW.id)).rejects.toThrow();
  });
});
