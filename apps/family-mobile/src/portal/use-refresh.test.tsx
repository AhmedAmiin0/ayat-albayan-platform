import { renderHook } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { freshQueryClient } from '@ab/mobile-kit/testing';
import { useRefreshPortal } from './use-refresh';

test('pull to refresh reads the portal and the lesson resources again', async () => {
  const client = freshQueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = await renderHook(() => useRefreshPortal(), { wrapper });
  await result.current();
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    ['portal'],
    ['lesson-resources'],
  ]);
});
