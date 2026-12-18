import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openV2, pick } from '@/features/reporting/reports/entry-v2/v2-test-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
const MARKS_PATH = '/lessons/l-1/page-marks';
mockApi.onRead(byPath((path: string) => (path === MARKS_PATH ? MARKS : apiFetch(path))));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = '51000000-0000-4000-8000-000000000001';
const NOUR = 'b0000000-0000-4000-8000-000000000001';
const b = t.bookReport;
const mark = (page: number, kind: string, note: string | null = null) => ({
  student_id: STUDENT,
  book_id: NOUR,
  book_title: 'نور البيان',
  page,
  kind,
  note,
});
const MARKS = {
  marks: [
    mark(14, 'mistake'),
    mark(3, 'tajweed'),
    mark(3, 'highlight'),
    mark(14, 'mistake'),
    mark(14, 'note', 'مد'),
  ],
};
const LINE_14 = 'نور البيان، صفحة 14: خطأ 2، ملاحظة: مد';
const LINE_3 = 'نور البيان، صفحة 3: تجويد 1، تظليل 1';

async function openWithMarks() {
  const article = await openV2({ read: apiFetch, report: { student_id: STUDENT } });
  pick(t.reports.v2.attendanceTitle, t.reports.v2.attendance.on_time);
  return article;
}

describe('PageMarksCard (docs/74): the book page lines in the report form', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('pre-fills one line per book page, by page, with counts and notes', async () => {
    await openWithMarks();
    const card = await screen.findByRole('region', { name: b.title });
    const items = within(card).getAllByTestId('report-page-line');
    expect(items.map((li) => li.dataset.key)).toEqual([`${NOUR}:3`, `${NOUR}:14`]);
    expect(within(card).getByText(LINE_14)).toBeTruthy();
    expect(within(card).getByText(LINE_3)).toBeTruthy();
  });

  it('removes one line from this report only, keeping the rest', async () => {
    await openWithMarks();
    const card = await screen.findByRole('region', { name: b.title });
    const remove = b.remove.replace('{line}', LINE_14);
    fireEvent.click(within(card).getByRole('button', { name: remove }));
    await waitFor(() => expect(within(card).queryByText(LINE_14)).toBeNull());
    expect(within(card).getByText(LINE_3)).toBeTruthy();
  });

  it('shows no card for an absent student', async () => {
    await openV2({ read: apiFetch, report: { student_id: STUDENT } });
    pick(t.reports.v2.attendanceTitle, t.reports.v2.attendance.absent);
    expect(screen.queryByRole('region', { name: b.title })).toBeNull();
  });
});
