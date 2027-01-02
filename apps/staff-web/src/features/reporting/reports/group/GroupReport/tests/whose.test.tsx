import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyContent, type ReportView } from '@ab/shared';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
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

const g = t.reports.group;
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent() };
const bar = () => within(screen.getByRole('group', { name: t.reports.sendBar }));
const title = (name: string) => t.reports.entryFor.replace('{name}', name);

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('whose report is open stays in view down to the send button', () => {
  it.each([
    ['the first form', {}],
    ['the new form', V2],
  ])('%s: the bar at the bottom and its button name the open student', async (_form, version) => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, version)));
    await openPage();
    expect(bar().getByText(title('سهيلة'))).toBeTruthy();
    expect(bar().getByRole('button', { name: g.send.replace('{name}', 'سهيلة') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^آية/ }));
    expect(bar().getByText(title('آية'))).toBeTruthy();
    expect(bar().getByRole('button', { name: g.send.replace('{name}', 'آية') })).toBeTruthy();
  });

  it('a correction: the button names whose', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    await openPage('s-1');
    fireEvent.click(screen.getByRole('button', { name: t.reports.edit }));
    expect(bar().getByRole('button', { name: g.resend.replace('{name}', 'سهيلة') })).toBeTruthy();
  });

  it.each([
    [t.reports.submit, {}],
    [t.reports.v2.send, V2],
  ])('one student: the button says «%s» and the bar no name, as before', async (label, version) => {
    serveForm(apiFetch, apiSend, formResponse({}, version));
    const page = await openPage();
    expect(bar().getByRole('button', { name: label })).toBeTruthy();
    expect(bar().queryByText(title('سهيلة'))).toBeNull();
    expect(screen.queryByRole('status', { name: '' })?.textContent ?? '').not.toContain('سهيلة');
    expect(page.address()).toBe('/teacher/report/l-1');
  });
});

describe('the address follows the open student', () => {
  it('on opening and on a press, so a reload opens the same form', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    const page = await openPage();
    await vi.waitFor(() => expect(page.address()).toBe('/teacher/report/l-1?student=s-2'));
    fireEvent.click(screen.getByRole('button', { name: /^سهيلة/ }));
    await vi.waitFor(() => expect(page.address()).toBe('/teacher/report/l-1?student=s-1'));
  });

  it('a back press that is held: the browser stands on the page before, which is left alone', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    const page = await openPage('s-1');
    const here = window.location.pathname;
    window.history.pushState(null, '', '/before');
    fireEvent.click(screen.getByRole('button', { name: /^آية/ }));
    await act(async () => Promise.resolve());
    expect(page.address()).toBe('/teacher/report/l-1?student=s-1');
    window.history.replaceState(null, '', here);
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    await vi.waitFor(() => expect(page.address()).toBe('/teacher/report/l-1?student=s-2'));
  });
});
