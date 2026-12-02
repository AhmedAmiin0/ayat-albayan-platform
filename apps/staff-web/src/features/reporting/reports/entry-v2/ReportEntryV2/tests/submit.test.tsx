import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { openV2, pick, v2Report } from '@/features/reporting/reports/entry-v2/v2-test-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const v2 = t.reports.v2;
const p = v2.picker;

function fillQuran() {
  pick(v2.attendanceTitle, v2.attendance.on_time);
  const [recited] = screen.getAllByRole('button', { name: v2.pickRange });
  if (recited) fireEvent.click(recited);
  fireEvent.click(screen.getByRole('button', { name: /سورة الفاتحة/ }));
  fireEvent.click(screen.getByRole('button', { name: p.done }));
  pick('تقييم التسميع', t.enums.grade.excellent);
}

describe('the new report form: send and autosave', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-10-03T14:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('only the attendance is required: nothing else picked still sends', async () => {
    apiSend.mockResolvedValue(v2Report({ status: 'submitted', version: 1, attendance: 'late' }));
    await openV2({ read: apiFetch });
    fireEvent.click(screen.getByRole('button', { name: v2.send }));
    expect(await screen.findByText(t.reports.error.missing_attendance)).toBeTruthy();
    expect(apiSend).not.toHaveBeenCalledWith('POST', expect.anything(), expect.anything());
    pick(v2.attendanceTitle, v2.attendance.late);
    fireEvent.click(screen.getByRole('button', { name: v2.send }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        'POST',
        '/reports/r-1/v2/submit',
        expect.objectContaining({
          attendance: 'late',
          content: expect.objectContaining({ segments: [] }),
        }),
      ),
    );
  });

  it('a new part opens after the last saved ayah', async () => {
    await openV2({ read: apiFetch });
    const buttons = screen.getAllByRole('button', { name: v2.pickRange });
    if (buttons[1]) fireEvent.click(buttons[1]);
    const dialog = screen.getByRole('dialog', { name: v2.segment.new });
    expect(within(dialog).getByRole('status').textContent).toContain(
      'يبدأ تلقائيًا بعد آخر حفظ (الآية 15).',
    );
  });

  it('sends the v2 body (parts, suggested overall, version; untouched homework left to the API) and reads «سُلِّم التقرير»', async () => {
    apiSend.mockImplementation((method: string) =>
      Promise.resolve(
        method === 'POST'
          ? v2Report({
              status: 'submitted',
              version: 1,
              attendance: 'on_time',
              pdf_status: 'pending',
            })
          : v2Report(),
      ),
    );
    await openV2({ read: apiFetch });
    fillQuran();
    fireEvent.click(screen.getByRole('button', { name: v2.send }));
    expect(await screen.findByText(t.reports.submitted)).toBeTruthy();
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/reports/r-1/v2/submit',
      expect.objectContaining({
        attendance: 'on_time',
        program: 'quran',
        overall: 'excellent',
        expectedVersion: 0,
        content: expect.objectContaining({
          segments: [{ kind: 'recited', surah: 1, from: 1, to: 7, grade: 'excellent' }],
        }),
      }),
    );
    expect(apiSend.mock.calls.find((c) => c[0] === 'POST')?.[2]).not.toHaveProperty('homework');
    // Sent: read-only until edited, which re-opens the same report.
    expect(screen.queryByRole('button', { name: v2.send })).toBeNull();
    expect(screen.getByRole('radio', { name: v2.attendance.on_time }).matches(':disabled')).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: t.reports.edit }));
    expect(screen.getByRole('button', { name: t.reports.resubmit })).toBeTruthy();
  });

  it('a refusal reads in the API words', async () => {
    apiSend.mockImplementation((method: string) =>
      method === 'POST'
        ? Promise.reject(new ApiError(409, { code: 'form_version_mismatch' }))
        : Promise.resolve(v2Report()),
    );
    await openV2({ read: apiFetch });
    fillQuran();
    fireEvent.click(screen.getByRole('button', { name: v2.send }));
    expect(await screen.findByText(t.reports.error.form_version_mismatch)).toBeTruthy();
  });

  it('autosaves to /v2/draft after a pause; «احفظ مسودة» saves at once', async () => {
    apiSend.mockResolvedValue(v2Report());
    await openV2({ read: apiFetch });
    fireEvent.click(screen.getByRole('button', { name: v2.quick.keep_going }));
    fireEvent.click(screen.getByRole('button', { name: v2.saveDraft }));
    const quick = expect.objectContaining({
      content: expect.objectContaining({ quick: ['keep_going'] }),
    });
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PUT', '/reports/r-1/v2/draft', quick),
    );
    fireEvent.change(screen.getByRole('textbox', { name: new RegExp(v2.note) }), {
      target: { value: 'أحسنت' },
    });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(apiSend).toHaveBeenCalledWith(
      'PUT',
      '/reports/r-1/v2/draft',
      expect.objectContaining({ notes: 'أحسنت' }),
    );
    expect(await screen.findByText(/حُفظت المسودة/)).toBeTruthy();
  });
});
