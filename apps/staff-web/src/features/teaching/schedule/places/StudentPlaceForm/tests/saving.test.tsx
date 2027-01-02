import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { drawerClient } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer';
import { PREVIEW, TWO } from './place-form-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const words = t.lessons.place;
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

/** The drawer with a removal on its way; `answer` lets the api speak. */
async function saving() {
  const answer = {
    done: (_: object): void => undefined,
    refused: (_: Error): void => undefined,
  };
  mockApi.onRead(({ path }) => (path.endsWith('/students') ? { students: [] } : PREVIEW));
  mockApi.onWrite(
    () =>
      new Promise<object>((resolve, reject) => {
        answer.done = resolve;
        answer.refused = reject;
      }),
  );
  const [onClose, onDone] = [vi.fn(), vi.fn()];
  render(
    <QueryClientProvider client={drawerClient()}>
      <LessonDrawer lesson={TWO} onClose={onClose} onDone={onDone} />
    </QueryClientProvider>,
  );
  fireEvent.click(button(words.remove));
  fireEvent.click(screen.getByRole('radio', { name: /جود/ }));
  await screen.findByText(words.removeNotTold);
  fireEvent.click(button(words.removeSubmit));
  await screen.findByRole('button', { name: t.common.saving });
  return { answer, onClose, onDone };
}

const leave = () => {
  fireEvent.click(button(t.common.close));
  fireEvent.keyDown(document, { key: 'Escape' });
};

describe('leaving while a place is being changed', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-01T00:00:00.000Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('write');
  });

  it('Back and Close wait for the answer, then the drawer closes with what was done', async () => {
    const { answer, onClose, onDone } = await saving();
    expect(button(t.lessons.back).disabled).toBe(true);
    leave();
    expect(onClose).not.toHaveBeenCalled();
    answer.done({ lessons: 1, family_told: false });
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(words.removed));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('a refusal is said in the form that is still open, and both ways out work again', async () => {
    const { answer, onClose } = await saving();
    leave();
    answer.refused(new ApiError(409, { code: 'lesson_changed' }));
    expect((await screen.findByRole('alert')).textContent).toBe(words.error.lesson_changed);
    await waitFor(() => expect(button(t.lessons.back).disabled).toBe(false));
    fireEvent.click(button(t.common.close));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
