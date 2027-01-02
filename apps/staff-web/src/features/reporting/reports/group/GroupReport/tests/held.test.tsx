import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyContent, type ReportFormResponse, type ReportView } from '@ab/shared';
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
const NAME = 'سهيلة';
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent(), attendance: 'absent' };
const refusal = (code: string) => new ApiError(409, { code });
const row = () => within(screen.getByRole('group', { name: g.label }));
const pill = () => row().getByRole('button', { name: new RegExp(NAME) }).textContent;
const box = (name: string) => screen.getByRole<HTMLTextAreaElement>('textbox', { name });
const type = (name: string, value: string) => fireEvent.change(box(name), { target: { value } });
const sendIt = () => {
  const bar = within(screen.getByRole('group', { name: t.reports.sendBar }));
  fireEvent.click(bar.getAllByRole('button')[0] ?? document.body);
};
const question = () => screen.getByRole('dialog').textContent;

async function opened(form: ReportFormResponse) {
  serveForm(apiFetch, apiSend, form);
  const send = heldSend(apiSend);
  return { page: await openPage('s-1'), send };
}

async function sentBut(error: Error, form = withSibling(formResponse())) {
  const { page, send } = await opened(form);
  fillShown('هنا');
  sendIt();
  await send.refuse(error);
  await screen.findAllByRole('alert');
  return page;
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('a first send refused for good: its words are in the open form alone', () => {
  it.each(['version_conflict', 'edit_window_closed', 'form_version_mismatch', 'lesson_cancelled'])(
    '%s: not sent, never «send it again», and leaving asks by the name',
    async (code) => {
      const page = await sentBut(refusal(code));
      expect(pill()).toContain(g.missing);
      await page.leave();
      expect(question()).toContain(g.leave.body.one.replace('{names}', NAME));
      expect(question()).toContain(g.leave.textLost);
      fireEvent.click(screen.getByRole('button', { name: g.leave.failedStay }));
      expect(box(t.reports.homework).value).toBe('هنا');
    },
  );

  it.each([
    ['the first', {}],
    ['the new', V2],
  ])('%s form, one student: leaving asks as well', async (_form, version) => {
    const { page, send } = await opened(formResponse({}, version));
    if (version === V2) type(t.reports.v2.absentNote, 'هنا');
    else fillShown('هنا');
    sendIt();
    await send.refuse(refusal('version_conflict'));
    await screen.findAllByRole('alert');
    await page.leave();
    expect(question()).toContain(t.reports.v2.leave.body);
  });
});

describe('a send whose answer was lost, but that was received', () => {
  const received = () =>
    apiFetch.mockImplementation((path: string) =>
      Promise.resolve(
        path === '/lessons/l-1/report-form'
          ? withSibling(formResponse({}, { ...SENT, ...WRITTEN, version: 1 }), SENT)
          : [],
      ),
    );
  const WRITTEN = {
    attendance: 'on_time',
    recited: 'هنا',
    new_memorization: 'هنا',
    revision: 'هنا',
    theory: 'هنا',
    notes: 'هنا',
    homework: 'هنا',
    next_plan: 'هنا',
  } as const;

  it('words typed after it: a correction not sent, and leaving asks', async () => {
    const page = await sentBut(new TypeError('Failed to fetch'));
    type(t.reports.homework, 'هنا وأكثر');
    received();
    await page.readAgain();
    await waitFor(() => expect(pill()).toContain(g.edited));
    await page.leave();
    expect(question()).toContain(g.leave.editBody.one.replace('{names}', NAME));
  });
});

describe('a draft save that failed', () => {
  /** The form with one text typed whose save failed. */
  async function unsaved(form: ReportFormResponse, label: string = t.reports.homework) {
    serveForm(apiFetch, apiSend, form);
    apiSend.mockRejectedValue(new TypeError('Failed to fetch'));
    const page = await openPage('s-1');
    type(label, 'الملك');
    await screen.findByText(t.reports.saveFailed);
    return page;
  }

  it.each([
    ['the first', {}, t.reports.homework],
    ['the new', V2, t.reports.v2.absentNote],
  ])('%s form, one student: leaving asks', async (_form, version, label) => {
    const page = await unsaved(formResponse({}, version), label);
    await page.leave();
    expect(question()).toContain(t.reports.v2.leave.body);
  });

  it('several students: leaving asks by the name, though nothing was sent', async () => {
    const page = await unsaved(withSibling(formResponse()));
    await page.leave();
    expect(question()).toContain(g.leave.body.one.replace('{names}', NAME));
  });

  it('a saved draft still leaves without a question', async () => {
    serveForm(apiFetch, apiSend, formResponse());
    const page = await openPage();
    type(t.reports.homework, 'الملك');
    await screen.findByText(/حُفظت المسودة/);
    await page.leave();
    expect(screen.getByText('today')).toBeTruthy();
  });
});
