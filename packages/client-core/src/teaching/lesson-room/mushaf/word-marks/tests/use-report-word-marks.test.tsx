// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../../core/http/testing/answering-call';
import { fakeMushafFiles } from '../../testing/mushaf-files.fake';
import { useReportWordMarks } from '..';

const LESSON = 'e1000000-0000-4000-8000-000000000001';
const S1 = '51000000-0000-4000-8000-000000000001';
const S2 = '51000000-0000-4000-8000-000000000002';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

describe('useReportWordMarks', () => {
  it("pre-fills this student's marks with their words' text from the page files", async () => {
    const api = answeringCall({
      marks: [
        { word: '2:1:1', kind: 'mistake', student_id: S1 },
        { word: '2:1:1', kind: 'note', student_id: S2 },
      ],
    });
    const { files, reads } = fakeMushafFiles();
    const input = { call: api.call, files, lessonId: LESSON, studentId: S1 };
    const { result } = renderHook(() => useReportWordMarks(input), { wrapper });
    expect(result.current.marks).toBeUndefined();
    await waitFor(() => expect(result.current.marks).toEqual([{ word: '2:1:1', kind: 'mistake', text: 'الم' }]));
    expect(reads).toHaveLength(1);
    expect(result.current.failed).toBe(false);
  });

  it('says when the marks could not be read', async () => {
    const api = answeringCall({ nope: true });
    const { files } = fakeMushafFiles();
    const input = { call: api.call, files, lessonId: LESSON, studentId: S1 };
    const { result } = renderHook(() => useReportWordMarks(input), { wrapper });
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.marks).toBeUndefined();
  });
});
