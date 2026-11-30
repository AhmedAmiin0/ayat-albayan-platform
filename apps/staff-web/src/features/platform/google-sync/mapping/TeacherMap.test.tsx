import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  googleTeachers,
  TEACHER_A,
  TEACHER_B,
} from '@/features/platform/google-sync/google.fixture';
import { renderGoogle } from '@/features/platform/google-sync/testing/google-test-utils';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const s = t.googleSync.teachers;
const rowOf = async (name: string) => (await screen.findByText(name)).closest('li') as HTMLElement;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('teacher ↔ calendar mapping', () => {
  it('preselects the suggestion and «تأكيد» sends its calendar id', async () => {
    const onNote = vi.fn();
    renderGoogle({ tab: 'teachers', read: apiFetch, onNote });
    const row = await rowOf('Teacher A');
    expect(within(row).getByText(s.suggested.replace('{name}', 'Calendar Teacher A'))).toBeTruthy();
    expect(within(row).getByRole<HTMLSelectElement>('combobox').value).toBe(
      'fake-cal-a@group.calendar.example',
    );
    const saved = googleTeachers().map((r, i) =>
      i === 0
        ? {
            ...r,
            calendar_id: 'fake-cal-a@group.calendar.example',
            calendar_name: 'Calendar Teacher A',
            confirmed_at: '2026-10-22T09:00:00Z',
          }
        : r,
    );
    apiSend.mockResolvedValue(saved);
    fireEvent.click(within(row).getByRole('button', { name: t.googleSync.common.confirm }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PUT', `/admin/google/teachers/${TEACHER_A}`, {
        calendar_id: 'fake-cal-a@group.calendar.example',
      }),
    );
    await waitFor(() => expect(onNote).toHaveBeenCalledWith(t.googleSync.common.saved));
    const after = await rowOf('Teacher A');
    await waitFor(() => expect(within(after).getAllByText('Calendar Teacher A')).toHaveLength(2));
    expect(
      within(after).getByRole<HTMLButtonElement>('button', { name: t.googleSync.common.confirm })
        .disabled,
    ).toBe(true);
  });

  it('no suggestion: confirm stays disabled until a pick; «بدون تقويم» sends null', async () => {
    renderGoogle({ tab: 'teachers', read: apiFetch });
    const row = await rowOf('Teacher B');
    const confirm = within(row).getByRole<HTMLButtonElement>('button', {
      name: t.googleSync.common.confirm,
    });
    expect(confirm.disabled).toBe(true);
    const select = within(row).getByRole<HTMLSelectElement>('combobox');
    const none = within(select).getByRole<HTMLOptionElement>('option', { name: s.none });
    fireEvent.change(select, { target: { value: none.value } });
    apiSend.mockResolvedValue(googleTeachers());
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PUT', `/admin/google/teachers/${TEACHER_B}`, {
        calendar_id: null,
      }),
    );
  });

  it('lists only the discovered calendars as choices', async () => {
    renderGoogle({ tab: 'teachers', read: apiFetch });
    const select = within(await rowOf('Teacher B')).getByRole('combobox');
    const names = within(select)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(names).toEqual([s.pick, s.none, 'Calendar Teacher A', 'Calendar Teacher B']);
  });

  it('no active teacher: the empty line', async () => {
    renderGoogle({ tab: 'teachers', read: apiFetch, routes: [['/admin/google/teachers', []]] });
    expect(await screen.findByText(s.empty)).toBeTruthy();
  });
});
