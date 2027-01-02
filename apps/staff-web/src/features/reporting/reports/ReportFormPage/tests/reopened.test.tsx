import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyContent, type ReportFormResponse, type ReportView } from '@ab/shared';
import { withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { createQueryClient } from '@/lib/query';
import { formResponse, reportView } from '@/features/reporting/reports/report-fixture';
import { openPage } from '@/features/reporting/reports/group/GroupReport/tests/group-page.testing';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const V2: Partial<ReportView> = { form_version: 2, content: emptyContent(), attendance: 'absent' };
const box = (label: string) => screen.getByRole<HTMLTextAreaElement>('textbox', { name: label });
const type = (label: string, value: string) => fireEvent.change(box(label), { target: { value } });
const drafts = () => apiSend.mock.calls.filter(([method]) => method === 'PUT');
const savedDrafts = (n: number) =>
  waitFor(() => expect(drafts()).toHaveLength(n), { timeout: 3000 });

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('a form that is opened again shows the draft the server has', () => {
  it.each([
    { form: 'the first', key: 'homework', label: t.reports.homework, version: {} },
    { form: 'the new', key: 'notes', label: t.reports.v2.absentNote, version: V2 },
  ])('$form form: typed, saved, left, opened again', async ({ key, label, version }) => {
    const form = formResponse({}, version);
    // What the page read first is never read again within five minutes.
    apiFetch.mockImplementation((path: string) =>
      path === '/lessons/l-1/report-form' ? Promise.resolve(form) : Promise.resolve([]),
    );
    apiSend.mockImplementation((_method: string, _path: string, body: object) =>
      Promise.resolve(reportView({ ...version, ...body })),
    );
    const page = await openPage();
    type(label, 'سورة الملك');
    await savedDrafts(1);
    await page.leave();
    await page.go('/teacher/report/l-1');
    await screen.findByRole('article');
    expect(box(label).value).toBe('سورة الملك');
    type(label, 'سورة الملك 5');
    await savedDrafts(2);
    expect(drafts()[1]?.[2]).toMatchObject({ [key]: 'سورة الملك 5' });
  });

  it('opened again within 30 seconds: the typed text at once, and the form is read again', async () => {
    const path = '/lessons/l-1/report-form';
    const reads = () => apiFetch.mock.calls.filter(([read]) => read === path);
    const early = { submit_block: 'not_started' } as const;
    apiFetch.mockImplementation((read: string) =>
      Promise.resolve(read === path ? formResponse(early) : []),
    );
    apiSend.mockImplementation((_method: string, _path: string, body: object) =>
      Promise.resolve(reportView(body)),
    );
    const page = await openPage(undefined, createQueryClient());
    expect(screen.getByText(t.reports.error.not_started)).toBeTruthy();
    type(t.reports.homework, 'سورة الملك');
    await savedDrafts(1);
    await screen.findByText(/حُفظت المسودة/);
    await page.leave();
    let started: (form: ReportFormResponse) => void = () => undefined;
    apiFetch.mockImplementation((read: string) =>
      read === path ? new Promise((done) => (started = done)) : Promise.resolve([]),
    );
    await page.go('/teacher/report/l-1');
    await screen.findByRole('article');
    expect(box(t.reports.homework).value).toBe('سورة الملك');
    expect(reads()).toHaveLength(2);
    started(formResponse({}, { homework: 'سورة الملك' }));
    await waitFor(() => expect(screen.queryByText(t.reports.error.not_started)).toBeNull());
    expect(box(t.reports.homework).value).toBe('سورة الملك');
  });

  it('the answer of a save never fills the open form anew, nor the other student’s', async () => {
    apiFetch.mockImplementation((path: string) =>
      Promise.resolve(path === '/lessons/l-1/report-form' ? withSibling(formResponse()) : []),
    );
    let answer: (view: ReportView) => void = () => undefined;
    apiSend.mockImplementation(() => new Promise<ReportView>((done) => (answer = done)));
    await openPage();
    type(t.reports.homework, 'الملك');
    await savedDrafts(1);
    type(t.reports.homework, 'الملك 5');
    answer(reportView({ homework: 'الملك' }));
    await screen.findByText(/حُفظت المسودة/);
    expect(box(t.reports.homework).value).toBe('الملك 5');
    fireEvent.click(screen.getByRole('button', { name: /^آية/ }));
    expect(box(t.reports.homework).value).toBe('');
  });
});
