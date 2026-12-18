import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pathKey } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { useClassroomBooks } from '@/features/teaching/classroom/books';

const api = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => api.call(request),
}));

const LESSON = 'e1000000-0000-4000-8000-000000000001';
const BOOK = '6f1c2b8e-1d2a-4c3b-9e8f-0a1b2c3d4e5f';
const STUDENT = '51000000-0000-4000-8000-000000000001';
const RING = {
  id: '0b9a8c7d-6e5f-4a3b-8c2d-1e0f9a8b7c6d',
  b: BOOK,
  v: 'a'.repeat(64),
  p: 2,
  x: 0.5,
  y: 0.5,
  k: 'mistake' as const,
  note: null,
};

interface Setup {
  role: string;
  lesson?: boolean;
  enabled?: boolean;
  permissions?: string[];
}

function setup(input: Setup) {
  const config = { classroom_books_enabled: input.enabled ?? true, books_max_mb: 25 };
  api.answer('GET', '/settings/public', config);
  api.answer('GET', `/lessons/${LESSON}/report-form`, {
    entries: [{ student: { id: STUDENT, name: 'سارة' } }],
  });
  api.answer('POST', `/lessons/${LESSON}/page-marks`, { saved: 1, replayed: false });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const permissions = input.permissions ?? [];
  client.setQueryData(pathKey('/auth/me'), { id: 'u1', email: null, role: 'teacher', permissions });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const args = { lessonId: LESSON, role: input.role, lesson: input.lesson ?? true };
  return renderHook(() => useClassroomBooks(args), { wrapper });
}

afterEach(() => api.reset());

describe('useClassroomBooks', () => {
  it('reads the switch and the size setting, and names the lesson', async () => {
    const { result } = setup({ role: 'teacher' });
    await waitFor(() => expect(result.current.maxMb).toBe(25));
    expect(result.current).toMatchObject({ enabled: true, lessonId: LESSON, canUpload: false });
  });

  it('says the switch is only a default until the settings answer', async () => {
    const { result } = setup({ role: 'teacher' });
    expect(result.current.known).toBe(false);
    await waitFor(() => expect(result.current.known).toBe(true));
  });

  it('keeps everything off while the switch is off', async () => {
    const { result } = setup({ role: 'teacher', enabled: false });
    await waitFor(() => expect(result.current.maxMb).toBe(25));
    expect(result.current.enabled).toBe(false);
  });

  it('offers the upload only with books.upload_own', async () => {
    const { result } = setup({ role: 'teacher', permissions: ['books.upload_own'] });
    await waitFor(() => expect(result.current.canUpload).toBe(true));
  });

  it("the lesson teacher saves the rings to the student's report", async () => {
    const { result } = setup({ role: 'teacher' });
    await waitFor(() => expect(result.current.students).toEqual([{ id: STUDENT, name: 'سارة' }]));
    await result.current.onSaveMarks?.({ rings: [RING], bands: [], studentId: STUDENT });
    const [save] = api.writes().filter((w) => w.path === `/lessons/${LESSON}/page-marks`);
    expect(save?.body).toMatchObject({ student_id: STUDENT, marks: [{ id: RING.id, page: 2 }] });
  });

  it('an assistant and a meeting get no save, and a meeting no lesson', async () => {
    const assistant = setup({ role: 'assistant' });
    await waitFor(() => expect(assistant.result.current.maxMb).toBe(25));
    expect(assistant.result.current.onSaveMarks).toBeUndefined();
    const meeting = setup({ role: 'teacher', lesson: false });
    await waitFor(() => expect(meeting.result.current.maxMb).toBe(25));
    expect(meeting.result.current).toMatchObject({ lessonId: null });
    expect(meeting.result.current.onSaveMarks).toBeUndefined();
  });
});
