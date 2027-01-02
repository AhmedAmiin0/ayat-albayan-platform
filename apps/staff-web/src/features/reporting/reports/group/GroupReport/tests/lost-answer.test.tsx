import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyContent, type ReportView } from '@ab/shared';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { formResponse } from '@/features/reporting/reports/report-fixture';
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
const NOTE = t.reports.v2.absentNote;
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent(), attendance: 'absent' };
const box = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: NOTE });
const type = (value: string) => fireEvent.change(box(), { target: { value } });
const pill = () =>
  within(screen.getByRole('group', { name: g.label })).getByRole('button', { name: /سهيلة/ });

/** The new form's send without an answer; the next read shows that it was received. */
async function received() {
  serveForm(apiFetch, apiSend, withSibling(formResponse({}, V2)));
  const send = heldSend(apiSend);
  const page = await openPage('s-1');
  type('هنا');
  const bar = within(screen.getByRole('group', { name: t.reports.sendBar }));
  fireEvent.click(bar.getAllByRole('button')[0] ?? document.body);
  await send.refuse(new TypeError('Failed to fetch'));
  await waitFor(() => expect(pill().textContent).toContain(g.failed));
  const sent = withSibling(
    formResponse({}, { ...V2, ...SENT, attendance: 'absent', notes: 'هنا' }),
  );
  apiFetch.mockImplementation((path: string) =>
    Promise.resolve(path === '/lessons/l-1/report-form' ? sent : []),
  );
  return page;
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('the new form: a send whose answer was lost, but that was received', () => {
  it('the same words: it is sent, and nothing asks to send it again', async () => {
    const page = await received();
    await page.readAgain();
    await waitFor(() => expect(pill().textContent).toBe(`سهيلة${g.sent}`));
  });

  it('newer words: a correction that is not sent, and they stay in the form', async () => {
    const page = await received();
    type('هنا وأكثر');
    await page.readAgain();
    await waitFor(() => expect(pill().textContent).toContain(g.edited));
    expect(box().value).toBe('هنا وأكثر');
  });
});
