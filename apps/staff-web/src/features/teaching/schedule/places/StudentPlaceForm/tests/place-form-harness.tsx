import type { PlaceAction, PlacePreview } from '@ab/schedule';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import type { mockCall } from '@ab/testing/mock-call';
import { drawerClient } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { StudentPlaceForm } from '@/features/teaching/schedule/places/StudentPlaceForm';
import { foundRow, LAYAN, PREVIEW, TWO } from './place-form-fixture';

type MockApi = ReturnType<typeof mockCall>;
interface Api {
  preview?: PlacePreview | ApiError;
  students?: object[];
  search?: object[];
}

/** The form over a stub api; `api` is what its three reads answer. */
export function openForm(mockApi: MockApi, action: PlaceAction, api: Api = {}) {
  const { preview = PREVIEW, students = [], search = [foundRow('s-9', LAYAN)] } = api;
  mockApi.onRead(({ path }) => {
    if (path.endsWith('/students')) return { students };
    if (!path.includes('/student-places'))
      return { items: search, total: 1, page: 1, pageSize: 25 };
    if (preview instanceof ApiError) throw preview;
    return preview;
  });
  render(
    <QueryClientProvider client={drawerClient()}>
      <StudentPlaceForm lesson={TWO} action={action} onBack={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
}
export const type = (value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), { target: { value } });
export const radio = (name: string | RegExp) =>
  screen.getByRole<HTMLInputElement>('radio', { name });

export async function pickLayan() {
  type(LAYAN);
  fireEvent.click(
    await screen.findByRole('button', { name: new RegExp(LAYAN) }, { timeout: 2000 }),
  );
}
