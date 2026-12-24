import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { aBoard, answerBoard, answerPage } from '@/features/sales/pipeline/testing/pipeline-api';
import { renderPipeline } from '@/features/sales/pipeline/testing/pipeline-harness';

// Room for the cards (owner, docs/77 «The screens»): one title row on a computer, one control
// row under the app bar on a phone; the subtitle and the note wait behind the More menu.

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
const card = aPipelineCard().named('عميل المسار').build();
const shown = (el: HTMLElement): boolean => el.closest('[hidden]') === null;
const narrow = () =>
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: q.includes('max-width: 47.99rem'),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));

describe('the pipeline head', () => {
  it('one title row: the title, the view tabs, the labelled owner filter and «المزيد»', async () => {
    answerBoard(mockApi, aBoard([card]));
    renderPipeline();
    await screen.findByText('عميل المسار');
    const head = screen.getByRole('heading', { name: P.title }).closest('[data-page-head]');
    if (!(head instanceof HTMLElement)) throw new Error('no page head');
    expect(within(head).getByRole('tablist', { name: P.views })).toBeTruthy();
    expect(shown(within(head).getByText(P.owner.label))).toBe(true);
    expect(within(head).getByRole('combobox', { name: P.owner.label })).toBeTruthy();
    expect(within(head).getByRole('button', { name: t.common.more })).toBeTruthy();
  });

  it('the subtitle and the note open from «المزيد», by click or keyboard', async () => {
    answerBoard(mockApi, aBoard([card]));
    renderPipeline();
    await screen.findByText('عميل المسار');
    expect(shown(screen.getByText(P.note))).toBe(false);
    const more = screen.getByRole('button', { name: t.common.more });
    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(shown(screen.getByText(P.note))).toBe(true);
    expect(shown(screen.getByText(P.subtitle))).toBe(true);
  });

  it('under 768 px: one row of chips, then the owner filter and «المزيد»', async () => {
    narrow();
    answerBoard(mockApi, aBoard([card]));
    answerPage(mockApi, { stage: 'new', items: [card] });
    renderPipeline();
    await screen.findByText('عميل المسار');
    const chips = screen.getByRole('tablist', { name: P.stages });
    const row = chips.parentElement?.parentElement;
    if (!(row instanceof HTMLElement)) throw new Error('no chip row');
    expect(shown(within(row).getByRole('combobox', { name: P.owner.label }))).toBe(true);
    fireEvent.click(within(row).getByRole('button', { name: t.common.more }));
    expect(shown(screen.getByText(P.note))).toBe(true);
    expect(screen.getByRole('heading', { name: P.title }).className).toContain('max-md:sr-only');
  });

  it('every landmark has its own spoken name', async () => {
    answerBoard(mockApi, aBoard([card]));
    answerPage(mockApi, { stage: 'new', items: [card], next: 'c2' });
    renderPipeline({ search: { tab: 'list', stage: 'new' } });
    await screen.findAllByText('عميل المسار');
    expect(screen.getByRole('tablist', { name: P.views })).toBeTruthy();
    expect(screen.getByRole('tablist', { name: P.stages })).toBeTruthy();
    expect(await screen.findByRole('navigation', { name: t.common.pages })).toBeTruthy();
    expect(screen.queryAllByRole('tablist', { name: P.title })).toEqual([]);
  });
});
