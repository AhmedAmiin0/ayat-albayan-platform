// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { createMushafStore } from '../../store';
import { aPageFile, fakeMushafFiles } from '../../testing/mushaf-files.fake';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { mushafKeys } from '../mushaf.keys';
import { useMushafPageText } from '../use-mushaf-page-text';

describe('useMushafPageText', () => {
  it('shows the viewed page and keeps only it and its neighbours', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);
    const mushaf = createMushafStore(STUDENT);
    const { files } = fakeMushafFiles();
    act(() => mushaf.receive({ t: 'open', on: true, p: 20 }, TEACHER));
    const { result } = renderHook(() => useMushafPageText(mushaf, files), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(aPageFile(20)));
    act(() => mushaf.goto(30));
    await waitFor(() => expect(result.current.data).toEqual(aPageFile(30)));
    const pages = client.getQueryCache().findAll({ queryKey: mushafKeys.pages() });
    expect(pages.map((q) => q.queryKey[3]).toSorted()).toEqual([29, 30, 31]);
  });
});
