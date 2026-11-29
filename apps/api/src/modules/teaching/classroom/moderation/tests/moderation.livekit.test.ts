import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { LivekitError, type LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import {
  asJoinRole,
  assertConfigured,
  callLivekit,
} from '@/modules/teaching/classroom/moderation/moderation.livekit';

const statusOf = async (run: () => Promise<unknown>): Promise<unknown> =>
  callLivekit(run).then(
    () => 'ok',
    (e: unknown) => (e instanceof HttpException ? [e.getStatus(), e.getResponse()] : e),
  );

describe('asJoinRole', () => {
  it('keeps a join role and drops anything else', () => {
    expect(asJoinRole('assistant')).toBe('assistant');
    expect(asJoinRole('guardian')).toBeNull();
    expect(asJoinRole('')).toBeNull();
  });
});

describe('assertConfigured', () => {
  it('answers 503 classroom_not_configured only when LiveKit has no keys', () => {
    const off: Pick<LivekitApi, 'configured'> = { configured: false };
    const on: Pick<LivekitApi, 'configured'> = { configured: true };
    expect(() => assertConfigured(off as LivekitApi)).toThrow(HttpException);
    expect(() => assertConfigured(on as LivekitApi)).not.toThrow();
  });
});

describe('callLivekit', () => {
  it('resolves when the call succeeds', async () => {
    expect(await statusOf(() => Promise.resolve('muted'))).toBe('ok');
  });

  it('maps a missing participant to 404 participant_not_found', async () => {
    const [status, body] = (await statusOf(() =>
      Promise.reject(new LivekitError(404, 'not_found')),
    )) as [number, { code: string }];
    expect([status, body.code]).toEqual([404, 'participant_not_found']);
  });

  it('maps any other LiveKit failure to 502 livekit_error', async () => {
    const [status, body] = (await statusOf(() =>
      Promise.reject(new LivekitError(500, 'internal')),
    )) as [number, { code: string }];
    expect([status, body.code]).toEqual([502, 'livekit_error']);
  });

  it('rethrows an error that is not from LiveKit', async () => {
    const boom = new Error('boom');
    expect(await statusOf(() => Promise.reject(boom))).toBe(boom);
  });
});
