import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { readStoredDraft } from '@/teacher/report/drafts';
import { formResponseV2 } from '@/teacher/report/testing/fixtures';
import { useV2Entry } from './use-v2-entry';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const sentEntry = () => {
  const [first] = formResponseV2().entries;
  if (!first) throw new Error('fixture has one entry');
  return { ...first, report: { ...first.report, status: 'submitted' as const, can_edit: true } };
};
const open = (entry: ReturnType<typeof sentEntry>) =>
  renderHook(() => useV2Entry(entry), { wrapper: queryWrapper(createTestQueryClient()) });

beforeEach(() => AsyncStorage.clear());

test('v2: corrections to a sent report survive a killed app and come back on edit', async () => {
  const entry = sentEntry();
  const first = await open(entry);
  await act(() => first.result.current.mode.startEdit());
  await act(() => first.result.current.update({ notes: 'مصحح' }));
  const id = entry.report.id;
  await waitFor(async () => expect((await readStoredDraft(id))?.body).toContain('مصحح'));
  await first.unmount();
  const again = await open(entry);
  await act(() => again.result.current.mode.startEdit());
  await waitFor(() => expect(again.result.current.values.notes).toBe('مصحح'));
});
