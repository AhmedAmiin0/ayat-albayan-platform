import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyContent } from '@ab/shared';
import { withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { formResponse } from '@/features/reporting/reports/report-fixture';
import { openPage, serveForm } from './group-page.testing';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

describe('the new form (form_version 2) of a lesson with two students', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('an absence sent for the first, and the second student’s form opens', async () => {
    const form = formResponse({}, { form_version: 2, content: emptyContent() });
    serveForm(apiFetch, apiSend, withSibling(form));
    await openPage();
    fireEvent.click(screen.getByRole('radio', { name: t.reports.v2.attendance.absent }));
    fireEvent.click(screen.getByRole('button', { name: t.reports.group.send.replace('{name}', 'سهيلة') }));
    expect(await screen.findByText(/^تم استلام تقرير سهيلة.* بقي تقرير آية\.$/)).toBeTruthy();
    expect(screen.getByRole('article').getAttribute('aria-label')).toBe('تقرير آية');
    const posts = apiSend.mock.calls.filter(([method]) => method === 'POST');
    expect(posts.map(([, path]) => path)).toEqual(['/reports/r-1/v2/submit']);
  });
});
