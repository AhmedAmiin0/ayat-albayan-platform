import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
const row = () => within(screen.getByRole('group', { name: g.label }));
const student = (name: string) => row().getByRole('button', { name: new RegExp(name) });
const shown = () => screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'));
const form = (name: string) => t.reports.entryFor.replace('{name}', name);

describe('the form of a lesson with two students', () => {
  beforeEach(() => vi.stubGlobal('scrollTo', vi.fn()));
  afterEach(() => {
    vi.unstubAllGlobals();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('a row names every student, says sent or missing in words, and counts them', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    await openPage();
    expect(student('سهيلة').textContent).toContain(g.sent);
    expect(student('آية').textContent).toContain(g.missing);
    expect(row().getByText('أُرسل 1 من 2')).toBeTruthy();
  });

  it('opens on the first student without a sent report, one form at a time', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    await openPage();
    expect(shown()).toEqual([form('آية')]);
    expect(student('آية').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(student('سهيلة'));
    expect(shown()).toEqual([form('سهيلة')]);
  });

  it('opens on the student whose row was pressed', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    await openPage('s-2');
    expect(shown()).toEqual([form('آية')]);
  });

  it('each student keeps an own attendance: one chosen is not chosen for the other', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    await openPage();
    const late = () =>
      screen.getByRole<HTMLInputElement>('radio', { name: t.enums.attendance.late });
    fireEvent.click(late());
    expect(late().checked).toBe(true);
    fireEvent.click(student('آية'));
    expect(late().checked).toBe(false);
  });

  it('one student: no row, no count, no line and no heading over the form', async () => {
    serveForm(apiFetch, apiSend, formResponse());
    await openPage();
    expect(screen.queryByRole('group', { name: g.label })).toBeNull();
    expect(screen.queryByRole('heading', { level: 2, name: form('سهيلة') })).toBeNull();
    await waitFor(() => expect(shown()).toEqual([form('سهيلة')]));
  });
});
