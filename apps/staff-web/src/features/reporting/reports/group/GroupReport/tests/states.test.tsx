import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { formResponse, reportView } from '@/features/reporting/reports/report-fixture';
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
const row = () => within(screen.getByRole('group', { name: g.label }));
const student = (name: string) => row().getByRole('button', { name: new RegExp(name) });
const shown = () => screen.getByRole('article').getAttribute('aria-label');
const dialog = () => screen.queryByRole('dialog');
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const send = (name: string) => {
  fillShown();
  press(g.send.replace('{name}', name));
};
const SENT_A = { ...reportView(SENT), student_id: 's-1' };

/** A send stays on its way until the test refuses it. */
function heldSend() {
  const held: ((e: Error) => void)[] = [];
  apiSend.mockImplementation(
    (method: string) =>
      new Promise((_answer, refuse) => {
        if (method === 'POST') held.push(refuse);
      }),
  );
  return {
    refuse: async () => {
      await waitFor(() => expect(held).toHaveLength(1));
      await act(async () => held[0]?.(new Error('offline')));
    },
  };
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('a send on its way', () => {
  it('shows as such; leaving asks about the other student only', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    heldSend();
    const page = await openPage();
    send('سهيلة');
    await waitFor(() => expect(student('سهيلة').textContent).toContain(g.sending));
    await page.leave();
    expect(dialog()?.textContent).toContain('آية');
    expect(dialog()?.textContent).not.toContain('سهيلة');
  });

  it('as the last one it is not missing: leaving asks nothing', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT)));
    heldSend();
    const page = await openPage();
    send('آية');
    await waitFor(() => expect(student('آية').textContent).toContain(g.sending));
    await page.leave();
    expect(await screen.findByText('today')).toBeTruthy();
  });

  it('answered while the question is open: the press on the link goes on', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse(), SENT));
    const held = heldSend();
    const page = await openPage('s-1');
    send('سهيلة');
    await held.refuse();
    await waitFor(() => expect(student('سهيلة').textContent).toContain(g.failed));
    await page.leave();
    expect(dialog()?.textContent).toContain('سهيلة');
    const sent = withSibling(formResponse({}, SENT), SENT);
    apiFetch.mockImplementation((path: string) =>
      Promise.resolve(path === '/lessons/l-1/report-form' ? sent : []),
    );
    await page.readAgain();
    expect(await screen.findByText('today')).toBeTruthy();
  });
});

describe('a send that failed', () => {
  it('a line names the student, who is marked; leaving asks and staying opens the form', async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse()));
    const held = heldSend();
    const page = await openPage();
    send('سهيلة');
    await held.refuse();
    const line = g.failedLine.one.replace('{names}', 'سهيلة');
    expect(await screen.findByText(line)).toBeTruthy();
    expect(student('سهيلة').textContent).toContain(g.failed);
    fireEvent.click(student('آية'));
    await page.leave();
    press(g.leave.failedStay);
    await waitFor(() => expect(shown()).toBe('تقرير سهيلة'));
  });
});

describe('a correction typed into a sent report and not sent', () => {
  const correct = async () => {
    serveForm(apiFetch, apiSend, withSibling(formResponse({}, SENT), SENT));
    const page = await openPage('s-1');
    press(t.reports.edit);
    const homework = screen.getByRole('textbox', { name: t.reports.homework });
    fireEvent.change(homework, { target: { value: 'تصحيح' } });
    return page;
  };

  it('is a state of its own; leaving names the student, says it is lost, staying opens it', async () => {
    const page = await correct();
    await waitFor(() => expect(student('سهيلة').textContent).toContain(g.edited));
    fireEvent.click(student('آية'));
    await page.leave();
    const body = `${g.leave.editBody.one.replace('{names}', 'سهيلة')} ${g.leave.editLost}`;
    expect(within(dialog() ?? document.body).getByText(body)).toBeTruthy();
    press(g.leave.editStay);
    await waitFor(() => expect(shown()).toBe('تقرير سهيلة'));
  });

  it('once it is sent nothing is left to ask', async () => {
    const page = await correct();
    await waitFor(() => expect(student('سهيلة').textContent).toContain(g.edited));
    apiSend.mockResolvedValue({ ...SENT_A, version: 2, homework: 'تصحيح' });
    fillShown('تصحيح');
    press(g.resend.replace('{name}', 'سهيلة'));
    await waitFor(() => expect(student('سهيلة').textContent).toContain(g.sent));
    await page.leave();
    expect(await screen.findByText('today')).toBeTruthy();
  });
});
