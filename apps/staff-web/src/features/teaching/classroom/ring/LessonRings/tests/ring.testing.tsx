import type { LessonCallState } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { MockCall } from '@ab/testing/mock-call';
import { LessonRings } from '@/features/teaching/classroom/ring';

export const LESSON = 'a1111111-1111-4111-8111-111111111111';
export const SALMA = { id: 'b2222222-2222-4222-8222-222222222222', name: 'Salma' };
export const AYA = { id: 'c3333333-3333-4333-8333-333333333333', name: 'Aya' };
export const RING_PATH = `/lessons/${LESSON}/ring`;

/** The lesson's ring state for every student, then the rings drawn for `students`. */
export function drawRings(api: MockCall, state: LessonCallState, students = [SALMA]) {
  api.answer('GET', RING_PATH, state);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LessonRings lesson={{ id: LESSON, students }} />
    </QueryClientProvider>,
  );
  return client;
}
