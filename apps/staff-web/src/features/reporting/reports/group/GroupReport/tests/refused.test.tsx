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
const row = () => within(screen.getByRole('group', { name: g.label }));
const pill = () => row().getByRole('button', { name: /سهيلة/ }).textContent;
const box = (name: string) => screen.getByRole<HTMLTextAreaElement>('textbox', { name });
const homework = () => box(t.reports.homework);
const type = (name: string, value: string) => fireEvent.change(box(name), { target: { value } });
const reads = () => apiFetch.mock.calls.filter(([path]) => path === '/lessons/l-1/report-form');
const conflict = new ApiError(409, { code: 'version_conflict' });
const calledOff = new ApiError(409, { code: 'lesson_cancelled' });
const lineOf = (forms: { one: string }) =>
  screen.queryByText(forms.one.replace('{names}', 'سهيلة'));
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent(), attendance: 'absent' };
const ELSEWHERE = { ...SENT, version: 2, homework: 'من جهاز آخر' };

/** The open form with a send held; from then on the server holds another report for it. */
async function opened(form: ReportFormResponse) {
  serveForm(apiFetch, apiSend, form);
  const send = heldSend(apiSend);
  const page = await openPage('s-1');
  apiFetch.mockImplementation((path: string) =>
    Promise.resolve(
      path === '/lessons/l-1/report-form' ? withSibling(formResponse({}, ELSEWHERE)) : [],
    ),
  );
  const edit = screen.queryByRole('button', { name: t.reports.edit });
  if (edit) fireEvent.click(edit);
  const press = () => {
    const bar = within(screen.getByRole('group', { name: t.reports.sendBar }));
    fireEvent.click(bar.getAllByRole('button')[0] ?? document.body);
  };
  return { page, send, press };
}

/** The reason is on the page once, no line says to send again and the form was read once. */
async function refusedFor(reason: string) {
  await screen.findAllByText(reason);
  expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual([reason]);
  expect(pill()).not.toContain(g.failed);
  expect([lineOf(g.failedLine), lineOf(g.failedEdit)]).toEqual([null, null]);
  expect(reads()).toHaveLength(1);
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('a refused send never takes away what the teacher typed', () => {
  it.each([
    ['another device sent it', conflict, t.reports.error.version_conflict],
    ['the lesson was called off', calledOff, t.reports.error.lesson_cancelled],
  ])('a first send, %s: the text stays, the reason once', async (_why, error, reason) => {
    const { send, press } = await opened(withSibling(formResponse()));
    fillShown('هنا');
    press();
    await send.refuse(error);
    await refusedFor(reason);
    expect(homework().value).toBe('هنا');
  });

  it('the new form: the same', async () => {
    const { send, press } = await opened(withSibling(formResponse({}, V2)));
    type(t.reports.v2.absentNote, 'هنا');
    press();
    await send.refuse(conflict);
    await refusedFor(t.reports.error.version_conflict);
    expect(box(t.reports.v2.absentNote).value).toBe('هنا');
  });

  it('a lost answer: words typed after it stay, also when the next send is refused', async () => {
    const { send, press } = await opened(withSibling(formResponse()));
    fillShown('هنا');
    press();
    await send.refuse(new TypeError('Failed to fetch'));
    await waitFor(() => expect(lineOf(g.failedLine)).toBeTruthy());
    type(t.reports.homework, 'هنا كلمتان أخريان');
    expect(homework().value).toBe('هنا كلمتان أخريان');
    expect(lineOf(g.failedLine)).toBeTruthy();
    press();
    await send.refuse(conflict);
    await refusedFor(t.reports.error.version_conflict);
    expect(homework().value).toBe('هنا كلمتان أخريان');
  });

  it('a correction: it stays, and leaving asks by the name', async () => {
    const { page, send, press } = await opened(withSibling(formResponse({}, SENT), SENT));
    fillShown('تصحيح');
    press();
    await send.refuse(conflict);
    await refusedFor(t.reports.error.version_conflict);
    expect(homework().value).toBe('تصحيح');
    expect(pill()).toContain(g.edited);
    await page.leave();
    const asked = screen.getByRole('dialog').textContent;
    expect(asked).toContain(g.leave.editBody.one.replace('{names}', 'سهيلة'));
  });

  it('a correction refused while the question is open: the page does not leave', async () => {
    const { page, send, press } = await opened(withSibling(formResponse({}, SENT), SENT));
    fillShown('تصحيح');
    press();
    await waitFor(() => expect(pill()).toContain(g.sending));
    await page.leave();
    await send.refuse(conflict);
    await waitFor(() => expect(pill()).toContain(g.edited));
    expect(screen.queryByText('today')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: g.leave.editStay }));
    expect(homework().value).toBe('تصحيح');
  });

  it('one student: nothing more is read, as before', async () => {
    const { send, press } = await opened(formResponse());
    fillShown('هنا');
    press();
    await send.refuse(conflict);
    expect(await screen.findByText(t.reports.error.version_conflict)).toBeTruthy();
    expect(reads()).toHaveLength(1);
    expect(homework().value).toBe('هنا');
  });
});
