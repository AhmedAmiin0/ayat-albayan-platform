import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReportView } from '@ab/shared';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { formResponse, reportView } from '@/features/reporting/reports/report-fixture';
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

const row = () => within(screen.getByRole('group', { name: t.reports.group.label }));
const go = (name: string) => fireEvent.click(row().getByRole('button', { name: new RegExp(name) }));
const homework = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.reports.homework });
const type = (value: string) => fireEvent.change(homework(), { target: { value } });
const drafts = () => apiSend.mock.calls.filter(([method]) => method === 'PUT');

describe('changing the student loses nothing', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('typed, changed at once, back: the text is there, and is saved for its own student', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    await openPage();
    type('سورة الملك');
    go('آية');
    expect(homework().value).toBe('');
    go('سهيلة');
    expect(homework().value).toBe('سورة الملك');
    go('آية');
    await waitFor(() => expect(drafts()).toHaveLength(1), { timeout: 3000 });
    expect(drafts()[0]?.slice(1)).toEqual([
      '/reports/r-1/draft',
      expect.objectContaining({ homework: 'سورة الملك' }),
    ]);
  });

  it('with the save still on its way', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    let answer: (view: ReportView) => void = () => undefined;
    apiSend.mockImplementation(() => new Promise<ReportView>((resolve) => (answer = resolve)));
    await openPage();
    type('النبأ');
    await waitFor(() => expect(drafts()).toHaveLength(1), { timeout: 3000 });
    go('آية');
    await act(async () => answer(reportView({ homework: 'النبأ' })));
    go('سهيلة');
    expect(homework().value).toBe('النبأ');
  });

  it('an open edit of a sent report stays open with what was typed', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    await openPage('s-1');
    fireEvent.click(screen.getByRole('button', { name: t.reports.edit }));
    type('تصحيح');
    go('آية');
    go('سهيلة');
    expect(homework().value).toBe('تصحيح');
    expect(screen.getByRole('button', { name: t.reports.group.resend.replace('{name}', 'سهيلة') })).toBeTruthy();
  });
});
