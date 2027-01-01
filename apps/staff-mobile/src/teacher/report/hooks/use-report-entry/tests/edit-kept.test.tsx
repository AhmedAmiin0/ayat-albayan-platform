import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { readStoredDraft } from '@/teacher/report/drafts';
import { reportView } from '@/teacher/report/testing/fixtures';
import { useReportEntry } from '@/teacher/report/hooks/use-report-entry/use-report-entry';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const SENT = reportView({ status: 'submitted', can_edit: true, notes: 'مرسل' });
const open = () =>
  renderHook(() => useReportEntry(SENT, 'quran'), {
    wrapper: queryWrapper(createTestQueryClient()),
  });

beforeEach(() => AsyncStorage.clear());

test('corrections to a sent report survive a killed app and come back when edit reopens', async () => {
  const first = await open();
  await act(() => first.result.current.mode.startEdit());
  await act(() => first.result.current.set('notes', 'مصحح'));
  await waitFor(async () => expect((await readStoredDraft('r-1'))?.body).toContain('مصحح'));
  expect(mockApi.writes()).toEqual([]);
  await first.unmount();
  const again = await open();
  expect(again.result.current.values.notes).toBe('مرسل');
  await act(() => again.result.current.mode.startEdit());
  await waitFor(() => expect(again.result.current.values.notes).toBe('مصحح'));
});
