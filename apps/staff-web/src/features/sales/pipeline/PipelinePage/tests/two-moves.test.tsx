import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PipelineMove } from '@ab/shared';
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
const spoken = (name: string) => P.card.moveSpoken.replace('{name}', name);

async function showTwo() {
  answerBoard(mockApi, aBoard([cardOf(FIRST, 'first'), cardOf(SECOND, 'second')]));
  renderPipeline();
  await screen.findByRole('button', { name: spoken('first') });
}
async function drag(id: string, sent: number) {
  const column = screen.getByRole('region', { name: new RegExp(S.contacted) });
  fireEvent.drop(column, { dataTransfer: { getData: () => id } });
  await waitFor(() => expect(mockApi.writes()).toHaveLength(sent));
}

describe('one move after another', () => {
  it('a move that lands right after a failed one is said', async () => {
    await showTwo();
    mockApi.onWrite(() => Promise.reject(new TypeError('Failed to fetch')));
    await drag(FIRST, 1);
    expect((await screen.findByRole('status')).textContent).toContain(P.errors.failed);
    mockApi.onWrite(async () => ({ stage: 'contacted', moved: true }));
    await drag(FIRST, 2);
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('first'));
  });

  it('a failure is said although a second move was sent meanwhile', async () => {
    const first: { reject?: (e: Error) => void } = {};
    await showTwo();
    mockApi.onWrite(() => new Promise((_done, reject) => Object.assign(first, { reject })));
    await drag(FIRST, 1);
    mockApi.onWrite(() => new Promise(() => undefined));
    await drag(SECOND, 2);
    await act(async () => first.reject?.(new TypeError('Failed to fetch')));
    expect((await screen.findByRole('status')).textContent).toContain(P.errors.failed);
  });
});

describe('an answer this build has no words for', () => {
  it.each<Partial<PipelineMove>>([
    { kind: 'confirm', reason: null },
    { kind: 'action', reason: null, opens: 'wizard' },
  ])('is a closed row, never a button without its reason (%o)', async (answer) => {
    answerBoard(mockApi, aBoard([cardOf(FIRST, 'first', movesOf('new', { lost: answer }))]));
    renderPipeline();
    fireEvent.click(await screen.findByRole('button', { name: spoken('first') }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: S.lost })).toBeNull();
  });
});
