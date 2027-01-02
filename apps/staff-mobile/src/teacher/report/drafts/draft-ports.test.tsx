import { act, renderHook } from '@testing-library/react-native';
import { QueryClientProvider, QueryObserver } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { reportView } from '@ab/shared/testing';
import { reportFormKey } from '@/core/lib/query/report-form';
import { createTestQueryClient } from '@/test/query';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { useDraftPorts } from './draft-ports';

test('a read of the form begun before a save is asked again once the save stands', async () => {
  const client = createTestQueryClient();
  const queryKey = reportFormKey('l-1');
  const queryFn = jest.fn(() => new Promise<ReturnType<typeof formResponse>>(() => undefined));
  client.setQueryData(queryKey, formResponse());
  const stop = new QueryObserver(client, { queryKey, queryFn, staleTime: 0 }).subscribe(
    () => undefined,
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = await renderHook(() => useDraftPorts(), { wrapper });
  expect(queryFn).toHaveBeenCalledTimes(1);
  await act(async () => result.current.onSaved?.(reportView({ homework: 'الملك' })));
  expect(queryFn).toHaveBeenCalledTimes(2);
  expect(client.getQueryData(queryKey)).toMatchObject({
    entries: [{ report: { homework: 'الملك' } }],
  });
  stop();
  client.clear();
});
