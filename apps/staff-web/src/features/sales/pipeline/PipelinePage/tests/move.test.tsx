import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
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
const NAME = 'س'.repeat(60);
const card = aPipelineCard()
  .named(NAME)
  .withMoves(
    movesOf('new', {
      converted: { kind: 'refused', reason: 'teacher_number' },
      lost: { kind: 'confirm', reason: 'lost' },
      trial_done: { kind: 'refused', reason: 'not_from_here' },
    }),
  )
  .build();

async function openDialog() {
  answerBoard(mockApi, aBoard([card]));
  renderPipeline();
  const button = await screen.findByRole('button', {
    name: P.card.moveSpoken.replace('{name}', NAME),
  });
  fireEvent.click(button);
  return screen.findByRole('dialog', { name: P.move.title.replace('{name}', NAME) });
}

describe('moving without dragging', () => {
  it('lists all 8 stages: the current and closed ones as text with their reason', async () => {
    const dialog = await openDialog();
    expect(within(dialog).getByText(P.move.current)).toBeTruthy();
    expect(within(dialog).getByText(P.reasons.teacher_number)).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: S.converted })).toBeNull();
    expect(within(dialog).getByRole('button', { name: S.contacted })).toBeTruthy();
  });

  it('a free stage moves at once; the toast names the person and the stage', async () => {
    mockApi.answer('POST', `/crm/pipeline/leads/${card.lead_id}/move`, {
      stage: 'contacted',
      moved: true,
    });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: S.contacted }));
    const toast = await screen.findByRole('status');
    expect(toast.textContent).toContain(NAME);
    expect(toast.textContent).toContain(S.contacted);
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { from: 'new', to: 'contacted', confirmed: false } }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a confirm replaces the list inside the same dialog, «رجوع» brings it back', async () => {
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: S.lost }));
    expect(within(dialog).getByText(P.reasons.lost)).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: S.contacted })).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: P.move.back }));
    expect(within(dialog).getByRole('button', { name: S.contacted })).toBeTruthy();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });

  it('focus follows the confirmation in, and «رجوع» brings it back to that stage', async () => {
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: S.lost }));
    const confirm = within(dialog).getByRole('button', { name: P.move.confirm });
    await waitFor(() => expect(document.activeElement).toBe(confirm));
    fireEvent.click(within(dialog).getByRole('button', { name: P.move.back }));
    const lost = within(dialog).getByRole('button', { name: S.lost });
    await waitFor(() => expect(document.activeElement).toBe(lost));
  });

  it('confirming sends confirmed: true', async () => {
    mockApi.answer('POST', `/crm/pipeline/leads/${card.lead_id}/move`, {
      stage: 'lost',
      moved: true,
    });
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: S.lost }));
    fireEvent.click(within(dialog).getByRole('button', { name: P.move.confirm }));
    await screen.findByRole('status');
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { from: 'new', to: 'lost', confirmed: true } }),
    );
  });

  it.each([
    [
      new ApiError(409, { code: 'move_refused', reason: 'trial_not_held' }),
      P.reasons.trial_not_held,
    ],
    [new TypeError('Failed to fetch'), P.errors.failed],
  ])('says in the dialog why a move did not land (%s)', async (error, words) => {
    mockApi.onWrite(() => Promise.reject(error));
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: S.contacted }));
    expect(await within(dialog).findByText(words)).toBeTruthy();
  });
});
