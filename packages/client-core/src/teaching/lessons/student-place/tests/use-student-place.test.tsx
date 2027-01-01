// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { useStudentPlace } from '..';
import { WORDS } from './words';

const LESSON = '00000000-0000-4000-8000-0000000000a1';
const FIRST = '00000000-0000-4000-8000-0000000000d1';
const ADDED = { id: '00000000-0000-4000-8000-0000000000d2', name: 'ليان', code: null };
const AT = '2027-02-01T14:00:00.000Z';
const lesson = {
  ...{ id: LESSON, starts_at: AT, ends_at: AT, status: 'scheduled' as const },
  ...{ rule_id: FIRST, teacher: { id: FIRST } },
  students: [{ id: FIRST, attendance: null, report: null }],
};
const PREVIEW = {
  remaining: 4,
  package: { lessons_left: 2, lessons_total: 8 },
  family_told: true,
};

function setup(answers: { preview?: object; write?: () => Promise<object> } = {}) {
  const { preview = PREVIEW, write = async () => ({ lessons: 4, family_told: true }) } = answers;
  const request = vi.fn(async (ask: { method?: string; path: string; body?: unknown }) =>
    ask.method === 'POST' ? write() : preview,
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const onDone = vi.fn();
  let id = 0;
  const newId = () => `00000000-0000-4000-8000-${String((id += 1)).padStart(12, '0')}`;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const input = {
    ...{ call: callWith({ request }), words: WORDS, lessonsKey: ['lessons'] },
    ...{ newId, lesson, onDone },
  };
  const { result } = renderHook(() => useStudentPlace({ ...input, action: 'add' }), { wrapper });
  const posted = () => request.mock.calls.map(([ask]) => ask).filter((a) => a.method === 'POST');
  return { result, posted, invalidate, onDone };
}

describe('useStudentPlace', () => {
  it('asks nothing and saves nothing before a student is picked', () => {
    const { result, posted } = setup();
    expect(result.current).toMatchObject({ isReady: false, scope: 'one', counted: true });
    act(() => result.current.save());
    expect(posted()).toEqual([]);
  });

  it('sends what the screen showed with the lessons the choice covers', async () => {
    const { result, posted, invalidate, onDone } = setup();
    act(() => result.current.pick(ADDED));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    act(() => result.current.setScope('remaining'));
    act(() => result.current.setCounted(false));
    expect(result.current.lessons).toBe(4);
    expect(result.current.lines).toEqual({ cover: '4 few, later', money: null, told: 'told' });
    act(() => result.current.save());
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(posted()).toHaveLength(1);
    expect(posted()[0]).toMatchObject({
      path: `/lessons/${LESSON}/students`,
      body: {
        ...{ studentId: ADDED.id, scope: 'remaining', counted: false },
        seen: { lessons: 4, studentIds: [FIRST] },
      },
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['lessons'] });
  });

  it('a lesson without a running weekly rule offers this lesson only', async () => {
    const { result } = setup({ preview: { ...PREVIEW, remaining: null } });
    act(() => result.current.pick(ADDED));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current).toMatchObject({ canRepeat: false, lessons: 1 });
  });

  it('a retry keeps the request id; another choice is another request', async () => {
    const { result, posted } = setup({ write: async () => Promise.reject(new ApiError(500)) });
    act(() => result.current.pick(ADDED));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    const save = async (times: number) => {
      act(() => result.current.save());
      await waitFor(() => expect(posted()).toHaveLength(times));
      await waitFor(() => expect(result.current.isSaving).toBe(false));
    };
    await save(1);
    expect(result.current.error).toBeInstanceOf(ApiError);
    await save(2);
    act(() => result.current.setCounted(false));
    expect(result.current.error).toBeNull();
    await save(3);
    const ids = posted().map((ask) => (ask.body as { clientRequestId: string }).clientRequestId);
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
  });
});
