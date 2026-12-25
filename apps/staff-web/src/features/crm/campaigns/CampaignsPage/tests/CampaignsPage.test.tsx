import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { CampaignsPage } from '@/features/crm/campaigns/CampaignsPage';
import { aList, aRow } from '@/features/crm/campaigns/testing/campaigns-fixture';
import { renderCampaigns } from '@/features/crm/campaigns/testing/campaigns-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));

afterEach(() => {
  mockApi.reset();
  navigate.mockReset();
});
const C = t.crm.campaigns;

describe('the campaigns list', () => {
  it('with the switch off: not found, and nothing is asked', () => {
    renderCampaigns(<CampaignsPage />, { on: false });
    expect(screen.getByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });

  it('without broadcast.send: not found, and nothing is asked', () => {
    renderCampaigns(<CampaignsPage />, { keys: ['inbox.read'] });
    expect(screen.getByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });

  it('one table of campaigns with their state, and «اليوم»', async () => {
    mockApi.answer(
      'GET',
      '/crm/broadcasts',
      aList([aRow(1), aRow(2, { state: 'held', held_reason: 'no_balance' })]),
    );
    renderCampaigns(<CampaignsPage />);
    const table = await screen.findByRole('table');
    expect(within(table).getByText('حملة 1')).toBeTruthy();
    expect(within(table).getByText(C.states.held)).toBeTruthy();
    expect(
      screen.getByText(
        C.today.replace('{rows}', '12').replace('{cap}', '250').replace('{room}', '180'),
      ),
    ).toBeTruthy();
    expect(screen.getAllByRole('table')).toHaveLength(1);
  });

  it('nothing yet: the empty state with «حملة جديدة»', async () => {
    mockApi.answer('GET', '/crm/broadcasts', aList([]));
    renderCampaigns(<CampaignsPage />);
    expect(await screen.findByText(C.empty.title)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: C.new }).length).toBeGreaterThan(0);
  });

  it('a failed read offers a retry', async () => {
    mockApi.onRead(() => {
      throw new ApiError(500, { code: 'internal_server_error' });
    });
    renderCampaigns(<CampaignsPage />);
    expect(await screen.findByRole('button', { name: t.common.retry })).toBeTruthy();
  });

  it('«حملة جديدة» makes a draft and opens it', async () => {
    mockApi.answer('GET', '/crm/broadcasts', aList([]));
    mockApi.answer('POST', '/crm/broadcasts', { id: aRow(3).id });
    renderCampaigns(<CampaignsPage />);
    (await screen.findAllByRole('button', { name: C.new }))[0]?.click();
    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        to: '/admin/campaigns/$id',
        params: { id: aRow(3).id },
      }),
    );
  });
  it('a row menu never cancels in one click and calls unscheduling by its name', async () => {
    mockApi.answer('GET', '/crm/broadcasts', aList([aRow(1, { state: 'scheduled' })]));
    renderCampaigns(<CampaignsPage />);
    const name = t.common.rowActions.replace('{name}', 'حملة 1');
    fireEvent.click(await screen.findByRole('button', { name }));
    const items = (await screen.findAllByRole('menuitem')).map((item) => item.textContent);
    expect(items).toContain(C.actions.unschedule);
    expect(items).not.toContain(C.actions.cancel);
    expect(items).not.toContain(C.actions.schedule);
  });
});
