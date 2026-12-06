import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { lessonErrorText } from '@/features/teaching/schedule/api';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { ProposalBox } from '@/features/teaching/schedule/reschedule/proposals/ProposalBox';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

const P = t.lessons.proposal;
const ASKED = {
  id: 'p1',
  proposed_starts_at: '2026-10-06T15:30:00.000Z',
  note: null,
  created_at: '2026-10-03T08:00:00.000Z',
  requested_by: 'family' as const,
};

function renderBox() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProposalBox
        lesson={lesson({ pending_proposal: ASKED })}
        onDone={vi.fn()}
        onPickOther={vi.fn()}
      />
    </QueryClientProvider>,
  );
  return screen.getByLabelText(P.decisionNote);
}

it('shows a note over the limit under the note and sends nothing', async () => {
  const note = renderBox();
  fireEvent.change(note, { target: { value: 'ن'.repeat(501) } });
  fireEvent.click(screen.getByRole('button', { name: P.rejectRequest }));
  await waitFor(() => expect(note.getAttribute('aria-invalid')).toBe('true'));
  expect(mockApi.writes()).toHaveLength(0);
});

it("shows the server's refusal of a decline on the form line", async () => {
  const refusal = new ApiError(409, { code: 'proposal_decided' });
  mockApi.onWrite(() => {
    throw refusal;
  });
  const note = renderBox();
  fireEvent.click(screen.getByRole('button', { name: P.rejectRequest }));
  expect((await screen.findByRole('alert')).textContent).toBe(lessonErrorText(refusal));
  expect(note.getAttribute('aria-invalid')).not.toBe('true');
});
