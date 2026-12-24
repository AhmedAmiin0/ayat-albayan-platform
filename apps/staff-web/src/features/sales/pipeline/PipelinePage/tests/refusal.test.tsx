import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { aBoard, answerBoard, movesOf } from '@/features/sales/pipeline/testing/pipeline-api';
import { renderPipeline } from '@/features/sales/pipeline/testing/pipeline-harness';

// docs/77 «Races»: a 409 answers from fresh facts, so the open dialog follows the server, never
// the card it was opened on.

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
const card = aPipelineCard().named('عميل المسار').withMoves(movesOf('new', {})).build();

async function pickContactedAnd(error: Error) {
  answerBoard(mockApi, aBoard([card]));
  renderPipeline();
  const name = P.card.moveSpoken.replace('{name}', 'عميل المسار');
  fireEvent.click(await screen.findByRole('button', { name }));
  const dialog = await screen.findByRole('dialog');
  mockApi.onWrite(() => Promise.reject(error));
  fireEvent.click(within(dialog).getByRole('button', { name: S.contacted }));
}

describe('a move the server refused', () => {
  it('409 needs_confirm opens that confirmation, and confirming sends confirmed', async () => {
    await pickContactedAnd(new ApiError(409, { code: 'needs_confirm', reason: 'lost' }));
    const confirm = await screen.findByRole('button', { name: P.move.confirm });
    expect(screen.getByText(P.reasons.lost)).toBeTruthy();
    mockApi.onWrite(async () => ({ stage: 'contacted', moved: true }));
    fireEvent.click(confirm);
    await screen.findByRole('status');
    expect(mockApi.writes().at(-1)?.body).toEqual({
      from: 'new',
      to: 'contacted',
      confirmed: true,
    });
  });

  it.each([
    [
      new ApiError(409, { code: 'stage_changed', stage: 'lost' }),
      P.errors.stage_changed.replace('{stage}', S.lost),
    ],
    [new ApiError(404, { code: 'lead_not_found' }), P.errors.gone],
  ])('closes the dialog and says why in the toast (%s)', async (error, words) => {
    await pickContactedAnd(error);
    expect((await screen.findByRole('status')).textContent).toContain(words);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
