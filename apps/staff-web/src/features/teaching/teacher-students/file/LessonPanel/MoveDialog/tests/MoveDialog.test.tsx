import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { MoveDialog } from '@/features/teaching/teacher-students/file/LessonPanel/MoveDialog';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.teacherLessonPanel;
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const show = () => {
  const onDone = vi.fn();
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MoveDialog
        lessonId={LESSON}
        startsAt="2026-12-20T14:00:00.000Z"
        tz="Africa/Cairo"
        onDone={onDone}
        onClose={onClose}
      />
    </QueryClientProvider>,
  );
  return { onDone, onClose };
};
const save = () => fireEvent.click(screen.getByRole('button', { name: w.submit }));
const pickTime = (value: string) =>
  fireEvent.change(screen.getByLabelText(w.time), { target: { value } });

describe('the teacher reschedule dialog', () => {
  afterEach(() => mockApi.reset());

  it('starts on the current time in her zone and sends the new wall clock as UTC', async () => {
    mockApi.onWrite(async () => ({ id: LESSON }));
    const { onDone } = show();
    expect(screen.getByLabelText<HTMLInputElement>(w.date).value).toBe('2026-12-20');
    expect(screen.getByLabelText<HTMLSelectElement>(w.time).value).toBe('16:00');
    pickTime('18:30');
    fireEvent.change(screen.getByLabelText(w.reason), { target: { value: 'سفر' } });
    save();
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(w.moved));
    expect(mockApi.writes()[0]).toMatchObject({
      method: 'POST',
      path: `/teachers/me/lessons/${LESSON}/reschedule`,
      body: { startsAt: '2026-12-20T16:30:00.000Z', reason: 'سفر' },
    });
  });

  it('no reason typed: none is sent', async () => {
    mockApi.onWrite(async () => ({ id: LESSON }));
    const { onDone } = show();
    pickTime('18:30');
    save();
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(mockApi.writes()[0]?.body).toEqual({ startsAt: '2026-12-20T16:30:00.000Z' });
  });

  it.each([
    ['conflict', new ApiError(409, { code: 'conflict', conflicts: [] })],
    ['lesson_started', new ApiError(409, { code: 'lesson_started' })],
    ['date_in_past', new ApiError(400, { code: 'date_in_past' })],
  ] as const)('a %s refusal reads in words and keeps the dialog open', async (problem, error) => {
    mockApi.onWrite(async () => {
      throw error;
    });
    const { onDone } = show();
    pickTime('18:30');
    save();
    expect(await screen.findByText(w.errors[problem])).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('the current time cannot be saved: the family would hear of a move that is none', () => {
    show();
    const button = screen.getByRole<HTMLButtonElement>('button', { name: w.submit });
    expect(button.disabled).toBe(true);
    pickTime('18:30');
    expect(button.disabled).toBe(false);
    pickTime('16:00');
    expect(button.disabled).toBe(true);
  });

  it('an empty day cannot be saved', () => {
    show();
    fireEvent.change(screen.getByLabelText(w.date), { target: { value: '' } });
    expect(screen.getByRole('button', { name: w.submit }).hasAttribute('disabled')).toBe(true);
  });
});
