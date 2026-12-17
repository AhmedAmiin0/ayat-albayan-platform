import type { ReportFormResponse } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t, ltr } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { reportFormKey } from '@/core/lib/query/report-form';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { ReportFormScreen } from '@/teacher/report/screens/ReportFormScreen/ReportFormScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ lessonId: 'l-1' }),
  usePathname: () => '/teacher/reports/l-1',
}));
const mockPick = jest.fn();
jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: (s: string) => mockPick(s) }));
const mockUpload = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: {
    storage: { from: () => ({ uploadToSignedUrl: (...a: unknown[]) => mockUpload(...a) }) },
  },
}));

const me = { id: 't-abrar', display_name_ar: 'أبرار', tz: 'Africa/Cairo', students: [] };

function serve(form: ReportFormResponse) {
  mockApi.onRead(async ({ path: p }) => (p === '/teachers/me' ? me : form));
  return renderWithQuery(<ReportFormScreen />);
}

beforeEach(() => jest.clearAllMocks());

test('the Google Form’s questions: identity read-only, الحضور, the done fields, 6 rubrics + overall, after fields', async () => {
  await serve(formResponse());
  expect(await screen.findByText(t.reports.readOnlyHint)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/lessons/l-1/report-form' });
  expect(screen.getByText('يوسف أحمد')).toBeTruthy();
  expect(screen.getByText(ltr('AB-0182'))).toBeTruthy();
  expect(screen.getByRole('radio', { name: t.enums.program.quran, checked: true })).toBeTruthy();
  for (const a of Object.values(t.enums.attendance))
    expect(screen.getByRole('radio', { name: a })).toBeTruthy();
  expect(screen.getAllByRole('radio', { name: t.enums.grade.needs_review })).toHaveLength(7);
  expect(screen.getByText(`${t.reports.overall} *`)).toBeTruthy();
  // Required in the form when attended: «*»; theory and next plan are not.
  for (const k of ['recited', 'notes', 'homework'] as const)
    expect(screen.getByText(`${t.reports[k]} *`)).toBeTruthy();
  expect(screen.getByText(t.reports.theory)).toBeTruthy();
  expect(screen.getByText(t.reports.nextPlan)).toBeTruthy();
  expect(screen.getByText(t.reports.submit)).toBeTruthy();
});

test('reopening: an older saved copy never seeds the fields over the server’s newer draft', async () => {
  const client = createTestQueryClient();
  client.setQueryData(reportFormKey('l-1'), formResponse());
  mockApi.onRead(async ({ path: p }) =>
    p === '/teachers/me' ? me : formResponse({ recited: 'الفاتحة' }),
  );
  await renderWithQuery(<ReportFormScreen />, client);
  await waitFor(() => expect(screen.getByLabelText(t.reports.recited).props.value).toBe('الفاتحة'));
});

test('a sent report past its edit window is read-only: no submit, says why', async () => {
  const sent = {
    status: 'submitted' as const,
    version: 2,
    can_edit: false,
    attendance: 'on_time' as const,
    recited: 'الفاتحة',
  };
  await serve(formResponse(sent));
  expect(await screen.findByText(t.reports.editClosed)).toBeTruthy();
  expect(screen.queryByText(t.reports.submit)).toBeNull();
  expect(screen.queryByText(t.reports.resubmit)).toBeNull();
  expect(
    screen.getByRole('radio', { name: t.enums.attendance.on_time }).props.accessibilityState,
  ).toMatchObject({
    checked: true,
    disabled: true,
  });
  expect(screen.getByLabelText(t.reports.recited).props.editable).toBe(false);
  expect(screen.queryByText(t.payments.mobile.pickPhoto)).toBeNull();
});

test('a photo from the gallery: signed upload of its bytes, then registered on the report', async () => {
  const bytes = new Uint8Array([1, 2, 3]).buffer;
  mockPick.mockResolvedValue({ uri: 'file:///p.jpg', mime: 'image/jpeg', bytes, size: 3 });
  mockUpload.mockResolvedValue({ data: {}, error: null });
  mockApi.onWrite(async ({ method: _m, path: p }) =>
    p.endsWith('/upload-url')
      ? { bucket: 'report-attachments', path: 'r-1/a.jpg', token: 'tok', signed_url: 'x' }
      : {
          id: 'a-1',
          storage_path: 'r-1/a.jpg',
          mime: 'image/jpeg',
          size: 3,
          created_at: '2026-10-03T14:00:00Z',
        },
  );
  await serve(formResponse());
  await fireEvent.press(await screen.findByText(t.payments.mobile.pickPhoto));
  expect(await screen.findByText(new RegExp(t.reports.fileKind.image))).toBeTruthy();
  expect(mockPick).toHaveBeenCalledWith('library');
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/reports/r-1/attachments/upload-url',
    body: { mime: 'image/jpeg', size: 3 },
  });
  expect(mockUpload).toHaveBeenCalledWith('r-1/a.jpg', 'tok', bytes, { contentType: 'image/jpeg' });
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/reports/r-1/attachments',
      body: { mime: 'image/jpeg', size: 3, path: 'r-1/a.jpg' },
    }),
  );
});
