import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { CampaignFromPicks } from '@/features/crm/campaigns/CampaignFromPicks';
import { renderCampaigns } from '@/features/crm/campaigns/testing/campaigns-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));
afterEach(() => mockApi.reset());

const IDS = ['b7700000-0000-4000-8000-000000000001', 'b7700000-0000-4000-8000-000000000002'];
const DRAFT = 'b7700000-0000-4000-8000-000000000009';

describe('«حملة» on the contacts bulk bar', () => {
  it('hidden while the section is off or without broadcast.send', () => {
    renderCampaigns(<CampaignFromPicks ids={IDS} />, { on: false });
    renderCampaigns(<CampaignFromPicks ids={IDS} />, { keys: ['contacts.read'] });
    expect(screen.queryByRole('button', { name: t.crm.campaigns.fromPicks })).toBeNull();
  });

  it('makes a draft of exactly the picked people and opens it', async () => {
    mockApi.answer('POST', '/crm/broadcasts', { id: DRAFT });
    renderCampaigns(<CampaignFromPicks ids={IDS} />);
    fireEvent.click(screen.getByRole('button', { name: t.crm.campaigns.fromPicks }));
    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: '/admin/campaigns/$id', params: { id: DRAFT } }),
    );
    expect(mockApi.writes()[0]?.body).toEqual({ contact_ids: IDS });
  });
});
