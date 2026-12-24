import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { RescheduleFormProps } from '@/features/teaching/schedule/reschedule/RescheduleForm';
import {
  ASKED_TIME,
  cover,
  HALA,
  LAYAN,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { buttonIn, LIST, openLeave, rowOf } from './page.testing';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useBlocker: () => ({ status: 'idle' }),
}));
// The move sheet has its own tests; here only when it opens, where, and what its end does.
vi.mock('@/features/teaching/schedule/reschedule/RescheduleForm', () => ({
  RescheduleForm: ({ lesson, near, onBack, onDone }: RescheduleFormProps) => (
    <section aria-label="sheet">
      <output>{`${lesson.id} ${near ?? ''}`}</output>
      <button type="button" onClick={() => onDone('moved')}>
        book
      </button>
      <button type="button" onClick={onBack}>
        back
      </button>
    </section>
  ),
}));

const W = t.hr.standIn.web;
const sheet = () => screen.getByRole('region', { name: 'sheet' });

beforeEach(() => {
  mockApi.reset();
});

describe('another time (docs/81 §5.3)', () => {
  it('opens the move sheet on this lesson; once booked, says so and closes', async () => {
    openLeave(mockApi, [HALA]);
    fireEvent.click(buttonIn(await rowOf(HALA), W.pickTime));
    expect(within(sheet()).getByText(new RegExp(HALA.lesson.id))).toBeTruthy();
    fireEvent.click(within(sheet()).getByRole('button', { name: 'book' }));
    expect(await screen.findByText('moved')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('back closes the sheet and changes nothing', async () => {
    openLeave(mockApi, [HALA]);
    fireEvent.click(buttonIn(await rowOf(HALA), W.pickTime));
    fireEvent.click(within(sheet()).getByRole('button', { name: 'back' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(mockApi.writes()).toEqual([]);
  });

  it('a family’s request is answered in the same place', async () => {
    openLeave(mockApi, [LAYAN]);
    const asked = LAYAN.lesson.pending_proposal?.id ?? '';
    mockApi.answer('POST', `/lesson-proposals/${asked}/approve`, LAYAN.lesson);
    fireEvent.click(buttonIn(await rowOf(LAYAN), W.answerAsked));
    const dialog = screen.getByRole('dialog');
    mockApi.answer('GET', LIST, cover());
    const yes = within(dialog).getByRole('button', { name: t.lessons.proposal.approve });
    fireEvent.click(yes);
    expect(await screen.findByText(W.allDecided)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('another time than the asked one opens the sheet near it', async () => {
    openLeave(mockApi, [LAYAN]);
    fireEvent.click(buttonIn(await rowOf(LAYAN), W.answerAsked));
    const other = within(screen.getByRole('dialog')).getByRole('button', {
      name: t.lessons.proposal.pickOther,
    });
    fireEvent.click(other);
    expect(within(sheet()).getByText(new RegExp(ASKED_TIME))).toBeTruthy();
  });
});
