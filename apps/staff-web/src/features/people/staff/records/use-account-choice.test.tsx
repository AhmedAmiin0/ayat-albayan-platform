import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it } from 'vitest';
import { staffCandidates } from '@/features/people/staff/api';
import { CANDIDATES } from '@/features/people/staff/testing/people';
import { useAccountChoice } from './use-account-choice';

const IDLE = { isPending: false, isSuccess: false };
const chosen = CANDIDATES[2] ?? null;

it('whoever may not choose any more has chosen nobody, and nobody is called taken', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(staffCandidates.queryKey, { items: CANDIDATES });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result, rerender } = renderHook(({ may }) => useAccountChoice(may, IDLE), {
    wrapper,
    initialProps: { may: true },
  });
  expect(result.current.accountOf(chosen)).toEqual(chosen);
  rerender({ may: false });
  expect(result.current.accountOf(chosen)).toBeUndefined();
  expect(result.current.isGone(chosen)).toBe(false);
});
