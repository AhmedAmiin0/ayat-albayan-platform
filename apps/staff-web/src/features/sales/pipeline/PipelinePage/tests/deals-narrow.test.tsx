import { aDealBoard, aDealCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  answerDealBoard,
  answerDealPage,
  DEAL_KEYS,
} from '@/features/sales/pipeline/testing/deal-api';
import { renderPipeline } from '@/features/sales/pipeline/testing/pipeline-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
  useNavigate: () => vi.fn(),
}));

afterEach(() => {
  mockApi.reset();
  vi.unstubAllGlobals();
});
const P = t.crm.pipeline;
const D = P.deals;
const keys = [...DEAL_KEYS];
const deal = aDealCard().titled('باقة الأخوين').build();
const board = aDealBoard().withCards([deal]).build();

describe('the deal page under 768 px', () => {
  it('under 768 px: the picker shares one row with «صفقة جديدة» only; the owner joins the chips', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('max-width: 47.99rem'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    answerDealBoard(mockApi, board);
    answerDealPage(mockApi, { stage: deal.stage_id, items: [deal] });
    renderPipeline({ keys, source: 'custom' });
    await screen.findAllByRole('article', { name: 'باقة الأخوين' });
    const head = screen.getByRole('heading', { name: P.title }).closest('[data-page-head]');
    if (!(head instanceof HTMLElement)) throw new Error('no page head');
    const picker = within(head).getByRole('combobox', { name: P.picker.label });
    expect(picker.parentElement?.className).toContain('flex-1');
    expect(within(head).getByRole('button', { name: D.new })).toBeTruthy();
    expect(within(head).queryByRole('combobox', { name: P.owner.label })).toBeNull();
    const chips = screen.getByRole('tablist', { name: P.stages });
    const row = chips.parentElement?.parentElement;
    if (!(row instanceof HTMLElement)) throw new Error('no chip row');
    expect(within(row).getByRole('combobox', { name: P.owner.label })).toBeTruthy();
  });
});
