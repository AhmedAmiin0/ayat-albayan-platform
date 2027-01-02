import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { formResponse } from '@/features/reporting/reports/report-fixture';
import { openPage, serveForm } from './group-page.testing';
import { fillShown } from './fill-shown.testing';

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
const shown = () => screen.getByRole('article').getAttribute('aria-label');
const form = (name: string) => t.reports.entryFor.replace('{name}', name);
const posts = () => apiSend.mock.calls.filter(([method]) => method === 'POST');
const sendOf = (name: string) =>
  screen.getByRole('button', { name: g.send.replace('{name}', name) });
const sendShown = (name: string) => {
  fillShown();
  fireEvent.click(sendOf(name));
};
const dialog = () => screen.queryByRole('dialog', { name: g.leave.title.one });

describe('sending the reports of a lesson with two students', () => {
  const scroll = vi.fn();
  beforeEach(() => {
    Element.prototype.scrollIntoView = scroll;
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    for (const mock of [apiFetch, apiSend, scroll]) mock.mockReset();
  });

  it('first sent: says for whom and who is left; the next form opens with focus, on top', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    await openPage();
    sendShown('سهيلة');
    expect(await screen.findByText(/^تم استلام تقرير سهيلة.* بقي تقرير آية\.$/)).toBeTruthy();
    expect(shown()).toBe(form('آية'));
    const heading = screen.getByRole('heading', { level: 2, name: form('آية') });
    expect(document.activeElement).toBe(heading);
    expect(scroll).toHaveBeenCalledWith({ block: 'start' });
    expect(posts().map(([, path]) => path)).toEqual(['/reports/r-1/submit']);
  });

  it('last sent: says the reports of all students are sent', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    await openPage();
    sendShown('آية');
    expect(await screen.findByText(new RegExp(g.allSent))).toBeTruthy();
    expect(screen.getByText('أُرسل 2 من 2')).toBeTruthy();
    expect(posts().map(([, path]) => path)).toEqual(['/reports/r-2/submit']);
  });

  it('leaving asks between the first send and the last, and «write it now» stays', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    const page = await openPage('s-1');
    await page.leave();
    expect(within(dialog() ?? document.body).getByText(/آية/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: g.leave.stay.one }));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(shown()).toBe(form('آية'));
    const heading = screen.getByRole('heading', { level: 2, name: form('آية') });
    await waitFor(() => expect(document.activeElement).toBe(heading));
  });

  it('«later» leaves at once', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    const page = await openPage();
    await page.leave();
    fireEvent.click(await screen.findByRole('button', { name: g.leave.leave }));
    expect(await screen.findByText('today')).toBeTruthy();
  });

  it.each([
    ['before any was sent', {}, {}],
    ['with everything sent', SENT, SENT],
  ])('leaving %s asks nothing', async (_when, first, second) => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, first), second));
    const page = await openPage();
    await page.leave();
    expect(await screen.findByText('today')).toBeTruthy();
    expect(dialog()).toBeNull();
  });

  it('closing the tab gets no browser prompt', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    await openPage();
    const closing = new Event('beforeunload', { cancelable: true });
    act(() => void window.dispatchEvent(closing));
    expect(closing.defaultPrevented).toBe(false);
  });
});
