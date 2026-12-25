import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { ChannelFileFields } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { LessonResources } from '@/teacher/student-file/LessonResources';
import { LESSON, LIST, note, pdf } from './lesson-resources.fixture';

// A material that never leaves the phone: said once, in its own words, and gone at the next try.
const mockPickPdf = jest.fn();
const mockStop = jest.fn();
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/student-file', () => ({
  useStaffChannelMedia: () => ({
    pickPdf: (check: unknown) => mockPickPdf(check),
    recorder: { start: async () => true, stop: () => mockStop(), cancel: jest.fn() },
  }),
}));

const r = t.teacherLessonPanel.resources;
const unreadable = new Error('unreadable');

beforeEach(async () => {
  mockApi.answer('GET', LIST, { items: [] });
  mockApi.onWrite(() => new Promise(() => undefined));
  await renderWithQuery(<LessonResources lessonId={LESSON} />, freshQueryClient());
});
afterEach(() => {
  mockApi.reset();
  mockPickPdf.mockReset();
  mockStop.mockReset();
});

const pick = async () => fireEvent.press(await screen.findByText(r.addPdf));
const recordNote = async () => {
  await fireEvent.press(await screen.findByText(r.record));
  await fireEvent.press(await screen.findByText(r.stop));
};
const gone = (words: string) => waitFor(() => expect(screen.queryByText(words)).toBeNull());

test('a PDF the phone cannot read says so, nothing is sent; the next pick clears it', async () => {
  mockPickPdf.mockRejectedValueOnce(unreadable).mockResolvedValueOnce(null);
  await pick();
  expect(await screen.findByText(r.problems.failed)).toBeOnTheScreen();
  expect(mockApi.writes()).toHaveLength(0);
  await pick();
  await gone(r.problems.failed);
});

test('a voice note sent after a pick that failed clears its error', async () => {
  mockPickPdf.mockRejectedValueOnce(unreadable);
  mockStop.mockResolvedValueOnce(note);
  await pick();
  expect(await screen.findByText(r.problems.failed)).toBeOnTheScreen();
  await recordNote();
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  expect(screen.queryByText(r.problems.failed)).toBeNull();
});

test('a note the phone cannot read says so, nothing is sent; the next one clears it', async () => {
  mockStop.mockRejectedValueOnce(unreadable).mockResolvedValueOnce(null);
  await recordNote();
  expect(await screen.findByText(r.problems.failed)).toBeOnTheScreen();
  expect(screen.getByText(r.record)).toBeOnTheScreen();
  expect(mockApi.writes()).toHaveLength(0);
  await recordNote();
  await gone(r.problems.failed);
});

test('a PDF is judged by the materials’ cap (20 MB, not the chat’s 15) before it is read', async () => {
  const MiB = 1024 * 1024;
  const allowed = jest.fn();
  mockPickPdf.mockImplementation(async (check: (f: ChannelFileFields) => void) => {
    check({ ...pdf, size: 16 * MiB });
    allowed();
    check({ ...pdf, size: 21 * MiB });
    return null;
  });
  await pick();
  expect(await screen.findByText(r.problems.too_large)).toBeOnTheScreen();
  expect(allowed).toHaveBeenCalledTimes(1);
  expect(mockApi.writes()).toHaveLength(0);
});

test('backing out of the next pick clears an earlier upload’s error', async () => {
  const video = { ...pdf, name: 'a.mp4', mime: 'video/mp4' };
  mockPickPdf.mockResolvedValueOnce(video).mockResolvedValueOnce(null);
  await pick();
  expect(await screen.findByText(r.problems.type)).toBeOnTheScreen();
  await pick();
  await gone(r.problems.type);
});

test('a second tap while the picker is open is ignored: backing out then says nothing', async () => {
  let backOut: (file: null) => void = () => undefined;
  mockPickPdf.mockReturnValueOnce(new Promise((resolve) => (backOut = resolve)));
  mockPickPdf.mockRejectedValueOnce(new Error('another pick is already open'));
  await pick();
  await pick();
  await act(async () => backOut(null));
  expect(screen.queryByText(r.problems.failed)).toBeNull();
  expect(mockPickPdf).toHaveBeenCalledTimes(1);
  await pick();
  expect(await screen.findByText(r.problems.failed)).toBeOnTheScreen();
});

test('a voice note is sent even while a picker never answered', async () => {
  mockPickPdf.mockReturnValueOnce(new Promise(() => undefined));
  mockStop.mockResolvedValueOnce(note);
  await pick();
  await recordNote();
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
});
