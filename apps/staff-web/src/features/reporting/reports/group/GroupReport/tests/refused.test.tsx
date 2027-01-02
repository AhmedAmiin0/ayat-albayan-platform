import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReportFormResponse } from '@ab/shared';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { formResponse } from '@/features/reporting/reports/report-fixture';
import { fillShown } from './fill-shown.testing';
import { openPage, serveForm } from './group-page.testing';
import { heldSend } from './held-send.testing';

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
const row = () => within(screen.getByRole('group', { name: g.label }));
const pill = () => row().getByRole('button', { name: /سهيلة/ }).textContent;
const homework = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.reports.homework });
const reads = () => apiFetch.mock.calls.filter(([path]) => path === '/lessons/l-1/report-form');
const conflict = new ApiError(409, { code: 'version_conflict' });
const calledOff = new ApiError(409, { code: 'lesson_cancelled' });
const ELSEWHERE = { ...SENT, homework: 'من جهاز آخر' };

/** The open form is sent and refused with `error`; the server then holds `next`. */
async function refused(form: ReportFormResponse, error: Error, next: ReportFormResponse) {
  serveForm(apiFetch, apiSend, form);
  const send = heldSend(apiSend);
  await openPage('s-1');
  const edit = screen.queryByRole('button', { name: t.reports.edit });
  if (edit) fireEvent.click(edit);
  fillShown('هنا');
  const bar = within(screen.getByRole('group', { name: t.reports.sendBar }));
  fireEvent.click(bar.getAllByRole('button')[0] ?? document.body);
  apiFetch.mockImplementation((path: string) =>
    Promise.resolve(path === '/lessons/l-1/report-form' ? next : []),
  );
  await send.refuse(error);
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('a refused send: the page shows what the server has', () => {
  it('sent from another device: the open form becomes that report', async () => {
    const sent = withSibling(formResponse({}, ELSEWHERE));
    await refused(withSibling(formResponse()), conflict, sent);
    await waitFor(() => expect(pill()).toContain(g.sent));
    expect(homework().value).toBe(ELSEWHERE.homework);
    expect(homework().matches(':disabled')).toBe(true);
    expect(screen.getByText(t.reports.error.version_conflict)).toBeTruthy();
  });

  it('the answer was lost, the report was received: it shows as sent', async () => {
    const sent = withSibling(formResponse({}, { ...SENT, homework: 'هنا' }));
    await refused(withSibling(formResponse()), new TypeError('Failed to fetch'), sent);
    await waitFor(() => expect(pill()).toContain(g.sent));
    expect(screen.queryByText(t.common.error)).toBeNull();
    expect(screen.queryByText(new RegExp(g.failed))).toBeNull();
  });

  it('a correction saved on another device meanwhile', async () => {
    const newer = withSibling(formResponse({}, { ...ELSEWHERE, version: 2 }), SENT);
    await refused(withSibling(formResponse({}, SENT), SENT), conflict, newer);
    await waitFor(() => expect(homework().value).toBe(ELSEWHERE.homework));
    expect(pill()).toContain(g.sent);
  });

  it('a lesson called off: says so once, and never to send it again', async () => {
    const form = withSibling(formResponse());
    await refused(form, calledOff, { ...form, submit_block: 'lesson_cancelled' });
    await waitFor(() => expect(reads()).toHaveLength(2));
    const said = screen.getAllByRole('alert').map((a) => a.textContent);
    expect(said).toEqual([t.reports.error.lesson_cancelled]);
    expect(screen.queryByText(g.failedLine.one.replace('{names}', 'سهيلة'))).toBeNull();
    expect(homework().value).toBe('هنا');
  });

  it('one student: nothing more is read, as before', async () => {
    await refused(formResponse(), conflict, formResponse({}, ELSEWHERE));
    expect(await screen.findByText(t.reports.error.version_conflict)).toBeTruthy();
    expect(reads()).toHaveLength(1);
    expect(homework().value).toBe('هنا');
  });
});
