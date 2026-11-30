import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { crmWebhookCalls } from '../crm-webhook-api';

const ANSWER = {
  data: { id: 'w-1', url: 'https://api.test.example/webhooks/wacrm', events: [], replaced: 2 },
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('crm webhook calls', () => {
  it('posts the registration on the path of today, with no body', async () => {
    const { client, request } = clientAnswering(ANSWER);
    await expect(crmWebhookCalls(client).register()).resolves.toEqual(ANSWER);
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ method: 'POST', path: '/settings/integrations/crm-webhook' })],
    ]);
  });

  it('refuses an answer without its endpoint', async () => {
    const { client } = clientAnswering({ data: null });
    await expect(crmWebhookCalls(client).register()).rejects.toBeInstanceOf(ApiError);
  });
});
