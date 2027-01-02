import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyContent, type ReportView } from '@ab/shared';
import { withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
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
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent() };
const sendOf = (name: string) => g.send.replace('{name}', name);
const bar = () => within(screen.getByRole('group', { name: t.reports.sendBar }));
const shownAlerts = (text: string) =>
  screen.getAllByRole('alert').filter((a) => a.textContent === text);

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('several students: why a report was not sent stands at its button', () => {
  it.each([
    ['the first form', {}],
    ['the new form', V2],
  ])('%s: the form’s own check, once, in the bar that stays in view', async (_form, version) => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, version)));
    await openPage();
    fireEvent.click(screen.getByRole('button', { name: sendOf('سهيلة') }));
    const reason = t.reports.error.missing_attendance;
    expect((await bar().findByRole('alert')).textContent).toBe(reason);
    expect(shownAlerts(reason)).toHaveLength(1);
  });

  it('a refusal of the server', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    await openPage();
    apiSend.mockRejectedValue(new ApiError(403, { code: 'edit_window_closed' }));
    fillShown();
    fireEvent.click(screen.getByRole('button', { name: sendOf('سهيلة') }));
    const reason = t.reports.error.edit_window_closed;
    expect((await bar().findByRole('alert')).textContent).toBe(reason);
    expect(shownAlerts(reason)).toHaveLength(1);
  });

  it('a lesson that has not started', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({ submit_block: 'not_started' })));
    await openPage();
    expect(bar().getByRole('alert').textContent).toBe(t.reports.error.not_started);
    expect(shownAlerts(t.reports.error.not_started)).toHaveLength(1);
  });

  it('«save draft» and the saved line stand under the bar', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, V2)));
    await openPage();
    const save = { name: t.reports.v2.saveDraft };
    expect(bar().queryByRole('button', save)).toBeNull();
    fireEvent.click(screen.getByRole('button', save));
    await waitFor(() => expect(screen.getByText(/حُفظت المسودة/)).toBeTruthy());
    expect(bar().queryByText(/حُفظت المسودة/)).toBeNull();
  });
});

describe('one student: as before', () => {
  it('the reason at the end of the form, the draft in the bar', async () => {
    serveForm(apiFetch, apiSend, formResponse({}, V2));
    await openPage();
    fireEvent.click(screen.getByRole('button', { name: t.reports.v2.send }));
    expect(shownAlerts(t.reports.error.missing_attendance)).toHaveLength(1);
    expect(bar().queryByRole('alert')).toBeNull();
    expect(bar().getByRole('button', { name: t.reports.v2.saveDraft })).toBeTruthy();
  });
});
