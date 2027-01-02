import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReportFormResponse } from '@ab/shared';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { formResponse } from '@/features/reporting/reports/report-fixture';
import { fillShown } from './fill-shown.testing';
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

const g = t.reports.group;
const homework = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.reports.homework });
const serve = (forms: Record<string, ReportFormResponse>) =>
  apiFetch.mockImplementation((path: string) =>
    Promise.resolve(forms[path.split('/')[2] ?? ''] ?? []),
  );

/** The form of another lesson of the same two students. */
function another(form: ReportFormResponse): ReportFormResponse {
  const entries = form.entries.map((e) => ({
    ...e,
    report: { ...e.report, id: `${e.report.id}-2`, lesson_id: 'l-2' },
  }));
  return { ...form, lesson: { ...form.lesson, id: 'l-2' }, entries };
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('one tree for one and for several students', () => {
  it('a second student joins and leaves: the form keeps what was typed', async () => {
    serveForm(apiFetch, apiSend, formResponse());
    const page = await openPage();
    fireEvent.change(homework(), { target: { value: 'سورة الملك' } });
    const box = homework();
    serve({ 'l-1': withSibling(formResponse()) });
    await page.readAgain();
    expect(await screen.findByRole('group', { name: g.label })).toBeTruthy();
    expect(homework()).toBe(box);
    expect(homework().value).toBe('سورة الملك');
    serve({ 'l-1': formResponse() });
    await page.readAgain();
    await waitFor(() => expect(screen.queryByRole('group', { name: g.label })).toBeNull());
    expect(homework()).toBe(box);
  });

  it('what was sent belongs to its lesson: the next lesson’s form starts from nothing', async () => {
    const form = withSibling(formResponse());
    serveForm(apiFetch, apiSend, form);
    const page = await openPage();
    fillShown();
    fireEvent.click(screen.getByRole('button', { name: g.send.replace('{name}', 'سهيلة') }));
    expect(await screen.findByText(/^تم استلام تقرير سهيلة/)).toBeTruthy();
    const sent = withSibling(formResponse({}, SENT));
    serve({ 'l-1': sent, 'l-2': another(form) });
    await page.go('/teacher/report/l-2');
    fireEvent.click(await screen.findByRole('button', { name: g.leave.leave }));
    expect(await screen.findByText('أُرسل 0 من 2')).toBeTruthy();
    expect(screen.queryByText(/^تم استلام تقرير سهيلة/)).toBeNull();
  });
});

describe('the line after a send', () => {
  it('is on the page while it is empty, so a reader hears what appears in it', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    await openPage();
    const line = screen.getByTestId('send-status');
    expect([line.getAttribute('role'), line.textContent]).toEqual(['status', '']);
    fillShown();
    fireEvent.click(screen.getByRole('button', { name: g.send.replace('{name}', 'سهيلة') }));
    await waitFor(() => expect(line.textContent).toMatch(/بقي تقرير آية\.$/));
    serve({ 'l-1': withSibling(formResponse({}, SENT), SENT) });
  });

  it('follows who is missing now, also when the other report was sent elsewhere', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    const page = await openPage();
    fillShown();
    fireEvent.click(screen.getByRole('button', { name: g.send.replace('{name}', 'سهيلة') }));
    await waitFor(() =>
      expect(screen.getByTestId('send-status').textContent).toMatch(/بقي تقرير آية\.$/),
    );
    serve({ 'l-1': withSibling(formResponse({}, SENT), SENT) });
    await page.readAgain();
    await waitFor(() =>
      expect(screen.getByTestId('send-status').textContent).toContain(g.allSent),
    );
  });
});
