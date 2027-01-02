import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { useDealDialog } from '@/features/sales/pipeline/DealDialog/use-deal-dialog';

const STAGES = [
  { id: 's1', name: 'تواصل أول' },
  { id: 's2', name: 'عرض السعر' },
];
const client = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
const openedOn = (stage: string | null, stages = STAGES) => {
  const ends = { onSaved: vi.fn(), onFailed: vi.fn(), onClose: vi.fn() };
  const props = { pipelineId: 'p', stages, stage, ...ends };
  const { result } = renderHook(() => useDealDialog(props), { wrapper });
  return result.current.form.state.values.stage_id;
};

it('opens on the stage it was added to, else on the first one', () => {
  expect(openedOn('s2')).toBe('s2');
  expect(openedOn(null)).toBe('s1');
  expect(openedOn(null, [])).toBe('');
});
