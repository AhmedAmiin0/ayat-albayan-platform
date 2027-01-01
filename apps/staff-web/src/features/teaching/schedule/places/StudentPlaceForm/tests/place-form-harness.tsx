import type { PlaceAction, PlacePreview } from '@ab/schedule';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import type { mockCall } from '@ab/testing/mock-call';
import {
  drawerClient,
  guidOf,
  JOUD,
  lesson,
  SUHAILA,
} from '@/features/teaching/schedule/lesson/lesson-fixture';
import { StudentPlaceForm } from '@/features/teaching/schedule/places/StudentPlaceForm';

type MockApi = ReturnType<typeof mockCall>;
export const held = { lessons_left: 7, lessons_total: 8, starts_on: '2026-10-20' };
export const PREVIEW: PlacePreview = {
  ...{ remaining: 4, owner: false, family_told: true },
  package: { ...held, early: false, booked: { one: 7, remaining: 3 } },
  has_files: { one: false, remaining: true },
};
const found = (id: string, name: string) => ({
  ...{ id: guidOf(id), name, code: 'AB-0199', status: 'active', program: 'quran' },
  ...{ tz: 'Asia/Riyadh', created_at: '2026-01-01T00:00:00Z', teacher_name: null },
  ...{ guardian_name: 'أم ليان', guardian_phone: '+966500090099' },
});
const TWO = lesson({
  id: guidOf('l-1'),
  students: [
    { ...SUHAILA, id: guidOf('s-1') },
    { ...JOUD, id: guidOf('s-2') },
  ],
});
interface Api {
  preview?: PlacePreview | ApiError;
  students?: object[];
  search?: object[];
}

/** The form over a stub api; `api` is what its three reads answer. */
export function openForm(mockApi: MockApi, action: PlaceAction, api: Api = {}) {
  const { preview = PREVIEW, students = [], search = [found('s-9', 'ليان')] } = api;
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
  type('ليان');
  fireEvent.click(await screen.findByRole('button', { name: /ليان/ }, { timeout: 2000 }));
}
