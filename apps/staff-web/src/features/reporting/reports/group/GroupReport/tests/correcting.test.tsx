import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { formResponse, reportView } from '@/features/reporting/reports/report-fixture';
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
const pill = (name: string) =>
  row().getByRole('button', { name: new RegExp(name) }).textContent;
const dialog = () => screen.queryByRole('dialog');
const SAVED = { ...reportView(SENT), version: 2, homework: 'تصحيح' };

/** A correction of the first student, on its way; the other report is sent. */
async function correcting() {
  serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT), SENT));
  const send = heldSend(apiSend);
  const page = await openPage('s-1');
  fireEvent.click(screen.getByRole('button', { name: t.reports.edit }));
  fillShown('تصحيح');
  fireEvent.click(screen.getByRole('button', { name: g.resend.replace('{name}', 'سهيلة') }));
  await waitFor(() => expect(pill('سهيلة')).toContain(g.sending));
  return { page, send };
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('a correction on its way is not sent yet', () => {
  it('leaving asks by the name, and says that it would be lost', async () => {
    const { page } = await correcting();
    await page.leave();
    expect(dialog()?.textContent).toContain(g.leave.editBody.one.replace('{names}', 'سهيلة'));
    expect(dialog()?.textContent).toContain(g.leave.editLost);
  });

  it('received while the question is open: the press on the link goes on by itself', async () => {
    const { page, send } = await correcting();
    await page.leave();
    await send.answer(SAVED);
    expect(await screen.findByText('today')).toBeTruthy();
  });

  it('refused: what was typed stays, and the line says to save it again', async () => {
    const { page, send } = await correcting();
    await send.refuse(new Error('offline'));
    expect(
      await screen.findByText(g.failedEdit.one.replace('{names}', 'سهيلة')),
    ).toBeTruthy();
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.reports.homework }).value)
      .toBe('تصحيح');
    await page.leave();
    expect(dialog()?.textContent).toContain(g.leave.editLost);
  });

  it.each(['correction', 'first send'])(
    'a %s received while the lists are still read: sent, not «sending»',
    async (kind) => {
      const first = kind === 'first send';
      serveForm(apiFetch, apiSend, withSibling(formResponse({}, first ? {} : SENT), SENT));
      const send = heldSend(apiSend);
      const page = await openPage('s-1');
      if (!first) fireEvent.click(screen.getByRole('button', { name: t.reports.edit }));
      fillShown('تصحيح');
      const button = (first ? g.send : g.resend).replace('{name}', 'سهيلة');
      fireEvent.click(screen.getByRole('button', { name: button }));
      await waitFor(() => expect(pill('سهيلة')).toContain(g.sending));
      apiFetch.mockReturnValue(new Promise(() => undefined));
      await send.answer(SAVED);
      await waitFor(() => expect(pill('سهيلة')).toContain(g.sent));
      await page.leave();
      expect(await screen.findByText('today')).toBeTruthy();
    },
  );
});
