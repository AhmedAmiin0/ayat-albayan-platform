import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError } from '@ab/client-core';
import { aBroadcast } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { CampaignPage } from '@/features/crm/campaigns/CampaignPage';
import { renderCampaigns } from '@/features/crm/campaigns/testing/campaigns-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
  useNavigate: () => vi.fn(),
}));

afterEach(() => mockApi.reset());
const C = t.crm.campaigns;
const draft = aBroadcast().build();
const ONE = `/crm/broadcasts/${draft.id}`;
const preview = {
  total: 2,
  left_out: { stopped: 1 },
  counts_only: false,
  sample_name: 'أحمد',
  body: 'السلام عليكم أحمد',
};

async function toReview() {
  mockApi.answer('GET', ONE, { ...draft, template_key: 'offer', sender_key: draft.id });
  mockApi.answer('GET', '/crm/broadcasts/templates', { items: [] });
  mockApi.answer('GET', '/crm/tags', { items: [] });
  mockApi.answer('GET', '/crm/contact-views', { items: [] });
  mockApi.answer('PATCH', ONE, { ...draft, version: 2 });
  mockApi.answer('GET', `${ONE}/preview`, preview);
  renderCampaigns(<CampaignPage id={draft.id} />);
  fireEvent.click(await screen.findByRole('button', { name: C.actions.next }));
  fireEvent.click(await screen.findByRole('button', { name: C.actions.next }));
}

describe('a campaign draft: the three steps', () => {
  it('opens on the audience step with both ticks off; the name is saved', async () => {
    mockApi.answer('GET', ONE, draft);
    renderCampaigns(<CampaignPage id={draft.id} />);
    const tick = async (name: string) =>
      Reflect.get(await screen.findByRole('checkbox', { name }), 'checked');
    expect([await tick(C.ticks.families), await tick(C.ticks.neverWrote)]).toEqual([false, false]);
    mockApi.answer('PATCH', ONE, draft);
    fireEvent.change(screen.getByRole('textbox', { name: C.name }), { target: { value: 'عرض' } });
    fireEvent.click(screen.getByRole('button', { name: C.actions.next }));
    await vi.waitFor(() => expect(mockApi.writes()[0]?.body).toMatchObject({ name: 'عرض' }));
  });

  it('the next save carries the last answered version; the review can go back', async () => {
    await toReview();
    const saves = mockApi.writes().filter((w) => w.method === 'PATCH');
    expect(saves.map((w) => z.object({ version: z.int() }).parse(w.body).version)).toEqual([1, 2]);
    await screen.findByText(C.restHours);
    fireEvent.click(screen.getByRole('button', { name: C.actions.back }));
    expect(await screen.findByRole('button', { name: C.actions.next })).toBeTruthy();
  });

  it('the review says who it reaches and why some are left out, and the message as sent', async () => {
    await toReview();
    expect(await screen.findByText(C.reach.replace('{n}', '2').replace('{m}', '1'))).toBeTruthy();
    expect(screen.getByText(`${C.reasons.stopped}: 1`)).toBeTruthy();
    expect(screen.getByText('السلام عليكم أحمد')).toBeTruthy();
    expect(screen.getByText(C.restHours)).toBeTruthy();
  });

  it('nothing starts before the person confirms the count; the start carries that count', async () => {
    await toReview();
    mockApi.answer('POST', `${ONE}/start`, { state: 'running', version: 3 });
    fireEvent.click(await screen.findByRole('button', { name: C.actions.start }));
    expect(mockApi.writes().some((w) => w.path.endsWith('/start'))).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: t.common.confirm }));
    await vi.waitFor(() => {
      const start = mockApi.writes().find((w) => w.path.endsWith('/start'));
      expect(start?.body).toEqual({
        version: draft.version,
        seen: { total: 2, left_out: { stopped: 1 } },
      });
    });
  });

  it('a count that changed meanwhile is told with the new number, and nothing started', async () => {
    await toReview();
    mockApi.onWrite(() =>
      Promise.reject(
        new ApiError(409, {
          code: 'estimate_changed',
          message: 'estimate_changed',
          total: 3,
          left_out: {},
        }),
      ),
    );
    fireEvent.click(await screen.findByRole('button', { name: C.actions.start }));
    fireEvent.click(screen.getByRole('button', { name: t.common.confirm }));
    expect(
      await screen.findByText(C.estimateChanged.replace('{n}', '3').replace('{old}', '2')),
    ).toBeTruthy();
  });
});

describe('a started campaign: its report', () => {
  it('a held campaign says why and offers «متابعة»', async () => {
    mockApi.answer('GET', ONE, aBroadcast().held('no_balance').build());
    mockApi.answer('GET', `${ONE}/people`, {
      items: [],
      next_cursor: null,
      server_now: draft.server_now,
    });
    renderCampaigns(<CampaignPage id={draft.id} />);
    expect(
      await screen.findByText(C.held.replace('{reason}', C.holdReasons.no_balance)),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: C.actions.resume })).toBeTruthy();
  });

  it('without inbox.read: counts only, the people are never asked for', async () => {
    mockApi.answer('GET', ONE, aBroadcast().running().build());
    renderCampaigns(<CampaignPage id={draft.id} />, { keys: ['broadcast.send'] });
    expect(await screen.findByText(C.review.countsOnly)).toBeTruthy();
    expect(mockApi.reads().some((r) => r.path.includes('/people'))).toBe(false);
  });

  it('cancel asks first; nothing moves until the person confirms', async () => {
    mockApi.answer('GET', ONE, aBroadcast().running().build());
    renderCampaigns(<CampaignPage id={draft.id} />, { keys: ['broadcast.send'] });
    fireEvent.click(await screen.findByRole('button', { name: C.actions.cancel }));
    const ask = screen.getByRole('group', { name: C.actions.cancelConfirm });
    expect(mockApi.writes()).toEqual([]);
    fireEvent.click(within(ask).getByRole('button', { name: C.actions.cancel }));
    await vi.waitFor(() => expect(mockApi.writes()[0]?.body).toMatchObject({ to: 'cancelled' }));
  });

  it('with the switch off: not found, nothing asked', () => {
    renderCampaigns(<CampaignPage id={draft.id} />, { on: false });
    expect(screen.getByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });
});
