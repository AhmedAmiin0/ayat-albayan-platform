import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { formResponse } from '@/features/reporting/reports/report-fixture';
import { renderReportForm } from '@/features/reporting/reports/report-form-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend(() => Promise.resolve(null)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => apiFetch.mockReset());

describe('the first report form keeps its send in view too (docs/65 T-UX-3)', () => {
  it('pins the send in a named bar at the bottom of the page scroll', async () => {
    renderReportForm(apiFetch, formResponse());
    await screen.findByRole('region', { name: t.reports.identity });
    const bar = screen.getByRole('group', { name: t.reports.sendBar });
    expect(bar.classList.contains('sticky')).toBe(true);
    expect(bar.className).not.toMatch(/overflow|max-h-/);
    expect(within(bar).getByRole('button', { name: t.reports.submit })).toBeTruthy();
  });
});
