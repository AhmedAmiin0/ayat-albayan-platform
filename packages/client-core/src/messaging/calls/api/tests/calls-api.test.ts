import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { callSends } from '../calls-api';
import { callQueries } from '../calls.query-options';
import { ACTIVE, ID, MESSAGE } from './calls.test-util';

describe('the call routes through their route objects', () => {
  it('sends each step of a call on the paths of today', async () => {
    const api = answeringCall(ACTIVE);
    const sends = callSends({ call: api.call, requestId: () => 'r1' });
    const start = { phone: '+966501234567', sdp: 'v=0', clientRequestId: ID };
    await expect(sends.startCall(start)).resolves.toEqual(ACTIVE);
    await sends.acceptCall(ID, 'v=0');
    await sends.rejectCall(ID);
    await sends.endCall(ID);
    expect(api.writes()).toEqual([
      { method: 'POST', path: '/calls', body: start },
      { method: 'POST', path: `/calls/${ID}/accept`, body: { sdp: 'v=0' } },
      { method: 'POST', path: `/calls/${ID}/reject` },
      { method: 'POST', path: `/calls/${ID}/end` },
    ]);
  });

  it('asks a number for permission with one request id and reads the sent message', async () => {
    const api = answeringCall(MESSAGE);
    const sends = callSends({ call: api.call, requestId: () => 'r1' });
    await expect(sends.requestCallPermission('+966501234567')).resolves.toEqual(MESSAGE);
    expect(api.writes()).toEqual([
      {
        method: 'POST',
        path: '/calls/permission/%2B966501234567/request',
        body: { clientRequestId: 'r1' },
      },
    ]);
  });

  it('refuses an answer that is not a call instead of handing it on', async () => {
    const sends = callSends({ call: answeringCall({ id: ID }).call, requestId: () => 'r1' });
    await expect(sends.endCall(ID)).rejects.toBeInstanceOf(ApiError);
    await expect(sends.requestCallPermission('+966501234567')).rejects.toBeInstanceOf(ApiError);
    const polls = callQueries(answeringCall([{ ...ACTIVE, status: 'held' }]).call);
    const poll = polls.activeCallsQuery({ enabled: true, live: false });
    await expect(poll.queryFn()).rejects.toBeInstanceOf(ApiError);
  });
});
