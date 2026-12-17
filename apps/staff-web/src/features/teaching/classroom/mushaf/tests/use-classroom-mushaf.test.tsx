import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { useClassroomMushaf } from '@/features/teaching/classroom/mushaf';

const api = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => api.call(request),
}));

const MARKS = [{ word: '1:1:2', kind: 'mistake', ayah: '1:1' }] as const;
const entry = (id: string, name = 'سارة') => ({ student: { id, name } });

interface Setup {
  role: string;
  lesson?: boolean;
  enabled?: boolean;
  entries?: ReturnType<typeof entry>[];
}

function setup(input: Setup) {
  api.answer('GET', '/settings/public', { classroom_mushaf_enabled: input.enabled ?? true });
  api.answer('GET', '/lessons/l-1/report-form', { entries: input.entries ?? [entry('s-1')] });
  api.answer('POST', '/lessons/l-1/word-marks', { saved: 1, replayed: false });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const args = { lessonId: 'l-1', role: input.role, lesson: input.lesson ?? true };
  return renderHook(() => useClassroomMushaf(args), { wrapper });
}

afterEach(() => api.reset());

describe('useClassroomMushaf', () => {
  it('reads the admin switch from the public settings', async () => {
    const { result } = setup({ role: 'teacher' });
    await waitFor(() => expect(result.current.enabled).toBe(true));
  });

  it('the lesson teacher saves the marks for the chosen student, the same batch once', async () => {
    const { result } = setup({ role: 'teacher' });
    await waitFor(() => expect(result.current.students).toEqual([{ id: 's-1', name: 'سارة' }]));
    await result.current.onSaveMarks?.({ marks: [...MARKS], studentId: 's-1' });
    await result.current.onSaveMarks?.({ marks: [...MARKS], studentId: 's-1' });
    const saves = api.writes().filter((w) => w.path === '/lessons/l-1/word-marks');
    expect(saves).toHaveLength(2);
    const [first, second] = saves.map((w) => w.body);
    expect(first).toMatchObject({ student_id: 's-1', marks: [{ word: '1:1:2', kind: 'mistake' }] });
    expect(second).toEqual(first);
  });

  it('a group lesson lists every student and saves only for the one chosen', async () => {
    const entries = [entry('s-1'), entry('s-2', 'مريم')];
    const { result } = setup({ role: 'teacher', entries });
    await waitFor(() => expect(result.current.students).toHaveLength(2));
    await result.current.onSaveMarks?.({ marks: [...MARKS], studentId: 's-2' });
    const saves = api.writes().filter((w) => w.path === '/lessons/l-1/word-marks');
    expect(saves.map((w) => w.body)).toEqual([expect.objectContaining({ student_id: 's-2' })]);
  });

  it('an admin, or a meeting room, gets no save', () => {
    expect(setup({ role: 'admin' }).result.current.onSaveMarks).toBeUndefined();
    expect(setup({ role: 'teacher', lesson: false }).result.current.onSaveMarks).toBeUndefined();
  });
});
