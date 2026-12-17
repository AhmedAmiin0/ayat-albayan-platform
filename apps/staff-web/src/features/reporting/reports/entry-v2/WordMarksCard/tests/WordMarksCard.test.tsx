import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openV2, pick } from '@/features/reporting/reports/entry-v2/v2-test-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
const MARKS_PATH = '/lessons/l-1/word-marks';
mockApi.onRead(byPath((path: string) => (path === MARKS_PATH ? MARKS : apiFetch(path))));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = '51000000-0000-4000-8000-000000000001';
const r = t.mushaf.report;
const PAGE_1 = { v: 1, p: 1, b: [{ t: 'ayah', s: 1, a: 2, w: ['ٱلْحَمْدُ', 'لِلَّهِ'] }] };
const MARKS = {
  marks: [
    { word: '1:2:2', kind: 'tajweed', student_id: STUDENT },
    { word: '1:2:1', kind: 'mistake', student_id: STUDENT },
    { word: '2:1:1', kind: 'note', student_id: STUDENT },
  ],
};

async function openWithMarks() {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(PAGE_1))));
  const article = await openV2({ read: apiFetch, report: { student_id: STUDENT } });
  pick(t.reports.v2.attendanceTitle, t.reports.v2.attendance.on_time);
  return article;
}

describe('WordMarksCard (docs/73): the saved marks in the report form', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('pre-fills the marks by ayah with each word and its kind', async () => {
    await openWithMarks();
    const card = await screen.findByRole('region', { name: r.title });
    expect(within(card).getByText('سورة الفاتحة · الآية 2')).toBeTruthy();
    expect(within(card).getByText('ٱلْحَمْدُ').className).toContain('font-mushaf');
    expect(within(card).getByText(r.kinds.tajweed)).toBeTruthy();
  });

  it('names a word whose page was not read by its place, never by its key', async () => {
    await openWithMarks();
    const card = await screen.findByRole('region', { name: r.title });
    expect(within(card).getByText(r.wordN.replace('{n}', '1'))).toBeTruthy();
    expect(within(card).queryByText('2:1:1')).toBeNull();
  });

  it('carries the test ids the report journey reads', async () => {
    await openWithMarks();
    const card = await screen.findByTestId('report-word-marks');
    const items = within(card).getAllByTestId('report-word-mark');
    expect(items.map((li) => li.dataset.key)).toEqual(['1:2:1', '1:2:2', '2:1:1']);
    expect(within(items[0] ?? card).getByTestId('report-word-mark-remove')).toBeTruthy();
  });

  it('removes one mark from this report only, keeping the others', async () => {
    await openWithMarks();
    const card = await screen.findByRole('region', { name: r.title });
    fireEvent.click(within(card).getByRole('button', { name: r.remove.replace('{text}', 'ٱلْحَمْدُ') }));
    await waitFor(() => expect(within(card).queryByText('ٱلْحَمْدُ')).toBeNull());
    expect(within(card).getByText('لِلَّهِ')).toBeTruthy();
  });
});
