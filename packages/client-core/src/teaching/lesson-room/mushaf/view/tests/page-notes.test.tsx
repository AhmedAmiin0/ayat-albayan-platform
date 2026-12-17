// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createMushafStore } from '../../store';
import { PAGE_ONE } from '../../testing';
import { fakeMushafFiles } from '../../testing/mushaf-files.fake';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { useMushafPageNotes } from '../use-mushaf-page-notes';
import { useMushafStageState } from '../use-mushaf-stage-state';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('what a screen reader hears of the page', () => {
  it('lists the marked and pointed words on the page on screen, in mushaf order', () => {
    const mushaf = createMushafStore(TEACHER);
    const { result } = renderHook(() => useMushafPageNotes(mushaf, PAGE_ONE));
    expect(result.current).toEqual([]);
    act(() => mushaf.mark('1:2:2', 'mistake'));
    act(() => mushaf.mark('2:2:1', 'note'));
    act(() => mushaf.receive({ t: 'point', w: '1:1:1' }, STUDENT));
    act(() => mushaf.receive({ t: 'perm', student: true }, TEACHER));
    act(() => mushaf.receive({ t: 'point', w: '1:1:1' }, STUDENT));
    expect(result.current).toEqual([
      { word: '1:1:1', text: 'بِسْمِ', kind: null, pointer: 'other' },
      { word: '1:2:2', text: 'لِلَّهِ', kind: 'mistake', pointer: null },
    ]);
  });

  it('has nothing to say before the page is read', () => {
    const mushaf = createMushafStore(TEACHER);
    act(() => mushaf.mark('1:2:2', 'mistake'));
    expect(renderHook(() => useMushafPageNotes(mushaf, undefined)).result.current).toEqual([]);
  });
});

describe('a font that cannot be loaded', () => {
  it('is reported, and a retry loads it again', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    const room = {
      mushaf: createMushafStore(TEACHER),
      files: fakeMushafFiles().files,
      font: { load },
    };
    const { result } = renderHook(() => useMushafStageState(room), { wrapper });
    await waitFor(() => expect(result.current.fontFailed).toBe(true));
    expect(result.current.fontReady).toBe(false);
    act(() => result.current.retryFont());
    await waitFor(() => expect(result.current.fontReady).toBe(true));
    expect(result.current.fontFailed).toBe(false);
  });
});
