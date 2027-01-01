import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { leadFamilyCalls } from '../family-link-api';

const ID = '11111111-1111-4111-8111-111111111111';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('lead family calls', () => {
  it('posts the code as typed on the path of today; the api trims it', async () => {
    const { client, request } = clientAnswering({ linked: true });
    await expect(leadFamilyCalls(client).link({ leadId: ID, code: ' ab-0183 ' })).resolves.toEqual({
      linked: true,
    });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: `/leads/${ID}/link-family`,
        body: { code: ' ab-0183 ' },
      }),
    );
  });

  it('hands on { linked } and never a phone', async () => {
    const { client } = clientAnswering({ linked: true, phone: '+966500000000' });
    const read = await leadFamilyCalls(client).link({ leadId: ID, code: 'AB-0183' });
    expect(read).toEqual({ linked: true });
  });

  it('throws bad_response for an answer without { linked }', async () => {
    const { client } = clientAnswering({});
    const failure = await leadFamilyCalls(client)
      .link({ leadId: ID, code: 'AB-0183' })
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
