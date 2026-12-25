import type { StudentRecordingView } from '@ab/schedule';
import { teacherOptionFixture } from '@ab/shared/testing';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { teachersForQuery, type TeacherChoice } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { useTeacherChoices } from '@/student-file/recordings/teacher-choices/teacher-choices';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const renderChoices = (client = createTestQueryClient()) =>
  renderHook<TeacherChoice[], { rows: StudentRecordingView[] }>(
    ({ rows }) => useTeacherChoices(rows, true),
    { initialProps: { rows: [] }, wrapper: queryWrapper(client) },
  );

test('an admin chooses among every teacher of GET /students/teacher-options', async () => {
  mockApi.onRead(() => [teacherOptionFixture({ id: 't1', display_name_ar: 'أبرار' })]);
  const { result } = await renderChoices();
  await waitFor(() => expect(result.current).toEqual([{ id: 't1', name: 'أبرار' }]));
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({ method: 'GET', path: '/students/teacher-options' }),
  );
});

test('options that break the route answer are refused, so no teacher is offered', async () => {
  mockApi.onRead(() => [{ id: 't1', display_name_ar: 'أبرار' }]);
  const client = createTestQueryClient();
  const { result } = await renderChoices(client);
  const options = () => client.getQueryState(teachersForQuery(call).queryKey);
  await waitFor(() => expect(['success', 'error']).toContain(options()?.status));
  expect(result.current).toEqual([]);
});

test('the list another page has read a moment ago is not asked for again', async () => {
  mockApi.clear();
  const client = createTestQueryClient();
  const abrar = teacherOptionFixture({ id: 't1', display_name_ar: 'أبرار' });
  client.setQueryData(teachersForQuery(call).queryKey, [abrar]);
  const { result } = await renderChoices(client);
  expect(result.current).toEqual([{ id: 't1', name: 'أبرار' }]);
  expect(mockApi.reads()).toEqual([]);
});
