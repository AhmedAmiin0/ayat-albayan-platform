import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openV2 } from '@/features/reporting/reports/entry-v2/v2-test-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend(() => Promise.resolve(null)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const v2 = t.reports.v2;

afterEach(() => apiFetch.mockReset());

describe('the report form keeps its send in view (docs/65 T-UX-3)', () => {
  it('pins send, save draft and the hint in one named bar at the bottom of the page scroll', async () => {
    await openV2({ read: apiFetch });
    const bar = screen.getByRole('group', { name: t.reports.sendBar });
    expect(bar.classList.contains('sticky')).toBe(true);
    expect(bar.classList.contains('bottom-0')).toBe(true);
    expect(within(bar).getByRole('button', { name: v2.send })).toBeTruthy();
    expect(within(bar).getByRole('button', { name: v2.saveDraft })).toBeTruthy();
    expect(within(bar).getByText(v2.sendHint)).toBeTruthy();
  });

  it('is no scroll box of its own and sits inside the student article', async () => {
    const article = await openV2({ read: apiFetch });
    const bar = within(article).getByRole('group', { name: t.reports.sendBar });
    expect(bar.className).not.toMatch(/overflow|max-h-/);
  });

  it('gives the admin the same one bar', async () => {
    await openV2({ read: apiFetch, role: 'admin' });
    expect(screen.getAllByRole('group', { name: t.reports.sendBar })).toHaveLength(1);
  });
});
