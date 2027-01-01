// @vitest-environment jsdom
import { byPath, mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { draftFromLead } from '@/features/teaching/booking/booking-entries';
import { respond, STUDENT_ID } from '@/features/teaching/booking/wizard-fixture';
import { useBookingWizard } from '@/features/teaching/booking/BookingWizard/use-booking-wizard';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const initial = draftFromLead({ leadId: 'lead-1', phone: '+966501234567', name: 'أم جود' }, null);

function wizard() {
  mockApi.onRead(byPath(respond));
  const calls = { onChoice: vi.fn(), onOpenStudent: vi.fn() };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const props = { ...calls, initial, primary: null, siblings: [] };
  return { ...calls, ...renderHook(() => useBookingWizard(props), { wrapper }) };
}

it('there is no step before the first', () => {
  const { result } = wizard();
  const first = result.current.step;
  act(() => result.current.onBack());
  expect([result.current.step, result.current.isFirst]).toEqual([first, true]);
  act(() => result.current.onNext());
  expect(result.current.isFirst).toBe(false);
  act(() => result.current.onBack());
  expect(result.current.step).toBe(first);
});

it('tells the page the kind and the package together, whichever was chosen', () => {
  const { result, onChoice } = wizard();
  const { kind, pkg } = result.current.draft;
  const other = kind === 'trial' ? 'package' : 'trial';
  act(() => result.current.patch({ durationMin: 45 }));
  expect(onChoice).not.toHaveBeenCalled();
  act(() => result.current.patch({ kind: other }));
  expect(onChoice).toHaveBeenLastCalledWith({ kind: other, pkg });
  act(() => result.current.patch({ pkg: '12' }));
  expect(onChoice).toHaveBeenLastCalledWith({ kind: other, pkg: '12' });
});

it('opens a student of the family with the kind that was being booked', () => {
  const { result, onOpenStudent } = wizard();
  act(() => result.current.onOpenStudent(STUDENT_ID));
  expect(onOpenStudent).toHaveBeenCalledWith(STUDENT_ID, result.current.draft.kind);
});
