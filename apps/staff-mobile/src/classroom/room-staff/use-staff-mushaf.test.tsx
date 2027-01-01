import { PUBLIC_SETTING_DEFAULTS, type PublicSettings } from '@ab/settings';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { publicConfigQuery } from '@ab/mobile-kit';
import { freshQueryClient, queryWrapper, seedPublicConfig } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { useStaffMushaf } from './use-staff-mushaf';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const L = '0a5c2b1e-6c3e-4d61-9a43-1b2f9b8e7d10';
const LESSON = { kind: 'lesson', id: L } as const;
const MARKS = [{ word: '1:1:2', kind: 'mistake', ayah: '1:1' }] as const;
const formReads = () => mockApi.reads().filter((r) => r.path.includes('report-form'));

function seeded(config: Partial<PublicSettings>) {
  const client = freshQueryClient();
  seedPublicConfig(client, config);
  return client;
}

function setup(
  target: { kind: 'lesson' | 'meeting'; id: string },
  config: Partial<PublicSettings> = { classroom_mushaf_enabled: true },
) {
  mockApi.reset();
  mockApi.answer('GET', `/lessons/${L}/report-form`, {
    entries: [{ student: { id: 's-1', name: 'سارة' } }],
  });
  mockApi.answer('POST', `/lessons/${L}/word-marks`, { saved: 1, replayed: false });
  const client = freshQueryClient();
  seedPublicConfig(client, config);
  return renderHook(() => useStaffMushaf(target), { wrapper: queryWrapper(client) });
}

test('once the join says teacher, the room saves its marks to the report, once per batch', async () => {
  const { result } = await setup(LESSON);
  expect(result.current.options).toEqual({ enabled: true });
  await act(async () => result.current.onJoinedAs('teacher'));
  await waitFor(() =>
    expect(result.current.options.students).toEqual([{ id: 's-1', name: 'سارة' }]),
  );
  const save = result.current.options.onSaveMarks;
  await act(async () => save?.({ marks: [...MARKS], studentId: 's-1' }));
  await act(async () => save?.({ marks: [...MARKS], studentId: 's-1' }));
  const posts = mockApi.writes().map((w) => w.body as { idempotency_key: string });
  expect(posts).toHaveLength(2);
  expect(posts[0]).toMatchObject({
    student_id: 's-1',
    marks: [{ word: '1:1:2', kind: 'mistake' }],
  });
  expect(posts[1]?.idempotency_key).toBe(posts[0]?.idempotency_key);
});

test('an admin, a meeting, or the switch off get no save and read no report', async () => {
  const admin = await setup(LESSON);
  await act(async () => admin.result.current.onJoinedAs('admin'));
  expect(admin.result.current.options).toEqual({ enabled: true });
  const meeting = await setup({ kind: 'meeting', id: L });
  await act(async () => meeting.result.current.onJoinedAs('teacher'));
  expect(meeting.result.current.options).toEqual({ enabled: true });
  const off = await setup(LESSON, { classroom_mushaf_enabled: false });
  await act(async () => off.result.current.onJoinedAs('teacher'));
  expect(off.result.current.options).toEqual({ enabled: false });
  expect(formReads()).toEqual([]);
});

test('the watch-together video follows its own admin switch', async () => {
  const off = await setup(LESSON);
  expect(off.result.current.video).toEqual({ enabled: false });
  const on = await setup(LESSON, { classroom_video_enabled: true });
  expect(on.result.current.video).toEqual({ enabled: true });
});

test('the books switch alone lets the lesson teacher save book marks with their bands', async () => {
  const config = { classroom_mushaf_enabled: false, classroom_books_enabled: true };
  const { result } = await setup(LESSON, config);
  expect(result.current.books).toMatchObject({ enabled: true });
  await act(async () => result.current.onJoinedAs('teacher'));
  await waitFor(() => expect(result.current.books.students).toHaveLength(1));
  expect(result.current.books.onSaveMarks).toBeDefined();
  expect(result.current.options.enabled).toBe(false);
});

test('a meeting has the books but never a save, even for a teacher who leads it', async () => {
  const { result } = await setup({ kind: 'meeting', id: L }, { classroom_books_enabled: true });
  await act(async () => result.current.onJoinedAs('teacher'));
  expect(result.current.books).toMatchObject({ enabled: true });
  expect(result.current.books.onSaveMarks).toBeUndefined();
  expect(formReads()).toEqual([]);
});

test('the phone screen share follows its own admin switch (off by default)', async () => {
  const off = await setup(LESSON);
  expect(off.result.current.share).toEqual({ enabled: false });
  const on = await setup(LESSON, { classroom_phone_share_enabled: true });
  expect(on.result.current.share).toEqual({ enabled: true });
});

test('a teacher holding books.upload_own may upload a PDF in the lesson, within books_max_mb', async () => {
  const config = { classroom_books_enabled: true, books_max_mb: 12 };
  const { result } = await setup(LESSON, config);
  expect(result.current.books).toMatchObject({ canUpload: false, maxMb: 12 });
  mockApi.answer('GET', '/auth/me', { role: 'teacher', permissions: ['books.upload_own'] });
  const granted = await renderHook(() => useStaffMushaf(LESSON), {
    wrapper: queryWrapper(seeded({ classroom_books_enabled: true, books_max_mb: 12 })),
  });
  await waitFor(() => expect(granted.result.current.books.canUpload).toBe(true));
});

test('the books switch counts as known only from a recent answer, not from a saved one', async () => {
  mockApi.reset();
  const saved = { ...PUBLIC_SETTING_DEFAULTS, custom: {}, classroom_books_enabled: false };
  const client = freshQueryClient();
  client.setQueryData(publicConfigQuery.queryKey, saved, { updatedAt: 1 });
  const answer = Promise.withResolvers<unknown>();
  mockApi.answer('GET', '/settings/public', answer.promise);
  const { result } = await renderHook(() => useStaffMushaf(LESSON), {
    wrapper: queryWrapper(client),
  });
  expect(result.current.books).toMatchObject({ enabled: false, known: false });
  await act(async () => answer.resolve({ ...saved, classroom_books_enabled: true }));
  await waitFor(() => expect(result.current.books).toMatchObject({ enabled: true, known: true }));
});
