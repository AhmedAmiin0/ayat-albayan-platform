import { GATE_CONFIRM_TEXT, SETTING_DEFAULTS } from '@ab/settings';
import ar from '@ab/shared/i18n/ar.json';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendGateChange } from './gate-api';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => mockApi.onWrite(() => SETTING_DEFAULTS));
afterEach(() => mockApi.reset('write'));

describe('sendGateChange: the gate routes (docs/26 §2f, 26-P0)', () => {
  it('sending ON: PUT /messages/gate/sending with the confirmation text; answers the settings', async () => {
    await expect(sendGateChange({ sending: true })).resolves.toEqual(SETTING_DEFAULTS);
    expect(mockApi.writes()).toContainEqual({
      method: 'PUT',
      path: '/messages/gate/sending',
      body: {
        on: true,
        confirmText: GATE_CONFIRM_TEXT.sending,
      },
    });
  });

  it('sending OFF: no confirmation text at all', async () => {
    await sendGateChange({ sending: false });
    expect(mockApi.writes()).toContainEqual({
      method: 'PUT',
      path: '/messages/gate/sending',
      body: { on: false },
    });
  });

  it('automatic messages: ON with its own text, OFF without', async () => {
    await sendGateChange({ auto: true });
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'PUT',
      path: '/messages/gate/auto',
      body: { on: true, confirmText: GATE_CONFIRM_TEXT.auto },
    });
    await sendGateChange({ auto: false });
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'PUT',
      path: '/messages/gate/auto',
      body: { on: false },
    });
  });

  it('the CRM cut-over tick: PUT /messages/gate/cutover {done}, both ways', async () => {
    await sendGateChange({ cutover: true });
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'PUT',
      path: '/messages/gate/cutover',
      body: { done: true },
    });
    await sendGateChange({ cutover: false });
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'PUT',
      path: '/messages/gate/cutover',
      body: { done: false },
    });
    expect(mockApi.writes()).not.toContainEqual({
      method: 'PATCH',
      path: expect.anything(),
      body: expect.anything(),
    });
  });
});

describe('GATE_CONFIRM_TEXT (pinned to the words the dialog shows)', () => {
  it('equals ar.json templates.settings.enableYes / autoEnableYes', () => {
    expect(GATE_CONFIRM_TEXT.sending).toBe(ar.templates.settings.enableYes);
    expect(GATE_CONFIRM_TEXT.auto).toBe(ar.templates.settings.autoEnableYes);
  });
});
