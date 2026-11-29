import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SETTINGS } from '@/test/settings-fixture';
import { t } from '@ab/web-kit';
import type { InboxLead } from '@/features/messaging/inbox/api/api';
import { lead, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { LeadPanel } from '@/features/messaging/inbox/lead/LeadPanel/LeadPanel';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

function renderPanel(row: InboxLead = lead()) {
  routeFetch(apiFetch, [
    [
      '/leads?',
      {
        items: [lead({ id: 'other', phone_e164: '+966501234500' }), row],
        total: 2,
        page: 1,
        pageSize: 5,
      },
    ],
    ['/settings', SETTINGS],
  ]);
  renderWithClient(<LeadPanel phone={PHONE} />);
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('lead panel follow-ups (R-LEAD-05)', () => {
  it('shows the next automatic follow-up and pauses it for this lead', async () => {
    renderPanel(
      lead({ status: 'no_reply', next_follow_up_at: '2026-10-03T07:00:00Z', follow_up_stage: 1 }),
    );
    expect(await screen.findByText(/^المتابعة القادمة /)).toBeTruthy();
    expect(
      await screen.findByText(t.followUps.stage.replace('{n}', '1').replace('{total}', '2')),
    ).toBeTruthy();
    apiSend.mockResolvedValue(lead({ follow_up_paused: true }));
    fireEvent.click(screen.getByRole('button', { name: t.followUps.pause }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PATCH', '/leads/lead-1/follow-up', { paused: true }),
    );
  });

  it('says why the due follow-up has not gone out (no stale «المتابعة القادمة» in the past)', async () => {
    renderPanel(
      lead({
        status: 'no_reply',
        next_follow_up_at: '2026-09-27T07:00:00Z',
        follow_up_note: 'waiting_template',
      }),
    );
    expect(await screen.findByText(t.followUps.waitingTemplate)).toBeTruthy();
    expect(screen.queryByText(/^المتابعة القادمة /)).toBeNull();
  });

  it('a lead who sent «وقف» shows it, and resuming asks first', async () => {
    renderPanel(lead({ status: 'no_reply', follow_up_paused: true, follow_up_paused_by: 'lead' }));
    expect(await screen.findByText(t.followUps.pausedByLead)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.followUps.resume }));
    const dialog = screen.getByRole('dialog', { name: t.followUps.resumeLeadTitle });
    expect(apiSend).not.toHaveBeenCalled();
    apiSend.mockResolvedValue(lead({ follow_up_paused: false }));
    fireEvent.click(within(dialog).getByRole('button', { name: t.followUps.resumeLeadYes }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PATCH', '/leads/lead-1/follow-up', { paused: false }),
    );
  });
});
