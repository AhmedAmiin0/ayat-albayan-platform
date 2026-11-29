import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { guestJoinCalls } from '..';

const JOIN = { url: 'wss://x', token: 't', room: 'r', role: 'guest' };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('guestJoinCalls (R-LES-01)', () => {
  it('joins by the link token, encoded in the path, with the typed name', async () => {
    const { client, request } = clientAnswering(JOIN);
    await expect(guestJoinCalls(client).join({ linkToken: 'a/b', name: 'ليلى' })).resolves.toEqual(
      JOIN,
    );
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: '/public/join/a%2Fb',
        body: { name: 'ليلى' },
      }),
    );
  });

  it('sends no name for the family link that names its student', async () => {
    const { client, request } = clientAnswering(JOIN);
    await guestJoinCalls(client).join({ linkToken: 't' });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: '/public/join/t', body: {} }),
    );
  });

  it('refuses an answer with an unknown role', async () => {
    const { client } = clientAnswering({ ...JOIN, role: 'boss' });
    await expect(guestJoinCalls(client).join({ linkToken: 't', name: 'x' })).rejects.toThrow();
  });
});
