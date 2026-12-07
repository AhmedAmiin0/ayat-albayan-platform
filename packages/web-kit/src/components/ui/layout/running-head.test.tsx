import { act, render, screen } from '@testing-library/react';
import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RunningHead } from './running-head';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-01T12:20:30Z'));
});
afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  vi.useRealTimers();
});

describe('RunningHead', () => {
  it('shows crumbs, both calendars and the Riyadh / Cairo clocks in 12 h', () => {
    render(<RunningHead crumbs={<nav aria-label={t.common.breadcrumbs}>{t.nav.students}</nav>} />);
    expect(screen.getByRole('navigation', { name: t.common.breadcrumbs }).textContent).toBe(
      t.nav.students,
    );
    expect(screen.getByText('الخميس 1 أكتوبر 2026')).toBeTruthy();
    expect(screen.getByText('20 ربيع الآخر 1448 هـ')).toBeTruthy();
    expect(screen.getByText(t.runningHead.riyadh).textContent).toBe(
      `${t.runningHead.riyadh}3:20 م`,
    );
    expect(screen.getByText(t.runningHead.cairo).textContent).toBe(`${t.runningHead.cairo}3:20 م`);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('renders the `end` slot after the clocks', () => {
    render(<RunningHead end={<button type="button">{t.bell.open}</button>} />);
    const bell = screen.getByRole('button', { name: t.bell.open });
    const cairo = screen.getByText(t.runningHead.cairo);
    expect(cairo.compareDocumentPosition(bell) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('ticks on the minute boundary', () => {
    render(<RunningHead />);
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByText(t.runningHead.riyadh).textContent).toContain('3:21 م');
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByText(t.runningHead.riyadh).textContent).toContain('3:22 م');
  });

  it('shows the server time and ticks on the server minute (a device 2 h 10 s behind)', () => {
    learnServerTime('Thu, 01 Oct 2026 14:20:40 GMT', deviceNowMs());
    render(<RunningHead />);
    expect(screen.getByText(t.runningHead.riyadh).textContent).toContain('5:20 م');
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(screen.getByText(t.runningHead.riyadh).textContent).toContain('5:21 م');
  });
});
