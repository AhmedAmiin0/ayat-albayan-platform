import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../core/http';
import { presenceSelfCall, staffPresenceCall } from './presence-api';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('presence calls', () => {
  it('reads GET /presence/me', async () => {
    const { client, request } = clientAnswering({ enabled: false });
    await expect(presenceSelfCall(client)()).resolves.toEqual({ enabled: false });
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/presence/me' }));
  });

  it('reads GET /presence/staff', async () => {
    const staff = { enabled: true, staff: [] };
    const { client, request } = clientAnswering(staff);
    await expect(staffPresenceCall(client)()).resolves.toEqual(staff);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/presence/staff' }));
  });

  it('refuses a staff answer without its list', async () => {
    const { client } = clientAnswering({ enabled: true });
    const failure = await staffPresenceCall(client)().catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response', path: '/presence/staff' } });
  });
});
