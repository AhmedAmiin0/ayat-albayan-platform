import { aDealBoard, aDealCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { act, createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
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
afterEach(() => mockApi.reset());

// A drop moves at once, so another deal's dialog can be open when the first answer arrives: it
// must stay open, unblamed, and the first answer is said in the toast.

const P = t.crm.pipeline;
const iso = (text: string) => `\u2068${text}\u2069`;
const A = aDealCard().withId('d3000000-0000-4000-8000-0000000000a1').titled('أولى').build();
const B = aDealCard().withId('d3000000-0000-4000-8000-0000000000b2').titled('ثانية').build();
const board = aDealBoard().withCards([A, B]).build();
const later: { settle?: (answer: unknown) => void; fail?: (e: unknown) => void } = {};
const held = () => new Promise((settle, fail) => Object.assign(later, { settle, fail }));

async function dropAThenOpenB() {
  answerDealBoard(mockApi, board);
  renderPipeline({ keys: [...DEAL_KEYS], source: 'custom' });
  await screen.findByRole('article', { name: 'أولى' });
  mockApi.onWrite(held);
  const column = screen.getByRole('region', { name: /عرض السعر/ });
  const event = createEvent.drop(column);
  Object.defineProperty(event, 'dataTransfer', { value: { getData: () => A.deal_id } });
  fireEvent(column, event);
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  const name = P.card.moveSpoken.replace('{name}', iso('ثانية'));
  fireEvent.click(screen.getByRole('button', { name }));
  return screen.findByRole('dialog', { name: P.deals.moveTitle.replace('{title}', iso('ثانية')) });
}

describe('a late deal answer', () => {
  it('a landed move closes no other dialog and is said', async () => {
    const dialog = await dropAThenOpenB();
    await act(async () =>
      later.settle?.({ deal_id: A.deal_id, stage_id: B.stage_id, moved: true }),
    );
    expect((await screen.findByRole('status')).textContent).toContain(iso('أولى'));
    expect(dialog.isConnected).toBe(true);
  });

  it.each([
    [new ApiError(404, { code: 'not_found' }), P.deals.gone],
    [new TypeError('Failed to fetch'), P.errors.failed],
  ])('a refusal neither closes nor blames the other dialog, and is said (%s)', async (e, words) => {
    const dialog = await dropAThenOpenB();
    await act(async () => later.fail?.(e));
    expect((await screen.findByRole('status')).textContent).toContain(words);
    expect(dialog.isConnected).toBe(true);
    expect(within(dialog).queryByText(words)).toBeNull();
  });

  it('a failure is said although a second move was sent meanwhile', async () => {
    const dialog = await dropAThenOpenB();
    const first = later.fail;
    mockApi.onWrite(() => new Promise(() => undefined));
    fireEvent.click(within(dialog).getByRole('button', { name: 'عرض السعر' }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
    await act(async () => first?.(new TypeError('Failed to fetch')));
    expect((await screen.findByRole('status')).textContent).toContain(P.errors.failed);
  });
});
