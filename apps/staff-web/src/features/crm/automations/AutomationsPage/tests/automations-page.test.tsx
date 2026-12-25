import { anAutomation } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AutomationsPage } from '@/features/crm/automations/AutomationsPage';
import { renderAutomations } from '@/features/crm/automations/testing/automations-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/crm/automations/testing/fake-link')).FakeLink,
  useNavigate: () => vi.fn(),
}));

afterEach(() => mockApi.reset());

const w = t.crm.automations;
const row = (over = {}) => {
  const {
    draft: _d,
    problems: _p,
    live_published_at: _l,
    server_now: _s,
    ...r
  } = anAutomation().on().build();
  return { ...r, ...over };
};

describe('«الأتمتة»: the list', () => {
  it('with the section off shows not found and asks nothing', async () => {
    renderAutomations(<AutomationsPage />, { on: false });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });

  it('without automation.manage says so and asks nothing', async () => {
    renderAutomations(<AutomationsPage />, { keys: ['inbox.read'] });
    expect(await screen.findByText(w.noRight)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });

  it('lists each automation with its state in words, and marks an imported one', async () => {
    mockApi.answer('GET', '/crm/automations', {
      items: [
        row(),
        row({
          id: 'a7000000-0000-4000-8000-000000000009',
          name: 'قديمة',
          state: 'off',
          imported: true,
        }),
      ],
      server_now: '2027-01-04T09:00:00.000Z',
    });
    renderAutomations(<AutomationsPage />);
    expect(await screen.findByText(anAutomation().build().name)).toBeTruthy();
    expect(screen.getByText(w.states.on)).toBeTruthy();
    expect(screen.getByText(w.states.off)).toBeTruthy();
    expect(screen.getByText(w.imported)).toBeTruthy();
  });

  it('an empty list says how it fills', async () => {
    mockApi.answer('GET', '/crm/automations', {
      items: [],
      server_now: '2027-01-04T09:00:00.000Z',
    });
    renderAutomations(<AutomationsPage />);
    expect(await screen.findByText(w.empty)).toBeTruthy();
    expect(screen.getByRole('button', { name: w.new })).toBeTruthy();
  });
});
