import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { LessonResources } from '@/teacher/student-file/LessonResources';

const mockUpload = jest.fn();
const mockPickPdf = jest.fn();
const mockStop = jest.fn();
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/http/upload-slot', () => ({
  uploadSigned: (...args: unknown[]) => mockUpload(...args),
}));
jest.mock('@/student-file', () => ({
  useStaffChannelMedia: () => ({
    pickPdf: () => mockPickPdf(),
    recorder: { start: async () => true, stop: () => mockStop(), cancel: jest.fn() },
  }),
}));

const r = t.teacherLessonPanel.resources;
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const RES = 'd1111111-1111-4111-8111-111111111111';
const list = `/teachers/me/lessons/${LESSON}/resources`;
const item = {
  ...{ id: RES, lesson_id: LESSON, kind: 'file', title: 'واجب الحفظ' },
  ...{ url: 'https://signed.test/a.pdf', mime: 'application/pdf', size_bytes: 10 },
  ...{ duration_ms: null, created_at: '2026-12-17T10:00:00.000Z' },
};
const slot = {
  ...{ bucket: 'lesson-resources', path: `${LESSON}/a.pdf` },
  ...{ token: 't', signedUrl: 'https://s.t' },
};
const show = async (items: unknown[] = []) => {
  mockApi.answer('GET', list, { items });
  await renderWithQuery(<LessonResources lessonId={LESSON} />, freshQueryClient());
};

afterEach(() => {
  mockApi.reset();
  mockUpload.mockReset();
  mockPickPdf.mockReset();
  mockStop.mockReset();
});

test('lists a material with its kind; delete asks first, then removes it', async () => {
  mockApi.onWrite(async () => undefined);
  await show([item]);
  expect(await screen.findByText('واجب الحفظ')).toBeOnTheScreen();
  expect(screen.getByText(t.studentChannel.cards.resourceKinds.file)).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText(r.removeOf.replace('{title}', 'واجب الحفظ')));
  const [, confirm] = screen.getAllByText(r.remove);
  if (confirm) await fireEvent.press(confirm);
  expect(mockApi.writes()).toContainEqual(
    expect.objectContaining({ method: 'DELETE', path: `/teachers/me/lesson-resources/${RES}` }),
  );
});

test('a picked PDF goes to its slot, then becomes a resource of the lesson', async () => {
  mockPickPdf.mockResolvedValue({
    ...{ name: 'واجب.pdf', mime: 'application/pdf', size: 1024 },
    bytes: new ArrayBuffer(8),
  });
  mockUpload.mockResolvedValue({ error: null });
  mockApi.onWrite(async ({ path }) => (path.endsWith('/upload-url') ? slot : item));
  await show();
  await fireEvent.press(await screen.findByText(r.addPdf));
  expect(await screen.findByText(r.added)).toBeOnTheScreen();
  expect(mockUpload).toHaveBeenCalledTimes(1);
  expect(mockApi.writes().map((x) => x.path)).toEqual([`${list}/upload-url`, list]);
});

test('a PDF the phone cannot read says so, nothing is sent', async () => {
  mockPickPdf.mockRejectedValue(new Error('unreadable'));
  await show();
  await fireEvent.press(await screen.findByText(r.addPdf));
  expect(await screen.findByText(r.problems.failed)).toBeOnTheScreen();
  expect(mockApi.writes()).toHaveLength(0);
});

const recordNote = async () => {
  await fireEvent.press(await screen.findByText(r.record));
  await fireEvent.press(await screen.findByText(r.stop));
};

test('a recorded note goes to its slot, then becomes a voice resource with its length', async () => {
  const bytes = new ArrayBuffer(8);
  mockStop.mockResolvedValue({
    ...{ name: 'voice.m4a', mime: 'audio/mp4', size: 8 },
    ...{ bytes, durationMs: 7200 },
  });
  mockUpload.mockResolvedValue({ error: null });
  mockApi.onWrite(async ({ path }) => (path.endsWith('/upload-url') ? slot : item));
  await show();
  await recordNote();
  expect(await screen.findByText(r.added)).toBeOnTheScreen();
  expect(mockApi.writes().map((x) => x.path)).toEqual([`${list}/upload-url`, list]);
  const voice = { kind: 'voice', title: r.voiceTitle, duration_ms: 7200 };
  expect(mockApi.writes()[1]?.body).toMatchObject(voice);
});

test('a note the phone cannot read says so, nothing is sent; the next one clears it', async () => {
  mockStop.mockRejectedValueOnce(new Error('unreadable')).mockResolvedValueOnce(null);
  await show();
  await recordNote();
  expect(await screen.findByText(r.problems.failed)).toBeOnTheScreen();
  expect(screen.getByText(r.record)).toBeOnTheScreen();
  expect(mockApi.writes()).toHaveLength(0);
  await recordNote();
  await waitFor(() => expect(screen.queryByText(r.problems.failed)).toBeNull());
});

test('a link must be https; the refusal says so and nothing is sent', async () => {
  await show();
  await fireEvent.changeText(await screen.findByLabelText(r.linkTitle), 'تلاوة');
  await fireEvent.changeText(screen.getByLabelText(r.linkUrl), 'http://x.test');
  await fireEvent.press(screen.getByText(r.addLink));
  expect(await screen.findByText(r.linkInvalid)).toBeOnTheScreen();
  expect(mockApi.writes()).toHaveLength(0);
});
