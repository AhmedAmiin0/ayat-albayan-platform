import { GATE_CONFIRM_TEXT, SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { sendGateCalls } from '../send-gate-api';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('send gate calls', () => {
  it('turns a switch on with its confirmation text and answers the settings', async () => {
    const { client, request } = clientAnswering(SETTING_DEFAULTS);
    const calls = sendGateCalls(client);
    const on = { on: true, confirmText: GATE_CONFIRM_TEXT.sending };
    await expect(calls.sending(on)).resolves.toEqual(SETTING_DEFAULTS);
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'PUT',
          path: '/messages/gate/sending',
          body: { on: true, confirmText: GATE_CONFIRM_TEXT.sending },
        }),
      ],
    ]);
  });

  it('sends automatic messages off and the cut-over tick on their own paths', async () => {
    const { client, request } = clientAnswering(SETTING_DEFAULTS);
    const calls = sendGateCalls(client);
    await calls.auto({ on: false });
    await calls.cutover({ done: true });
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'PUT',
          path: '/messages/gate/auto',
          body: { on: false },
        }),
      ],
      [
        expect.objectContaining({
          method: 'PUT',
          path: '/messages/gate/cutover',
          body: { done: true },
        }),
      ],
    ]);
  });

  it('refuses an answer that is not the full settings', async () => {
    const { client } = clientAnswering({ messaging_enabled: true });
    await expect(sendGateCalls(client).sending({ on: false })).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });
});
