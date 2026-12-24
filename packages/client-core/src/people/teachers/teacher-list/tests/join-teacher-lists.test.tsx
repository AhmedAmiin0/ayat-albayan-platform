// @vitest-environment jsdom
import type { TeacherCard } from '@ab/schedule';
import { QueryClient, QueryClientProvider, useQueries } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { joinTeacherLists } from '../join-teacher-lists';

type Card = TeacherCard & { id: string };
const read = vi.fn<(child: string) => Promise<Card[]>>();
const boys: Card[] = [{ id: 'omar' }, { id: 'huda' }];
const girls: Card[] = [{ id: 'huda', girl_list: 'women_only' }];

function show(children: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children: ui }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  );
  const useLists = () =>
    useQueries({
      queries: children.map((child) => ({ queryKey: ['of', child], queryFn: () => read(child) })),
      combine: joinTeacherLists<Card>,
    });
  return renderHook(useLists, { wrapper });
}

describe('joinTeacherLists (R-OPEN)', () => {
  beforeEach(() => {
    read.mockReset();
  });

  it('waits for every child, then keeps the teachers of all', async () => {
    let answer: (cards: Card[]) => void = () => undefined;
    read.mockImplementation((child) =>
      child === 'boy' ? Promise.resolve(boys) : new Promise((done) => (answer = done)),
    );
    const { result } = show(['boy', 'girl']);
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    expect(result.current).toMatchObject({ data: undefined, isPending: true });
    act(() => answer(girls));
    await waitFor(() => expect(result.current.data).toEqual(girls));
    expect(result.current).toMatchObject({ isPending: false, isError: false });
  });

  it('one failed list is no list; asking again brings it', async () => {
    read.mockImplementation((child) =>
      child === 'boy' ? Promise.resolve(boys) : Promise.reject(new Error('down')),
    );
    const { result } = show(['boy', 'girl']);
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
    read.mockImplementation((child) => Promise.resolve(child === 'boy' ? boys : girls));
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.data).toEqual(girls));
  });
});
