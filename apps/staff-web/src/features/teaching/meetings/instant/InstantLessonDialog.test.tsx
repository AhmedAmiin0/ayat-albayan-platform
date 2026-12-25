import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { CLASH, STUDENT, TEACHER, TEACHER_ID } from './instant.fixture';
import { InstantLessonDialog } from './InstantLessonDialog';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const onStarted = vi.fn();
const show = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <InstantLessonDialog onClose={vi.fn()} onStarted={onStarted} />
    </QueryClientProvider>,
  );

async function pickStudentAndTeacher() {
  fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), {
    target: { value: 'سهيلة' },
  });
  fireEvent.submit(screen.getByRole('search'));
  fireEvent.click(await screen.findByRole('checkbox'));
  const select = screen.getByLabelText(new RegExp(t.meetings.teacher));
  await screen.findByRole('option', { name: 'أبرار' });
  fireEvent.change(select, { target: { value: TEACHER_ID } });
}

describe('InstantLessonDialog «حلقة فورية»', () => {
  beforeEach(() => {
    apiFetch.mockImplementation(async (path: string) =>
      path.startsWith('/students')
        ? { items: [STUDENT], total: 1, page: 1, pageSize: 25 }
        : [TEACHER],
    );
  });
  afterEach(() => {
    cleanup();
    apiFetch.mockReset();
    apiSend.mockReset();
    onStarted.mockReset();
  });

  it('asks for a student first', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: t.meetings.start }));
    expect(screen.getByText(t.meetings.noStudents)).toBeTruthy();
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('starts the lesson for the picked student and teacher, then goes into the room', async () => {
    apiSend.mockResolvedValue({ lessonId: 'l-9' });
    show();
    await pickStudentAndTeacher();
    fireEvent.click(screen.getByRole('button', { name: t.meetings.start }));
    await vi.waitFor(() => expect(onStarted).toHaveBeenCalledWith('l-9'));
    const [method, path, body] = apiSend.mock.calls[0] ?? [];
    expect([method, path]).toEqual(['POST', '/lessons/instant']);
    expect(body).toMatchObject({ studentIds: ['s-1'], teacherId: TEACHER_ID, durationMin: 30 });
    expect(body.override).toBeUndefined();
  });

  it('a girl beside a boy: the teacher picked before is gone when he may not teach her', async () => {
    const [ali, sara] = [
      '0b5e7d1a-2c3d-4e5f-9a8b-7c6d5e4f3a2b',
      '1c6f8e2b-3d4e-4f5a-8b9c-8d7e6f5a4b3c',
    ];
    const man = { ...TEACHER, id: 'e8888888-8888-4888-8888-888888888882', display_name_ar: 'عمر' };
    const items = [
      { ...STUDENT, id: ali, name: 'علي' },
      { ...STUDENT, id: sara, name: 'سارة' },
    ];
    apiFetch.mockImplementation(async (path: string) => {
      if (path.startsWith('/students')) return { items, total: 2, page: 1, pageSize: 25 };
      return path.includes(sara) ? [{ ...TEACHER, girl_list: 'women_only' }] : [man, TEACHER];
    });
    show();
    fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), {
      target: { value: 'سهيلة' },
    });
    fireEvent.submit(screen.getByRole('search'));
    fireEvent.click(await screen.findByRole('checkbox', { name: /علي/ }));
    const select = screen.getByLabelText<HTMLSelectElement>(new RegExp(t.meetings.teacher));
    await screen.findByRole('option', { name: 'عمر' });
    fireEvent.change(select, { target: { value: man.id } });
    fireEvent.click(screen.getByRole('checkbox', { name: /سارة/ }));
    expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['', TEACHER_ID]);
    fireEvent.click(screen.getByRole('button', { name: t.meetings.start }));
    expect(select.getAttribute('aria-invalid')).toBe('true');
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('says why a man was refused for a girl', async () => {
    apiSend.mockRejectedValueOnce(new ApiError(409, { code: 'gender_rule' }));
    show();
    await pickStudentAndTeacher();
    fireEvent.click(screen.getByRole('button', { name: t.meetings.start }));
    expect(await screen.findByText(t.genderRule.refused)).toBeTruthy();
  });

  it('a clash lists the conflicts and needs a reason to start anyway', async () => {
    apiSend.mockRejectedValueOnce(new ApiError(409, { code: 'conflict', conflicts: [CLASH] }));
    apiSend.mockResolvedValueOnce({ lessonId: 'l-10' });
    show();
    await pickStudentAndTeacher();
    fireEvent.click(screen.getByRole('button', { name: t.meetings.start }));
    expect(await screen.findByText(t.meetings.conflict)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.meetings.start }));
    expect(apiSend).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByLabelText(new RegExp(t.meetings.overrideReason)), {
      target: { value: 'طارئ' },
    });
    fireEvent.click(screen.getByRole('button', { name: t.meetings.start }));
    await vi.waitFor(() => expect(onStarted).toHaveBeenCalledWith('l-10'));
    expect(apiSend.mock.calls[1]?.[2]).toMatchObject({ override: { reason: 'طارئ' } });
    expect(apiSend.mock.calls[1]?.[2].clientRequestId).toBe(
      apiSend.mock.calls[0]?.[2].clientRequestId,
    );
  });
});
