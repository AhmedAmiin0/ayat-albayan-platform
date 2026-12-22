import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openV2, pick } from '@/features/reporting/reports/entry-v2/v2-test-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
const MARKS_PATH = '/lessons/l-1/page-marks';
mockApi.onRead(byPath((path: string) => (path === MARKS_PATH ? MARKS : apiFetch(path))));
mockApi.onWrite(bySend(() => ({})));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = '51000000-0000-4000-8000-000000000001';
const TUHFA = 'a7b10000-0000-4000-8000-000000000001';
const b = t.bookReport;
const word = (verse: number, over: object = {}) => ({
  student_id: STUDENT,
  book_id: TUHFA,
  book_title: 'تحفة الأطفال',
  page: 2,
  kind: 'mistake',
  note: null,
  verse,
  half: 1,
  word_text: 'كَرِّرَنَّهْ',
  letter_text: null,
  ...over,
});
const MARKS = { marks: [word(12), word(3, { half: 0, letter_text: 'رِّ', kind: 'tajweed' })] };
const LINE_12 = 'تحفة الأطفال، البيت 12، العجز: كَرِّرَنَّهْ — خطأ';
const LINE_3 = 'تحفة الأطفال، البيت 3، الصدر: كَرِّرَنَّهْ، الحرف رِّ — تجويد';

describe('PageMarksCard (docs/74 Phase 2): typed book words in the report form', () => {
  afterEach(() => apiFetch.mockReset());

  it('pre-fills one line per marked word, as the family PDF prints it', async () => {
    await openV2({ read: apiFetch, report: { student_id: STUDENT } });
    pick(t.reports.v2.attendanceTitle, t.reports.v2.attendance.on_time);
    const card = await screen.findByRole('region', { name: b.title });
    expect(within(card).getByText(LINE_12)).toBeTruthy();
    expect(within(card).getByText(LINE_3)).toBeTruthy();
  });

  it('removes one word line from this report only', async () => {
    await openV2({ read: apiFetch, report: { student_id: STUDENT } });
    pick(t.reports.v2.attendanceTitle, t.reports.v2.attendance.on_time);
    const card = await screen.findByRole('region', { name: b.title });
    fireEvent.click(
      within(card).getByRole('button', { name: b.remove.replace('{line}', LINE_12) }),
    );
    await waitFor(() => expect(within(card).queryByText(LINE_12)).toBeNull());
    expect(within(card).getByText(LINE_3)).toBeTruthy();
  });
});
