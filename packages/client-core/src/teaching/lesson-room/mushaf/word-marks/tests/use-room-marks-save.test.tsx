// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../../core/http/testing/answering-call';
import { useRoomMarksSave } from '..';

const LESSON = 'e1000000-0000-4000-8000-000000000001';
const MARKS = [{ word: '1:1:2', kind: 'mistake', ayah: '1:1' }] as const;

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe('useRoomMarksSave', () => {
  it('posts one batch per student and set of marks, replayed with the same key', async () => {
    const api = answeringCall({ saved: 1, replayed: false });
    let n = 0;
    const make = () => `00000000-0000-4000-8000-00000000000${(n += 1)}`;
    const input = { call: api.call, lessonId: LESSON, make };
    const { result } = renderHook(() => useRoomMarksSave(input), { wrapper });
    await act(async () => result.current({ marks: [...MARKS], studentId: 's-1' }));
    await act(async () => result.current({ marks: [...MARKS], studentId: 's-1' }));
    await act(async () => result.current({ marks: [...MARKS], studentId: 's-2' }));
    const bodies = api.writes().map((w) => w.body as { idempotency_key: string });
    expect(bodies[0]).toEqual({
      idempotency_key: '00000000-0000-4000-8000-000000000001',
      student_id: 's-1',
      marks: [{ word: '1:1:2', kind: 'mistake' }],
    });
    expect(bodies[1]?.idempotency_key).toBe(bodies[0]?.idempotency_key);
    expect(bodies[2]?.idempotency_key).toBe('00000000-0000-4000-8000-000000000002');
    expect(api.writes()[0]?.path).toBe(`/lessons/${LESSON}/word-marks`);
  });
});
