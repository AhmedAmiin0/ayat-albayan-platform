import { act, renderHook, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { drawerClient, guidOf } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { useStudentPlaceForm } from '@/features/teaching/schedule/places/StudentPlaceForm/use-student-place-form';
import { PREVIEW, TWO } from './place-form-fixture';
import { openForm } from './place-form-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => mockApi.reset('write'));

describe('who may leave a booked lesson (R-SCH-13)', () => {
  it('a student without a code is offered by name alone', async () => {
    const nour = { id: guidOf('s-3'), name: 'نور', code: null, counted: true, on_lesson: true };
    openForm(mockApi, 'remove', { students: [nour] });
    expect(await screen.findByRole('radio', { name: 'نور' })).toBeTruthy();
  });

  it('picking somebody who is not on the lesson picks nobody', async () => {
    mockApi.onRead(({ path }) => (path.endsWith('/students') ? { students: [] } : PREVIEW));
    const client = drawerClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const props = { lesson: TWO, action: 'remove', onBack: vi.fn(), onDone: vi.fn() } as const;
    const { result } = renderHook(() => useStudentPlaceForm(props), { wrapper });
    const [first] = result.current.leaving;
    act(() => result.current.pickLeaving(first?.value ?? ''));
    expect(result.current.place.student?.id).toBe(guidOf('s-1'));
    act(() => result.current.pickLeaving(guidOf('s-9')));
    expect(result.current.place.student).toBeNull();
  });
});
