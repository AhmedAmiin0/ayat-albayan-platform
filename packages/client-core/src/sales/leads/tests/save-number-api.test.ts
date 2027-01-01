import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { saveNumberCalls } from '../save-number-api';

const PHONE = '+966501234567';
const SAVED = { lead_id: '00000000-0000-4000-8000-000000000001', created: true };

const answering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { calls: saveNumberCalls(callWith({ request })), request };
};

describe('saveNumberCalls', () => {
  it('posts the encoded number of the chat, with no body, and answers the lead', async () => {
    const { calls, request } = answering(SAVED);
    await expect(calls.save(PHONE)).resolves.toEqual(SAVED);
    expect(request).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        method: 'POST',
        path: `/threads/${encodeURIComponent(PHONE)}/lead`,
      }),
    );
    expect(request).toHaveBeenCalledWith(expect.not.objectContaining({ body: expect.anything() }));
  });

  it('throws bad_response for an answer that names no lead', async () => {
    const { calls } = answering({ created: true });
    const failure = await calls.save(PHONE).catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
