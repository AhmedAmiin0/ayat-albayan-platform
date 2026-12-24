import { reportPageRoutes, type ReportPageView } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { ReportPageScreen } from './ReportPageScreen';
import { mockCall } from '@ab/testing/mock-call';

// Invented data: no real student, teacher or family.
const mockApi = mockCall();
const mockParams = jest.fn((): object => ({ reportId: '00000000-0000-4000-8000-0000000000f1' }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => mockParams(),
}));

const grades = {
  recitation: null,
  memorization: null,
  revision: null,
  tajweed: null,
  engagement: null,
  commitment: null,
};
const view = (over: Partial<ReportPageView> = {}): ReportPageView => ({
  public_id: 'aaaabbbbccccddddeeeeffff00001111',
  student: { name: 'سهيلة' },
  teacher: { name: 'أبرار' },
  lesson: { starts_at: '2026-10-04T14:00:00Z', ends_at: '2026-10-04T14:45:00Z' },
  tz: 'Asia/Riyadh',
  report: {
    form_version: 1,
    attendance: 'on_time',
    program: 'quran',
    recited: 'الملك',
    new_memorization: null,
    revision: null,
    theory: null,
    grades,
    grade_overall: 'excellent',
    notes: 'أداء ممتاز',
    homework: null,
    next_plan: null,
    content: null,
    version: 1,
    submitted_at: '2026-10-04T15:00:00Z',
    edited_at: null,
  },
  attachments: [
    {
      id: '00000000-0000-4000-8000-0000000000a1',
      mime: 'image/png',
      size: 10,
      url: 'https://files.example/a',
    },
  ],
  pdf: { url: 'https://files.example/report.pdf' },
  ...over,
});

test("the saved report read-only by the report's uuid; a file and the PDF open", async () => {
  mockApi.onRead(() => view());
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await renderWithQuery(<ReportPageScreen />);
  expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/report-pages/by-report/00000000-0000-4000-8000-0000000000f1',
  });
  expect(screen.getByText(t.reportPage.teacher.replace('{name}', 'أبرار'))).toBeTruthy();
  expect(screen.queryByRole('textbox')).toBeNull();
  await fireEvent.press(
    screen.getByRole('button', { name: t.reportPage.file.replace('{n}', '1') }),
  );
  await fireEvent.press(screen.getByRole('button', { name: t.reportPage.downloadPdf }));
  await waitFor(() => expect(open).toHaveBeenCalledWith('https://files.example/report.pdf'));
  expect(open).toHaveBeenCalledWith('https://files.example/a');
  open.mockRestore();
});

test('the PDF still being prepared: says so, no download button', async () => {
  mockApi.onRead(() => view({ pdf: null }));
  await renderWithQuery(<ReportPageScreen />);
  expect(await screen.findByText(t.reportPage.pdfPending)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.reportPage.downloadPdf })).toBeNull();
});

test("the lesson's place in its package beside the teacher", async () => {
  const lesson = { ...view().lesson, slot: { position: 10, total: 12 } };
  mockApi.onRead(() => view({ lesson }));
  await renderWithQuery(<ReportPageScreen />);
  expect(await screen.findByText('الحلقة 10 من 12 · المعلم/ة: أبرار')).toBeTruthy();
});

test('not a reader (404): the not-found words with a retry', async () => {
  mockApi.onRead(() => Promise.reject(new Error('404')));
  await renderWithQuery(<ReportPageScreen />);
  expect(await screen.findByText(t.reportPage.notFound)).toBeTruthy();
});

test('opened from a link (ayatalbayan://report/<public id>): read by its public id', async () => {
  mockParams.mockReturnValue({ publicId: 'aaaabbbbccccddddeeeeffff00001111' });
  mockApi.onRead(() => view());
  await renderWithQuery(<ReportPageScreen />);
  expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/report-pages/aaaabbbbccccddddeeeeffff00001111',
  });
});

test("a list's report page is cached under its route key", async () => {
  const id = '00000000-0000-4000-8000-0000000000f1';
  mockParams.mockReturnValue({ reportId: id });
  mockApi.onRead(() => view());
  const client = createTestQueryClient();
  await renderWithQuery(<ReportPageScreen />, client);
  expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
  const key = reportPageRoutes.byReportId.key.of({ id });
  expect(client.getQueryData(key)).toEqual(view());
});

test("a link's report page is cached under its route key", async () => {
  const publicId = 'aaaabbbbccccddddeeeeffff00001111';
  mockParams.mockReturnValue({ publicId });
  mockApi.onRead(() => view());
  const client = createTestQueryClient();
  await renderWithQuery(<ReportPageScreen />, client);
  expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
  expect(client.getQueryData(reportPageRoutes.byPublicId.key.of({ publicId }))).toEqual(view());
});
