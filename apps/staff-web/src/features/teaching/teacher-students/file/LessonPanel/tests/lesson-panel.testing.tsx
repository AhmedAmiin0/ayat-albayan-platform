import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { mockCall } from '@ab/testing/mock-call';
import { LessonPanel } from '@/features/teaching/teacher-students/file/LessonPanel';

// Test data only: the panel's reads for one student, answered through the test's mock call.

export const STUDENT = 'b1111111-1111-4111-8111-111111111111';
export const LESSON = 'a1111111-1111-4111-8111-111111111111';
export const HELD = 'c1111111-1111-4111-8111-111111111111';
export const NOW = '2026-12-18T10:00:00.000Z';
export const NEXT = {
  lesson_id: LESSON,
  starts_at: '2026-12-18T14:00:00.000Z',
  ends_at: '2026-12-18T14:45:00.000Z',
  opens_at: '2026-12-18T13:45:00.000Z',
  closes_at: '2026-12-18T14:45:00.000Z',
  state: 'early',
};

interface PanelReads {
  next: unknown;
  lessons?: unknown[];
  now?: string;
}

/** Answers the window, the running lesson, the materials of both lessons and her lessons. */
export function showPanel(api: ReturnType<typeof mockCall>, reads: PanelReads) {
  const base = `/teachers/me/channels/${STUDENT}`;
  const now = reads.now ?? NOW;
  api.answer('GET', `${base}/lesson-window`, { next: reads.next, server_now: now });
  api.answer('GET', `${base}/running-lesson`, { running: null, server_now: now });
  api.answer('GET', `/teachers/me/lessons/${LESSON}/resources`, { items: [] });
  api.answer('GET', `/teachers/me/lessons/${HELD}/resources`, { items: [] });
  api.answer('GET', '/teachers/me/lessons', reads.lessons ?? []);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LessonPanel studentId={STUDENT} tz="Asia/Riyadh" />
    </QueryClientProvider>,
  );
}
