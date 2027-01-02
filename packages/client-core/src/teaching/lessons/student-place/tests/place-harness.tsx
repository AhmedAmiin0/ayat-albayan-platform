import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { usePlaceSaving, useStudentPlace } from '..';
import { WORDS } from './words';

export const LESSON = '00000000-0000-4000-8000-0000000000a1';
export const FIRST = '00000000-0000-4000-8000-0000000000d1';
export const ADDED = { id: '00000000-0000-4000-8000-0000000000d2', name: 'ليان', code: null };
const AT = '2027-02-01T14:00:00.000Z';
const lesson = {
  ...{ id: LESSON, starts_at: AT, ends_at: AT, status: 'scheduled' as const },
  ...{ rule_id: FIRST, teacher: { id: FIRST } },
  students: [{ id: FIRST, name: 'سارة', code: null, attendance: null, report: null }],
};
export const PREVIEW = {
  remaining: 4,
  owner: false,
  package: {
    ...{ lessons_left: 2, lessons_total: 8, starts_on: '2027-01-01', early: false },
    booked: { one: 0, remaining: 0 },
  },
  has_files: { one: false, remaining: false },
  family_told: true,
};

interface Answers {
  preview?: object | Error;
  students?: object[];
  write?: () => Promise<object>;
  action?: 'add' | 'remove';
}

/** The hook over a stub api: one lesson, one student on it. */
export function setup(answers: Answers = {}) {
  const { write = () => Promise.resolve({ lessons: 4, family_told: true }) } = answers;
  const answer = { preview: answers.preview ?? PREVIEW };
  const read = (path: string): Promise<object> => {
    if (path.endsWith('/students')) return Promise.resolve({ students: answers.students ?? [] });
    const { preview } = answer;
    return preview instanceof Error ? Promise.reject(preview) : Promise.resolve(preview);
  };
  const request = vi.fn(async (ask: { method?: string; path: string; body?: unknown }) =>
    ask.method === 'POST' ? write() : read(ask.path),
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
    ...{ newId, lesson, onDone, day: (date: string) => date },
  };
  const { result: saving } = renderHook(() => [LESSON, FIRST].map(usePlaceSaving), { wrapper });
  const { result } = renderHook(
    () => useStudentPlace({ ...input, action: answers.action ?? 'add' }),
    { wrapper },
  );
  const posted = () => request.mock.calls.map(([ask]) => ask).filter((a) => a.method === 'POST');
  return { result, saving, posted, invalidate, onDone, answer };
}
