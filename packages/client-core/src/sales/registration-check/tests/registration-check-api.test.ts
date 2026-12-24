import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { registrationCheckCalls } from '../registration-check-api';

const MATCH = { name: 'سهيلة', code: 'AB-1001', status: 'active', teacher_name: null };
const VIEW = { found: true, matches: [MATCH], more: false };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('registration check calls', () => {
  it('reads by phone on the path of today', async () => {
    const { client, request } = clientAnswering(VIEW);
    await expect(registrationCheckCalls(client).check({ phone: '+966551110000' })).resolves.toEqual(
      VIEW,
    );
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/sales/registration-check?phone=%2B966551110000' }),
    );
  });

  it('reads by a name or code', async () => {
    const { client, request } = clientAnswering({ found: false, matches: [], more: false });
    await registrationCheckCalls(client).check({ q: 'AB-1001' });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/sales/registration-check?q=AB-1001' }),
    );
  });

  it('hands on the four keys of a child, never a phone', async () => {
    const leaky = { ...VIEW, matches: [{ ...MATCH, phone: '+966500000000' }] };
    const read = await registrationCheckCalls(clientAnswering(leaky).client).check({
      q: 'AB-1001',
    });
    expect(read).toEqual(VIEW);
  });

  it('throws bad_response for a child without a code', async () => {
    const broken = { ...VIEW, matches: [{ ...MATCH, code: undefined }] };
    const failure = await registrationCheckCalls(clientAnswering(broken).client)
      .check({ q: 'AB-1001' })
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
