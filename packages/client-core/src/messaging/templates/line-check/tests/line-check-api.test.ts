import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { lineCheckCalls } from '../line-check-api';

const VIEW = {
  line: 'chat',
  configured: false,
  provider: 'meta',
  gaps: ['WA_CHAT_TOKEN'],
  duplicate_chat_phone: false,
  phone_number_id: null,
  waba_id: null,
  app_id: null,
  display_phone_number: null,
  verified_name: null,
  quality_rating: null,
  status: null,
  name_status: null,
  code_verification_status: null,
  subscribed_apps: null,
  errors: [],
  checked_at: '2026-10-10T08:00:00.000Z',
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('line check calls', () => {
  it('posts the check on the path of today, with no body', async () => {
    const { client, request } = clientAnswering([VIEW]);
    await expect(lineCheckCalls(client).check()).resolves.toEqual([VIEW]);
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ method: 'POST', path: '/messaging/lines/check' })],
    ]);
  });

  it('refuses an answer whose line it does not know', async () => {
    const { client } = clientAnswering([{ ...VIEW, line: 'sales' }]);
    await expect(lineCheckCalls(client).check()).rejects.toBeInstanceOf(ApiError);
  });
});
