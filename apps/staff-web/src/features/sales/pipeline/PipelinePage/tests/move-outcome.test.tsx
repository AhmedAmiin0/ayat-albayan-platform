import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { aBoard, answerBoard, movesOf } from '@/features/sales/pipeline/testing/pipeline-api';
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

const P = t.crm.pipeline;
const S = t.enums.leadStatus;
const FIRST = 'e1000000-0000-4000-8000-0000000000a1';
const SECOND = 'e1000000-0000-4000-8000-0000000000b2';
const cardOf = (id: string, name: string, moves = movesOf('new')) =>
  aPipelineCard().withId(id).named(name).withMoves(moves).build();
const cards = [cardOf(FIRST, 'first'), cardOf(SECOND, 'second')];

const open = async (name: string) => {
  const spoken = P.card.moveSpoken.replace('{name}', name);
  fireEvent.click(await screen.findByRole('button', { name: spoken }));
  return screen.findByRole('dialog');
};
const escape = async () => {
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
};
/** The first card sent to «contacted» and its dialog closed before the server answers. */
async function sentAndClosed() {
  const answer: { resolve?: (body: unknown) => void; reject?: (e: Error) => void } = {};
  mockApi.onWrite(
    () => new Promise((resolve, reject) => Object.assign(answer, { resolve, reject })),
  );
  answerBoard(mockApi, aBoard(cards));
  renderPipeline();
  const dialog = await open('first');
  fireEvent.click(within(dialog).getByRole('button', { name: S.contacted }));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  await escape();
  return answer;
}

describe('what follows a move', () => {
  it('a move that fails after its dialog was closed is said as a toast', async () => {
    const answer = await sentAndClosed();
    answer.reject?.(new TypeError('Failed to fetch'));
    expect((await screen.findByRole('status')).textContent).toContain(P.errors.failed);
  });

  it("another card's dialog neither shows that failure nor closes when the move lands", async () => {
    const answer = await sentAndClosed();
    const second = await open('second');
    answer.resolve?.({ stage: 'contacted', moved: true });
    await screen.findByRole('status');
    expect(screen.getByRole('dialog')).toBe(second);
    await new Promise((settled) => setTimeout(settled, 20));
    expect(second.contains(document.activeElement)).toBe(true);
  });

  it('a failure in its own dialog is not said twice once that closes', async () => {
    mockApi.onWrite(() => Promise.reject(new TypeError('Failed to fetch')));
    answerBoard(mockApi, aBoard(cards));
    renderPipeline();
    const dialog = await open('first');
    fireEvent.click(within(dialog).getByRole('button', { name: S.contacted }));
    expect((await within(dialog).findByRole('alert')).textContent).toContain(P.errors.failed);
    await escape();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('focus lands on the moved card', async () => {
    mockApi.answer('POST', `/crm/pipeline/leads/${FIRST}/move`, {
      stage: 'contacted',
      moved: true,
    });
    answerBoard(mockApi, aBoard(cards));
    renderPipeline();
    const dialog = await open('first');
    fireEvent.click(within(dialog).getByRole('button', { name: S.contacted }));
    await waitFor(() => expect(document.activeElement?.id).toBe(`pipeline-card-${FIRST}`));
  });

  it('a closed stage without words this build knows is a plain row', async () => {
    const moves = movesOf('new', { lost: { kind: 'refused', reason: null } });
    answerBoard(mockApi, aBoard([cardOf(FIRST, 'first', moves)]));
    renderPipeline();
    const dialog = await open('first');
    expect(within(dialog).queryByRole('button', { name: S.lost })).toBeNull();
  });
});
