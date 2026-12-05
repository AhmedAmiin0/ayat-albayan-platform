import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import { t, teacherLabel } from '@ab/web-kit';
import { mockApi, renderPage } from './payouts-page.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

describe('PayoutsPage approve (docs/66 UX-R2-42)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('the row button is disabled while its approve runs, so a second press sends nothing', async () => {
    renderPage();
    let finish = (): void => undefined;
    mockApi.onWrite(() => new Promise((done) => (finish = () => done(PAYOUT))));
    fireEvent.click(await screen.findByRole('button', { name: t.payouts.approve }));
    const busy = await screen.findByRole('button', { name: t.payouts.approving });
    expect(busy.hasAttribute('disabled')).toBe(true);
    fireEvent.click(busy);
    expect(mockApi.writes().filter((w) => w.path === '/payouts/po-1/approve')).toHaveLength(1);
    finish();
  });

  it('a done approve names the teacher in a toast', async () => {
    renderPage();
    mockApi.onWrite(() => PAYOUT);
    fireEvent.click(await screen.findByRole('button', { name: t.payouts.approve }));
    const note = t.payouts.approved.replace('{teacher}', teacherLabel(PAYOUT.teacher));
    expect(await screen.findByText(note)).toBeTruthy();
  });

  it('a refused approve shows the reason and no toast', async () => {
    renderPage();
    mockApi.onWrite(() => {
      throw new Error('invalid_transition');
    });
    fireEvent.click(await screen.findByRole('button', { name: t.payouts.approve }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    const note = t.payouts.approved.replace('{teacher}', teacherLabel(PAYOUT.teacher));
    expect(screen.queryByText(note)).toBeNull();
  });
});
