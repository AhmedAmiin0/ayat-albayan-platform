import { aTemplateView } from '@ab/shared/testing';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useApprovedTemplates } from './use-approved-templates';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const ROWS = [
  aTemplateView({ key: 'lesson_reminder' }),
  aTemplateView({ key: 'welcome_greeting', status: 'pending' }),
  aTemplateView({ key: 'lesson_rating' }),
];

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(() => ROWS);
});

test('keeps only approved templates and leaves out the lesson rating', async () => {
  const wrapper = queryWrapper(createTestQueryClient());
  const { result } = await renderHook(() => useApprovedTemplates(true), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.map((row) => row.key)).toEqual(['lesson_reminder']);
  expect(mockApi.reads()).toContainEqual(expect.objectContaining({ path: '/messaging/templates' }));
});

test('a disabled read asks nothing', async () => {
  const wrapper = queryWrapper(createTestQueryClient());
  const { result } = await renderHook(() => useApprovedTemplates(false), { wrapper });
  expect(result.current.fetchStatus).toBe('idle');
  expect(mockApi.reads()).toEqual([]);
});
