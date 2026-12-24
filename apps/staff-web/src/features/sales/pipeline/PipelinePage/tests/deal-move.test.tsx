import { aDealBoard, aDealCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { createEvent, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { answerDealBoard, DEAL_KEYS } from '@/features/sales/pipeline/testing/deal-api';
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

/** A name inside a sentence is isolated (U+2068 … U+2069). */
const iso = (name: string) => `\u2068${name}\u2069`;
afterEach(() => mockApi.reset());
const P = t.crm.pipeline;
const D = P.deals;
const TITLE = 'ع'.repeat(60);
const deal = aDealCard().titled(TITLE).build();
const board = aDealBoard().withCards([deal]).build();
const [first, second] = board.stages;
const MOVE = `/crm/pipeline/deals/${deal.deal_id}/move`;

async function openDialog() {
  answerDealBoard(mockApi, board);
  renderPipeline({ keys: [...DEAL_KEYS], source: 'custom' });
  fireEvent.click(
    await screen.findByRole('button', { name: P.card.moveSpoken.replace('{name}', iso(TITLE)) }),
  );
  return screen.findByRole('dialog', { name: D.moveTitle.replace('{title}', iso(TITLE)) });
}

describe('moving a deal', () => {
  it('every other stage is a button, the current one plain text; a pick moves at once', async () => {
    mockApi.answer('POST', MOVE, { deal_id: deal.deal_id, stage_id: second?.id, moved: true });
    const dialog = await openDialog();
    expect(within(dialog).getByText(P.move.current)).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: first?.name })).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: second?.name }));
    const toast = await screen.findByRole('status');
    expect(toast.textContent).toContain(iso(TITLE));
    expect(toast.textContent).toContain(iso(second?.name ?? ''));
    expect(within(toast).getByRole('button', { name: P.move.view })).toBeTruthy();
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ path: MOVE, body: { from: first?.id, to: second?.id } }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each([
    [
      new ApiError(409, { code: 'stage_changed', stage: 'd2000000-0000-4000-8000-000000000002' }),
      D.stageChanged.replace('{stage}', iso('عرض السعر')),
    ],
    [new ApiError(404, { code: 'not_found' }), D.gone],
  ])('a deal moved or gone meanwhile: the dialog closes and says why (%s)', async (e, words) => {
    mockApi.onWrite(() => Promise.reject(e));
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: second?.name }));
    expect((await screen.findByRole('status')).textContent).toContain(words);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offline: stays in the dialog and says why', async () => {
    mockApi.onWrite(() => Promise.reject(new TypeError('Failed to fetch')));
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: second?.name }));
    expect(await within(dialog).findByText(P.errors.failed)).toBeTruthy();
  });

  it('a drop on another stage moves without asking', async () => {
    mockApi.answer('POST', MOVE, { deal_id: deal.deal_id, stage_id: second?.id, moved: true });
    answerDealBoard(mockApi, board);
    renderPipeline({ keys: [...DEAL_KEYS], source: 'custom' });
    await screen.findByRole('article', { name: TITLE });
    const column = screen.getByRole('region', { name: /عرض السعر/ });
    const event = createEvent.drop(column);
    Object.defineProperty(event, 'dataTransfer', { value: { getData: () => deal.deal_id } });
    fireEvent(column, event);
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { from: first?.id, to: second?.id } }),
    );
  });
});
