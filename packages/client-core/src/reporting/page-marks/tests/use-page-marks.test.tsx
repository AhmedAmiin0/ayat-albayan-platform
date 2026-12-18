// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../core/http/testing/answering-call';
import { pageMarksKeys, useReportPageLines, useSavePageMarks } from '..';

const LESSON = 'e1000000-0000-4000-8000-000000000001';
const S1 = '51000000-0000-4000-8000-000000000001';
const BOOK = 'b0000000-0000-4000-8000-000000000001';

const withClient = (client: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
const quiet = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe('useReportPageLines', () => {
  it("pre-fills this student's lines, undefined while loading", async () => {
    const api = answeringCall({
      marks: [
        {
          student_id: S1,
          book_id: BOOK,
          book_title: 'نور البيان',
          page: 14,
          kind: 'tajweed',
          note: null,
        },
      ],
    });
    const input = { call: api.call, lessonId: LESSON, studentId: S1 };
    const { result } = renderHook(() => useReportPageLines(input), {
      wrapper: withClient(quiet()),
    });
    expect(result.current).toBeUndefined();
    await waitFor(() =>
      expect(result.current).toEqual([
        {
          book_id: BOOK,
          book: 'نور البيان',
          page: 14,
          mistake: 0,
          tajweed: 1,
          highlight: 0,
          notes: [],
        },
      ]),
    );
  });

  it('stays undefined when the marks could not be read', async () => {
    const api = answeringCall({ nope: true });
    const input = { call: api.call, lessonId: LESSON, studentId: S1 };
    const client = quiet();
    const { result } = renderHook(() => useReportPageLines(input), { wrapper: withClient(client) });
    await waitFor(() =>
      expect(client.getQueryState(pageMarksKeys.of({ id: LESSON }))?.status).toBe('error'),
    );
    expect(result.current).toBeUndefined();
  });
});

describe('useSavePageMarks', () => {
  it("saves, then refreshes every lesson's page marks", async () => {
    const api = answeringCall({ saved: 0, replayed: true });
    const client = quiet();
    client.setQueryData(pageMarksKeys.of({ id: LESSON }), { marks: [] });
    const { result } = renderHook(() => useSavePageMarks(api.call), {
      wrapper: withClient(client),
    });
    const body = { idempotency_key: LESSON, student_id: S1, marks: [] };
    await act(async () => {
      await result.current.mutateAsync({ lessonId: LESSON, body });
    });
    expect(client.getQueryState(pageMarksKeys.of({ id: LESSON }))?.isInvalidated).toBe(true);
  });
});
