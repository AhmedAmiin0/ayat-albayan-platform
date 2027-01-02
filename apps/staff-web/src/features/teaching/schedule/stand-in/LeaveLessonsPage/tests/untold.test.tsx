import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { RescheduleFormProps } from '@/features/teaching/schedule/reschedule/RescheduleForm';
import { cover, HALA } from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { buttonIn, choose, LIST, openLeave, rowOf, saveButton } from './page.testing';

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

// The move sheet has its own tests; here only what the page says once it has moved the lesson.
vi.mock('@/features/teaching/schedule/reschedule/RescheduleForm', () => ({
  RescheduleForm: ({ fromLeave }: RescheduleFormProps) => (
    <button type="button" onClick={fromLeave?.onUntold}>
      moved, untold
    </button>
  ),
}));

// The list was read before the lesson's hour and the decision saved after it (docs/83 §5.7).

const S = t.hr.standIn;
const pathOf = (action: string) => `/lessons/${HALA.lesson.id}/${action}`;

async function save(choice: 'cancel' | 'keep', row = HALA) {
  openLeave(mockApi, [row]);
  await choose(row, choice);
  mockApi.answer('GET', LIST, cover());
  fireEvent.click(saveButton());
  await screen.findByText(counted(S.web.savedCount, 1));
}

beforeEach(() => mockApi.reset());

describe('what is said after a save comes from the server', () => {
  it('a cancel nobody was told of: names the lesson and asks to phone', async () => {
    mockApi.answer('POST', pathOf('cancel'), [{ ...HALA.lesson, told: false }]);
    await save('cancel');
    const said = screen.getByRole('alert').textContent;
    expect(said).toContain('حلا ناصر');
    expect(said).toContain(S.untold.cancel);
  });

  it('«as usual» after the hour: nobody was told either', async () => {
    mockApi.answer('POST', pathOf('keep-in-leave'), { told: false });
    await save('keep');
    expect(screen.getByRole('alert').textContent).toContain(S.untold.keep);
  });

  it('«as usual» for a lesson that had begun already: the row said so, no alert', async () => {
    mockApi.answer('POST', pathOf('keep-in-leave'), { told: false });
    await save('keep', { ...HALA, started: true });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a cancel asks to phone the same people before and after the save', () => {
    const [request] = /يُرجى.+$/.exec(S.toldStartedCancel) ?? [];
    expect(request).toBeTruthy();
    expect(S.untold.cancel.endsWith(request ?? '')).toBe(true);
  });

  it('everybody was told: only that it is saved', async () => {
    mockApi.answer('POST', pathOf('cancel'), [{ ...HALA.lesson, told: true }]);
    await save('cancel');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('nobody was told of a move: the lesson is named above the list, and that stays', async () => {
    openLeave(mockApi, [HALA]);
    fireEvent.click(buttonIn(await rowOf(HALA), S.web.pickTime));
    fireEvent.click(screen.getByRole('button', { name: 'moved, untold' }));
    const said = screen.getByRole('alert').textContent;
    expect(said).toContain('حلا ناصر');
    expect(said).toContain(S.untold.move);
    expect(screen.getByText(counted(S.web.savedCount, 1))).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
