import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  GATE,
  json,
  OPEN_VIEW,
  showGate,
  stubApi,
} from '@/features/platform/short-links-gate/gate.test-kit';

const G = t.shortLinks.gate;

beforeEach(() => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('ar');
});
afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  cleanup();
  vi.unstubAllGlobals();
});

it('a device two hours behind the api still waits before «أعد إرسال الرمز»', async () => {
  learnServerTime(new Date(deviceNowMs() + 2 * 3_600_000).toUTCString(), deviceNowMs());
  stubApi({
    [`GET ${GATE}`]: () => json(200, OPEN_VIEW),
    [`POST ${GATE}/otp/start`]: () => new Response(null, { status: 202 }),
  });
  showGate();
  const field = await screen.findByLabelText(t.familyAuth.phone);
  fireEvent.change(field, { target: { value: '0500000004' } });
  fireEvent.click(screen.getByRole('button', { name: G.sendCode }));
  expect(await screen.findByText(G.codeTitle)).toBeTruthy();
  const wait = G.resendIn.split('{seconds}')[0] ?? '';
  const resend = screen.getByRole('button', { name: new RegExp(`^${wait}`) });
  expect(resend).toHaveProperty('disabled', true);
});
