import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { WindowBanner } from './WindowBanner';

const DEVICE = new Date('2026-10-26T12:00:00Z');

afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  vi.useRealTimers();
});

it('the 24 h window is counted on the server clock: a device a day behind shows it closed', () => {
  vi.useFakeTimers({ now: DEVICE, toFake: ['Date', 'setInterval', 'clearInterval'] });
  learnServerTime('Tue, 27 Oct 2026 13:00:00 GMT', deviceNowMs());
  render(<WindowBanner thread={{ last_inbound_at: '2026-10-26T11:00:00Z' }} />);
  expect(screen.getByTestId('window-banner').getAttribute('data-open')).toBe('false');
});
