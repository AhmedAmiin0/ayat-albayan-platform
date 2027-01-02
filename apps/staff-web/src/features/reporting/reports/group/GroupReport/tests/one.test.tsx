import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SENT_REPORT as SENT } from '@ab/shared/testing';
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

describe('a lesson with one student', () => {
  const scroll = vi.fn();
  beforeEach(() => {
    Element.prototype.scrollIntoView = scroll;
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    for (const mock of [apiFetch, apiSend, scroll]) mock.mockReset();
  });

  it.each([
    ['a first send', {}, t.reports.submit],
    ['a correction', SENT, t.reports.resubmit],
  ])('%s: the page stays at the confirmation and the focus is not moved', async (_w, over, label) => {
    serveForm(apiFetch, apiSend, formResponse({}, over));
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    await openPage();
    const edit = screen.queryByRole('button', { name: t.reports.edit });
    if (edit) fireEvent.click(edit);
    fillShown();
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(await screen.findByText(/تم استلام التقرير/)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.reports.edit })).toBeTruthy();
    expect(scroll).not.toHaveBeenCalled();
    expect(focus).not.toHaveBeenCalled();
  });
});
