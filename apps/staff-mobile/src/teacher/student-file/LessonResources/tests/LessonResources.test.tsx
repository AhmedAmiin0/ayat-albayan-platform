import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { ChannelFileFields } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { LessonResources } from '@/teacher/student-file/LessonResources';

const mockUpload = jest.fn();
const mockPickPdf = jest.fn();
const mockNote = {
  ...{ name: 'voice.m4a', mime: 'audio/mp4', size: 8, bytes: new ArrayBuffer(8) },
  durationMs: 1000,
};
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
    pickPdf: (check: unknown) => mockPickPdf(check),
    recorder: { start: async () => true, stop: async () => mockNote, cancel: jest.fn() },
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
const show = async (items: unknown[] = []) => {
  mockApi.answer('GET', list, { items });
  await renderWithQuery(<LessonResources lessonId={LESSON} />, freshQueryClient());
};

afterEach(() => {
  mockApi.reset();
  mockUpload.mockReset();
  mockPickPdf.mockReset();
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
  mockApi.onWrite(async ({ path }) =>
    path.endsWith('/upload-url')
      ? {
          bucket: 'lesson-resources',
          path: `${LESSON}/a.pdf`,
          token: 't',
          signedUrl: 'https://s.t',
        }
      : item,
  );
  await show();
  await fireEvent.press(await screen.findByText(r.addPdf));
  expect(await screen.findByText(r.added)).toBeOnTheScreen();
  expect(mockUpload).toHaveBeenCalledTimes(1);
  expect(mockApi.writes().map((x) => x.path)).toEqual([`${list}/upload-url`, list]);
  mockPickPdf.mockResolvedValue(null);
  await fireEvent.press(screen.getByText(r.addPdf));
  await waitFor(() => expect(screen.queryByText(r.added)).toBeNull());
});

test('a PDF the phone cannot read says so, nothing is sent; the next pick clears it', async () => {
  mockPickPdf.mockRejectedValueOnce(new Error('unreadable')).mockResolvedValueOnce(null);
  await show();
  await fireEvent.press(await screen.findByText(r.addPdf));
  expect(await screen.findByText(r.problems.failed)).toBeOnTheScreen();
  expect(mockApi.writes()).toHaveLength(0);
  await fireEvent.press(screen.getByText(r.addPdf));
  await waitFor(() => expect(screen.queryByText(r.problems.failed)).toBeNull());
});

test('a voice note sent after a pick that failed clears its error', async () => {
  mockPickPdf.mockRejectedValueOnce(new Error('unreadable'));
  mockApi.onWrite(() => new Promise(() => undefined));
  await show();
  await fireEvent.press(await screen.findByText(r.addPdf));
  expect(await screen.findByText(r.problems.failed)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(r.record));
  await fireEvent.press(await screen.findByText(r.stop));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  expect(screen.queryByText(r.problems.failed)).toBeNull();
});

test('a PDF is judged by the materials’ cap (20 MB, not the chat’s 15) before it is read', async () => {
  const MiB = 1024 * 1024;
  const pdf = { name: 'واجب.pdf', mime: 'application/pdf' };
  const allowed = jest.fn();
  mockPickPdf.mockImplementation(async (check: (f: ChannelFileFields) => void) => {
    check({ ...pdf, size: 16 * MiB });
    allowed();
    check({ ...pdf, size: 21 * MiB });
    return null;
  });
  await show();
  await fireEvent.press(await screen.findByText(r.addPdf));
  expect(await screen.findByText(r.problems.too_large)).toBeOnTheScreen();
  expect(allowed).toHaveBeenCalledTimes(1);
  expect(mockApi.writes()).toHaveLength(0);
});

test('backing out of the next pick clears an earlier upload’s error', async () => {
  const video = { name: 'a.mp4', mime: 'video/mp4', size: 8, bytes: new ArrayBuffer(8) };
  mockPickPdf.mockResolvedValueOnce(video).mockResolvedValueOnce(null);
  await show();
  await fireEvent.press(await screen.findByText(r.addPdf));
  expect(await screen.findByText(r.problems.type)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(r.addPdf));
  await waitFor(() => expect(screen.queryByText(r.problems.type)).toBeNull());
});

test('a link must be https; the refusal says so and nothing is sent', async () => {
  await show();
  await fireEvent.changeText(await screen.findByLabelText(r.linkTitle), 'تلاوة');
  await fireEvent.changeText(screen.getByLabelText(r.linkUrl), 'http://x.test');
  await fireEvent.press(screen.getByText(r.addLink));
  expect(await screen.findByText(r.linkInvalid)).toBeOnTheScreen();
  expect(mockApi.writes()).toHaveLength(0);
});
